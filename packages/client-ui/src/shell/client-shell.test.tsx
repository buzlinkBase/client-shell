import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { AppstoreOutlined } from "@ant-design/icons";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  navigation,
  request,
} from "@onepunch/client-core/browser/shell-client";
import type { ClientAppKey, ShellView } from "@onepunch/client-core/types";
import { ThemeProvider } from "../theme/theme-provider";
import { switchableApps } from "./app-switcher";
import { ClientShell } from "./client-shell";
import type { LinkProps } from "./navigation";

const app = (key: ClientAppKey) => ({
  key,
  name: key,
  description: "",
  url: `https://${key}.test`,
});
const view = (more: Partial<ShellView> = {}): ShellView => ({
  account: { id: "a1", email: "ana@b.test", name: "Ana Cruz" },
  client: {
    id: "c1",
    name: "North Mall",
    companyName: "Agency",
    companyId: "t1",
    roles: [],
    permissions: [],
  },
  clients: [{ id: "c1", name: "North Mall", companyName: "Agency" }],
  apps: [app("admin"), app("clientportal")],
  branding: null,
  ...more,
});
const two = [
  { id: "c1", name: "North Mall", companyName: "Agency" },
  { id: "c2", name: "South Mall", companyName: "Agency" },
];

const Link = ({ children, ...props }: LinkProps) => (
  <a {...props}>{children}</a>
);
const shell = (v: ShellView) => (
  <ThemeProvider initial="teal">
    <App>
      <ClientShell
        view={v}
        app="clientportal"
        pathname="/"
        link={Link}
        onNavigate={() => undefined}
        sections={[
          {
            key: "main",
            title: null,
            icon: <AppstoreOutlined />,
            pages: [
              { path: "/", label: "Overview", icon: <AppstoreOutlined /> },
            ],
          },
        ]}
      >
        <p>Page</p>
      </ClientShell>
    </App>
  </ThemeProvider>
);

const go = vi.spyOn(navigation, "go").mockImplementation(() => undefined);
const reload = vi
  .spyOn(navigation, "reload")
  .mockImplementation(() => undefined);
const reply = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  go.mockClear();
  reload.mockClear();
});

describe("which switchers show", () => {
  it("shows neither for one client and one app", () => {
    render(shell(view()));
    expect(screen.queryByLabelText("Switch app")).toBeNull();
    expect(screen.queryByLabelText("Switch client")).toBeNull();
  });

  it("shows both for several clients and apps", () => {
    render(
      shell(
        view({
          clients: two,
          apps: [app("admin"), app("clientportal"), app("patrol")],
        }),
      ),
    );
    expect(screen.getByLabelText("Switch app")).toBeTruthy();
    expect(screen.getByLabelText("Switch client")).toBeTruthy();
  });

  it("offers Client Admin to someone who manages users there, and the way back from it to everyone", () => {
    const manager = view();
    manager.client.permissions = ["clientportal:Users:View"];
    expect(switchableApps(manager, "clientportal").map((a) => a.key)).toEqual([
      "admin",
      "clientportal",
    ]);
    expect(switchableApps(view(), "admin").map((a) => a.key)).toEqual([
      "admin",
      "clientportal",
    ]);
  });
});

describe("switching client", () => {
  const choose = async () => {
    render(shell(view({ clients: two })));
    fireEvent.click(screen.getByLabelText("Switch client"));
    fireEvent.click(await screen.findByRole("button", { name: "South Mall" }));
  };

  it("stays in the app when the other client has it", async () => {
    vi.stubGlobal(
      "fetch",
      reply(200, { apps: [app("admin"), app("clientportal")] }),
    );
    await choose();
    await waitFor(() => expect(go).toHaveBeenCalledWith("/"));
  });

  it("goes to Client Admin when it doesn't", async () => {
    vi.stubGlobal("fetch", reply(200, { apps: [app("admin"), app("patrol")] }));
    await choose();
    await waitFor(() => expect(go).toHaveBeenCalledWith("https://admin.test/"));
  });
});

describe("a page's requests", () => {
  it("name the client the page was made for", async () => {
    render(shell(view()));
    const fetched = vi.fn(
      async (_url: string, _init: RequestInit) => new Response("{}"),
    );
    vi.stubGlobal("fetch", fetched);
    await request("/api/x");
    expect(fetched.mock.calls[0][1].headers).toMatchObject({
      "X-Client-Id": "c1",
      "X-Requested-With": "client-shell",
    });
  });

  it("reload the page after a switch in another tab, and sign in again when the session ended", async () => {
    render(shell(view()));
    vi.stubGlobal("fetch", reply(409, { error: "x", code: "client_changed" }));
    await expect(request("/api/x")).rejects.toThrow();
    expect(reload).toHaveBeenCalledOnce();

    vi.stubGlobal("fetch", reply(401, { error: "x" }));
    await expect(request("/api/x")).rejects.toThrow();
    expect(go.mock.calls[0][0]).toMatch(
      /^https:\/\/admin\.test\/login\?returnUrl=/,
    );
  });
});
