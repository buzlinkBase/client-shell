// Stand-ins for AuthApi, Tenant Service and the Client Portal, so the browser tests need no database. State lives in memory and starts
// over with POST /reset. Only what the tests touch is here; the real rules are tested in those services.
import { createHmac, createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const API_PORT = 3499;
const PORTAL_PORT = 3498;
const KEY = process.env.SHELL_SIGNING_KEY ?? "";
const PASSWORD = "Correct-Horse-1";

const permission = (code) => {
  const [product, feature, action] = code.split(":");
  return {
    id: `00000000-0000-4000-8000-${createHash("md5").update(code).digest("hex").slice(0, 12)}`,
    module: "m",
    product,
    feature,
    action,
    code,
  };
};
const SETUP = [
  "Users:View",
  "Users:Invite",
  "Users:AssignRoles",
  "Users:Manage",
  "Roles:Manage",
].map((c) => `clientportal:${c}`);
const PORTAL = [
  "clientportal:Time Logs:View",
  "clientportal:Time Logs:SignOff",
];
const PATROL = ["patrol:Finding:View", "patrol:Building:Edit"];
const ALL = [...SETUP, ...PORTAL, ...PATROL].map(permission);

const uuid = (n) => `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;
const NORTH = {
  id: uuid(1),
  name: "North Mall",
  apps: ["clientportal", "patrol"],
};
const SOUTH = { id: uuid(2), name: "South Mall", apps: ["patrol"] };
const ADMIN_ROLE = {
  id: uuid(10),
  name: "Client Admin",
  description: "Everything",
  isSystemRole: true,
  permissions: ALL,
};
const VIEWER_ROLE = {
  id: uuid(11),
  name: "Viewer",
  description: "Time logs only",
  isSystemRole: false,
  permissions: [permission(PORTAL[0])],
};

let state;
function reset() {
  const person = (n, email, fullName, places) => ({
    id: uuid(n),
    email,
    fullName,
    password: PASSWORD,
    places,
  });
  state = {
    people: [
      person(100, "ana@client.test", "Ana Cruz", {
        [NORTH.id]: ADMIN_ROLE,
        [SOUTH.id]: ADMIN_ROLE,
      }),
      person(101, "ben@client.test", "Ben Reyes", { [NORTH.id]: VIEWER_ROLE }),
      person(102, "off@client.test", "Olive Off", {}),
    ],
    invitations: [],
    tokens: new Map(),
    changes: [],
  };
}
reset();

const sessionOf = (person) => {
  const accessToken = randomUUID();
  const refreshToken = randomUUID();
  state.tokens.set(accessToken, person.id).set(refreshToken, person.id);
  const after = (ms) => new Date(Date.now() + ms).toISOString();
  return {
    accessToken,
    accessTokenExpiresAtUtc: after(900_000),
    refreshToken,
    refreshTokenExpiresAtUtc: after(86_400_000),
    accountId: person.id,
    email: person.email,
    fullName: person.fullName,
  };
};

function signedRight(req, body) {
  const h = req.headers;
  const canonical = [
    "v1",
    req.method,
    req.url,
    h["x-signature-timestamp"],
    h["x-signature-nonce"],
    createHash("sha256").update(body).digest("hex"),
    ...[
      "x-tenant-id",
      "x-acting-user-id",
      "x-portal-client-ip",
      "x-client-id",
    ].map((n) => h[n] ?? ""),
  ].join("\n");
  return (
    h["x-signature"] ===
    `v1=${createHmac("sha256", KEY).update(canonical).digest("hex")}`
  );
}

function answer(req, path, query, input) {
  const caller = state.people.find(
    (p) =>
      p.id === state.tokens.get((req.headers.authorization ?? "").slice(7)),
  );
  const call = `${req.method} ${path}`;

  if (call === "POST auth/login") {
    const person = state.people.find(
      (p) => p.email === input.email && p.password === input.password,
    );
    return person
      ? [200, sessionOf(person)]
      : [401, null, "Invalid email or password."];
  }
  if (call === "POST auth/logout") return [204];
  if (call === "GET invitations/preview") {
    const found = state.invitations.find((i) => i.token === query.get("token"));
    if (!found) return [404];
    return [
      200,
      {
        email: found.email,
        name: found.name,
        clientName: NORTH.name,
        companyName: "Agency",
        valid: true,
        accountExists: false,
      },
    ];
  }
  if (call === "POST invitations/accept") {
    const found = state.invitations.find((i) => i.token === input.token);
    if (!found) return [404];
    state.invitations = state.invitations.filter((i) => i !== found);
    state.people.push({
      id: randomUUID(),
      email: found.email,
      fullName: found.name,
      password: input.password,
      places: { [found.clientEntityId]: VIEWER_ROLE },
    });
    return [
      200,
      {
        accountId: uuid(1),
        clientEntityId: found.clientEntityId,
        accountCreated: true,
      },
    ];
  }
  if (!caller) return [401];

  if (call === "GET me") {
    const clients = [NORTH, SOUTH].flatMap((c) => {
      const role = caller.places[c.id];
      if (!role) return [];
      const permissions = role.permissions.map((p) => p.code);
      const apps = c.apps.filter((a) =>
        permissions.some((p) => p.startsWith(`${a}:`) && !SETUP.includes(p)),
      );
      return [
        {
          clientEntityId: c.id,
          clientName: c.name,
          tenantId: uuid(9),
          tenantName: "Agency",
          status: "Active",
          isActive: true,
          roles: [role.name],
          permissions,
          apps,
        },
      ];
    });
    return [200, { accountId: caller.id, clients }];
  }
  if (call === "GET invitations")
    return [
      200,
      state.invitations.filter(
        (i) => i.clientEntityId === query.get("clientEntityId"),
      ),
    ];
  if (call === "POST invitations") {
    const invitation = {
      id: randomUUID(),
      token: randomUUID(),
      clientEntityId: input.clientEntityId,
      email: input.email,
      name: input.fullName,
      roleIds: input.roleIds,
    };
    state.invitations.push(invitation);
    return [200, invitation];
  }
  const [, clientId, rest] = /^clients\/([^/]+)\/(.+)$/.exec(path) ?? [];
  if (!clientId || !caller.places[clientId]) return [403];
  if (req.method !== "GET") {
    state.changes.push({ call: `${req.method} ${rest}`, clientId, input });
    return [200, null];
  }
  if (rest === "members")
    return [
      200,
      state.people
        .filter((p) => p.places[clientId])
        .map((p) => ({
          membershipId: p.id,
          userId: p.id,
          fullName: p.fullName,
          email: p.email,
          status: "Active",
          ownStatus: "Active",
          roles: [p.places[clientId]],
        })),
    ];
  if (rest === "roles") return [200, [ADMIN_ROLE, VIEWER_ROLE]];
  if (rest === "properties")
    return [
      200,
      [{ id: "property-north", code: "N", name: "North Wing", retired: false }],
    ];
  if (rest === "roles/permissions") return [200, ALL];
  if (rest === "activity")
    return [
      200,
      {
        items: [
          {
            id: "1",
            occurredAtUtc: "2026-12-26T01:00:00Z",
            description: "Invited ben@client.test",
            actorName: "Ana Cruz",
          },
        ],
        total: 1,
        page: 1,
        pageSize: 25,
      },
    ];
  return [404];
}

createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const url = new URL(req.url, "http://localhost");
  // As the real APIs answer: a refusal says "Error", with the reason in the data.
  const send = (status, data, detail) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(
      status === 204
        ? undefined
        : JSON.stringify({
            status,
            message: status < 400 ? "Success" : "Error",
            data: data ?? (detail ? { status, detail } : null),
          }),
    );
  };
  if (url.pathname === "/health") return send(200);
  if (url.pathname === "/state")
    return send(200, {
      changes: state.changes,
      invitations: state.invitations,
    });
  if (url.pathname === "/reset") {
    reset();
    return send(200);
  }
  // one-patrol-api: says what reached it.
  if (url.pathname.startsWith("/patrol/api/v1/"))
    return send(200, {
      call: `${req.method} ${url.pathname.slice("/patrol/api/v1/".length)}${url.search}`,
      clientId: req.headers["x-client-id"],
      timeZone: req.headers["x-time-zone"],
      personId: state.tokens.get(
        (req.headers.authorization ?? "").slice("Bearer ".length),
      ),
      cookie: req.headers.cookie,
      body: body.toString(),
    });
  const path = decodeURIComponent(
    url.pathname.replace("/api/v1/client-shell/", ""),
  );
  // As in AuthApi: its endpoints only answer a request signed with the shell key.
  if (/^(auth|invitations)/.test(path) && !signedRight(req, body))
    return send(401, null, "Unsigned.");
  send(
    ...answer(req, path, url.searchParams, body.length ? JSON.parse(body) : {}),
  );
}).listen(API_PORT);

createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end("<h1>Fake Client Portal</h1>");
}).listen(PORTAL_PORT);
