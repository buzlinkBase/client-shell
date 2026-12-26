/** The apps a client's people can open, by the product code the APIs use, plus Client Admin itself. */
export type ClientAppKey = "admin" | "clientportal" | "patrol";

/** One app in the switcher. */
export interface AppLink {
  key: ClientAppKey;
  name: string;
  /** One line on what the app is for. */
  description: string;
  url: string;
}

export interface Account {
  id: string;
  email: string;
  name: string;
}

export interface ClientChoice {
  id: string;
  name: string;
  /** The company (agency) that serves this client. */
  companyName: string | null;
}

export interface CurrentClient extends ClientChoice {
  companyId: string;
  roles: string[];
  permissions: string[];
}

/** The company's brand, as pages use it. */
export interface BrandingView {
  name: string;
  shortName: string | null;
  primaryColor: string | null;
  logoUrl: string | null;
}

/** Everything an app's frame needs about the signed-in person. Holds no token, so it may reach the browser. */
export interface ShellView {
  account: Account;
  client: CurrentClient;
  /** Every client they can work in now, the current one included. */
  clients: ClientChoice[];
  /** The apps they can open at the current client. Client Admin is always first. */
  apps: AppLink[];
  branding: BrandingView | null;
}
