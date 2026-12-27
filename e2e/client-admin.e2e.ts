import { expect, test as base, type Page } from "@playwright/test";

const FAKE = "http://localhost:3499";
const PASSWORD = "Correct-Horse-1";

// A page error fails the test, even when the page recovers from it.
const test = base.extend<{ noPageErrors: void }>({
  noPageErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on("weberror", (e) => errors.push(e.error().message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE}/reset`);
});

async function signIn(page: Page, email: string, path = "/login") {
  await page.goto(path);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
}

const chooseClient = async (page: Page, name: string) => {
  // On a busy machine the first click can come before the page is ready for it.
  const option = page
    .getByRole("group", { name: "Clients" })
    .getByRole("button", { name });
  await expect(async () => {
    if (!(await option.isVisible()))
      await page.getByLabel("Switch client").click();
    await expect(option).toBeVisible({ timeout: 1000 });
  }).toPass();
  await option.click();
};

test("someone with one app at one client lands in it, and sees no switcher but the way back", async ({
  page,
}) => {
  await signIn(page, "ben@client.test");
  await expect(page.getByText("Fake Client Portal")).toBeVisible();

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Welcome, Ben Reyes" }),
  ).toBeVisible();
  await expect(page.getByLabel("Switch client")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  // A page they may not open sends them Home.
  await page.goto("/users");
  await expect(page).toHaveURL(/\/$/);
});

test("with a choice of apps they land on Home, and the apps follow the client @phone", async ({
  page,
}) => {
  await signIn(page, "ana@client.test");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: /Client Portal/ })).toBeVisible();
  await expect(main.getByRole("link", { name: /OnePatrol/ })).toBeVisible();

  await chooseClient(page, "South Mall");
  await expect(page.getByText("You are working in South Mall.")).toBeVisible();
  // The header says which client it is, on a phone too.
  const shown = page.locator("[data-shell-client-name]");
  await expect(shown).toBeVisible();
  await expect(shown).toHaveText("South Mall");
  await expect(main.getByRole("link", { name: /Client Portal/ })).toHaveCount(
    0,
  );
  await expect(main.getByRole("link", { name: /OnePatrol/ })).toBeVisible();

  // As in chooseClient: the first click can come too early.
  const apps = page.getByRole("navigation", { name: "Apps" });
  await expect(async () => {
    if (!(await apps.isVisible())) await page.getByLabel("Switch app").click();
    await expect(apps.getByRole("link")).toHaveCount(2, { timeout: 1000 });
  }).toPass();
});

test("signing in returns to the page they came from, but never to another site", async ({
  page,
}) => {
  await signIn(
    page,
    "ana@client.test",
    `/login?returnUrl=${encodeURIComponent("http://localhost:3498/billing")}`,
  );
  await expect(page).toHaveURL("http://localhost:3498/billing");

  await page.context().clearCookies();
  await signIn(
    page,
    "ana@client.test",
    `/login?returnUrl=${encodeURIComponent("https://evil.example/")}`,
  );
  await expect(
    page.getByRole("heading", { name: "Welcome, Ana Cruz" }),
  ).toBeVisible();
});

test("a change from a tab made for another client is not saved", async ({
  page,
  context,
  request,
}) => {
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
  await page.goto("/roles");
  await page.getByRole("button", { name: "New role" }).click();
  await page.getByLabel("Name").fill("Night shift");

  const other = await context.newPage();
  await other.goto("/");
  await chooseClient(other, "South Mall");
  await expect(other.getByText("You are working in South Mall.")).toBeVisible();

  const reloaded = page.waitForEvent("load");
  await page.getByRole("button", { name: "Save role" }).click();
  await reloaded;
  await expect(page.locator("[data-shell-client-name]")).toHaveText(
    "South Mall",
  );
  expect(
    (await (await request.get(`${FAKE}/state`)).json()).data.changes,
  ).toEqual([]);

  // From the reloaded page it goes to the client shown.
  await page.getByRole("button", { name: "New role" }).click();
  await page.getByLabel("Name").fill("Night shift");
  await page
    .getByRole("region", { name: "OnePatrol" })
    .getByRole("checkbox", { name: "View" })
    .check();
  await page.getByRole("button", { name: "Save role" }).click();
  await expect(page.getByText("Role saved.")).toBeVisible();
  const { changes } = (await (await request.get(`${FAKE}/state`)).json()).data;
  expect(changes).toMatchObject([
    {
      call: "POST roles",
      clientId: expect.stringMatching(/2$/),
      input: { name: "Night shift", permissionIds: [expect.any(String)] },
    },
  ]);
});

test("invite, accept, first sign-in", async ({ page, browser, request }) => {
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
  await page.goto("/users");
  await expect(page.getByText("ben@client.test")).toBeVisible();
  await page.getByRole("button", { name: "Invite user" }).click();
  await page.getByLabel("Full name").fill("Nina New");
  await page.getByLabel("Email", { exact: true }).fill("nina@client.test");
  await page.getByRole("dialog").getByLabel("Roles").click();
  await page.getByTitle("Viewer").last().click();
  // Clicking elsewhere closes the list, which covers the button.
  await page.getByRole("dialog").getByText("Invite user").click();
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("Invitation sent.")).toBeVisible();
  await expect(
    page.getByRole("cell", { name: /Nina New/ }).first(),
  ).toBeVisible();

  const { invitations } = (await (await request.get(`${FAKE}/state`)).json())
    .data;
  const nina = await (await browser.newContext()).newPage();
  await nina.goto(
    `http://localhost:3410/accept-invite?token=${invitations[0].token}`,
  );
  await expect(
    nina.getByText(
      "Choose a password to join North Mall (Agency) as nina@client.test.",
    ),
  ).toBeVisible();
  await nina.getByLabel("New password", { exact: true }).fill("weak");
  await nina.getByLabel("Confirm new password").fill("weak");
  await nina.getByRole("button", { name: "Set password and sign in" }).click();
  await expect(
    nina.getByText("The password doesn't meet every rule below."),
  ).toBeVisible();
  await nina
    .getByLabel("New password", { exact: true })
    .fill("Brand-New-Pass-1");
  await nina.getByLabel("Confirm new password").fill("Brand-New-Pass-1");
  await nina.getByRole("button", { name: "Set password and sign in" }).click();
  await expect(nina.getByText("Fake Client Portal")).toBeVisible();
});

test("editing starts from what is saved, and a new role starts empty", async ({
  page,
}) => {
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
  const dialog = page.getByRole("dialog");

  await page.goto("/users");
  await page
    .getByRole("row", { name: /ben@client\.test/ })
    .getByRole("button", { name: "Roles" })
    .click();
  await expect(dialog.getByTitle("Viewer")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page
    .getByRole("row", { name: /ben@client\.test/ })
    .getByRole("button", { name: "Properties" })
    .click();
  await dialog.getByLabel("Properties").click();
  await page.getByTitle("North Wing").last().click();
  await dialog.getByText(/Properties of/).click();
  await dialog.getByRole("button", { name: "Save properties" }).click();
  await expect(page.getByText("Properties updated.")).toBeVisible();

  await page.goto("/roles");
  await page
    .getByRole("row", { name: /Viewer/ })
    .getByRole("button", { name: "Edit" })
    .click();
  await expect(dialog.getByLabel("Name")).toHaveValue("Viewer");
  await expect(dialog.getByRole("checkbox", { checked: true })).toHaveCount(1);
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: "New role" }).click();
  await expect(dialog.getByLabel("Name")).toHaveValue("");
  await expect(dialog.getByRole("checkbox", { checked: true })).toHaveCount(0);
});

test("signing out ends it in every tab, and someone with no client is told so", async ({
  page,
  context,
}) => {
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
  const other = await context.newPage();
  await other.goto("/activity");
  await expect(other.getByText("Invited ben@client.test")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await other.goto("/users");
  await expect(other).toHaveURL(/\/login\?returnUrl=/);

  await signIn(page, "off@client.test");
  await expect(
    page.getByText("Your access has been turned off."),
  ).toBeVisible();
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
});

test("OnePatrol's web app reaches its API through here, for the client being worked in", async ({
  page,
}) => {
  await signIn(page, "ana@client.test");
  await expect(page.getByText("You are working in North Mall.")).toBeVisible();
  const { client } = await (await page.request.get("/api/session")).json();

  const saved = await page.request.post("/api/patrol/buildings?draft=1", {
    data: { name: "Annex" },
    headers: {
      "X-Requested-With": "client-shell",
      "X-Client-Id": client.id,
      "X-Time-Zone": "Asia/Manila",
    },
  });
  expect((await saved.json()).data).toEqual({
    call: "POST buildings?draft=1",
    clientId: client.id,
    timeZone: "Asia/Manila",
    personId: expect.any(String),
    body: '{"name":"Annex"}',
  });
  // The guards' own endpoints aren't passed on.
  expect((await page.request.get("/api/patrol/me/patrol")).status()).toBe(404);

  // Ben's role holds nothing in OnePatrol. Leave the page first: signed out, it would go to sign in by itself.
  await page.goto("about:blank");
  await page.context().clearCookies();
  await signIn(page, "ben@client.test");
  await expect(page.getByText("Fake Client Portal")).toBeVisible();
  const refused = await page.request.get("/api/patrol/buildings");
  expect(refused.status()).toBe(403);
  expect((await refused.json()).code).toBe("app_closed");
});

test("OnePatrol's sign-in address leads here and back", async ({ page }) => {
  const back = "http://localhost:5176/review";
  await page.goto(`/api/session/sign-in?returnUrl=${encodeURIComponent(back)}`);
  await expect(page).toHaveURL(
    `http://localhost:3410/login?returnUrl=${encodeURIComponent(back)}`,
  );
});
