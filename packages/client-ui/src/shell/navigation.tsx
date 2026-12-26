import type { ComponentType, ReactNode } from "react";

export interface NavPage {
  path: string;
  label: string;
  icon: ReactNode;
}

export interface NavSection {
  key: string;
  /** Null for pages that sit at the top of the menu on their own. */
  title: string | null;
  icon: ReactNode;
  pages: NavPage[];
}

export interface LinkProps {
  href: string;
  className?: string;
  onClick?: () => void;
  "aria-label"?: string;
  children: ReactNode;
}

/** An app's own link component (Next's, TanStack Router's ...), used for pages inside the app. */
export type LinkComponent = ComponentType<LinkProps>;

/** A link that uses the app's router for its own pages and a plain link for another app's. */
export function ShellLink({
  as: Link,
  ...props
}: LinkProps & { as: LinkComponent }) {
  return props.href.startsWith("/") ? <Link {...props} /> : <a {...props} />;
}

/** The page an address is on: the deepest one whose path it starts with ("/" only matches itself). */
export function pageAt(
  sections: readonly NavSection[],
  pathname: string,
): { section: NavSection; page: NavPage } | undefined {
  return sections
    .flatMap((section) => section.pages.map((page) => ({ section, page })))
    .filter(({ page }) =>
      page.path === "/"
        ? pathname === "/"
        : pathname === page.path || pathname.startsWith(`${page.path}/`),
    )
    .sort((a, b) => b.page.path.length - a.page.path.length)[0];
}

/** "Ana Dela Cruz" -> "AC"; falls back to the first letters of whatever there is. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return (
    words.length === 1
      ? words[0].slice(0, 2)
      : words[0][0] + words[words.length - 1][0]
  ).toUpperCase();
}
