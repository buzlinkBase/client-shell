/**
 * The themes of the client apps, the same two the HRIS has. A person picks one in the top bar; the choice is kept in a cookie so the
 * server can render the page in it from the first byte. How a theme looks lives in client-ui's theme-provider.tsx and styles.css: the
 * `primary` and `canvas` values below are repeated there, so keep them in step.
 */
// "teal" is the light theme. The id is kept because it is saved in people's cookies.
export type ThemeId = "teal" | "dark";

export interface ShellTheme {
  id: ThemeId;
  mode: "light" | "dark";
  /** Buttons, links, the selected menu item. */
  primary: string;
  /** The page behind the cards. */
  canvas: string;
  /** Cards, the header and the sidebar. */
  surface: string;
}

export const THEMES: readonly ShellTheme[] = [
  {
    id: "teal",
    mode: "light",
    primary: "#0891B2",
    canvas: "#ffffff",
    surface: "#ffffff",
  },
  {
    id: "dark",
    mode: "dark",
    primary: "#099FC3",
    canvas: "#111113",
    surface: "#1c1c1e",
  },
];

export const THEME_COOKIE = "cs_theme";

/** The theme for a stored id; anything unknown is the light one. */
export function themeOf(id: string | null | undefined): ShellTheme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

/** The `document.cookie` value that remembers a theme for a year. */
export const themeCookie = (id: ThemeId) =>
  `${THEME_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;

/** The theme an app without a server starts in. */
export const storedTheme = (cookie: string) =>
  themeOf(new RegExp(`(?:^|; )${THEME_COOKIE}=(\\w+)`).exec(cookie)?.[1]);
