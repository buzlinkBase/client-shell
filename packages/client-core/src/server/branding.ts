import "server-only";
import { isValidHexColor } from "../theme/brand-palette";
import type { BrandingView } from "../types";
import { ApiError, callApi } from "./api-client";
import { shellEnv } from "./env";
import { signedHeaders } from "./sign-request";

/** The company whose brand this browser saw last, so the sign-in page can show it. Names a public brand, so it is no secret. */
export const COMPANY_COOKIE = "cs_company";

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The value when it is an id, else null. It ends up in request paths and cookies, so nothing else is let through. */
export const idOf = (value: string | null | undefined): string | null =>
  value && GUID.test(value) ? value.toLowerCase() : null;

interface BrandingDto {
  agencyId: string;
  name: string;
  hasLogo: boolean;
  shortName?: string | null;
  version: number;
  primaryColor?: string | null;
}

const REMEMBER_MS = 60_000;
const known = new Map<string, { at: number; view: BrandingView | null }>();

/** The company's brand, kept by HRIS. Null when it has none or HRIS can't be reached: the One Punch look is used then. */
export async function brandingOf(
  companyId: string | null | undefined,
): Promise<BrandingView | null> {
  const id = idOf(companyId);
  const { portalApiUrl, portalKey } = shellEnv();
  if (!id || !portalApiUrl) return null;
  const hit = known.get(id);
  if (hit && Date.now() - hit.at < REMEMBER_MS) return hit.view;

  try {
    const dto = await callApi<BrandingDto>(
      portalApiUrl,
      `portal/branding/${id}`,
      { signingKey: portalKey },
    );
    const view: BrandingView = {
      name: dto.name,
      shortName: dto.shortName?.trim() || null,
      // It ends up in the page's styles.
      primaryColor: isValidHexColor(dto.primaryColor) ? dto.primaryColor : null,
      logoUrl: dto.hasLogo ? `/api/branding/${id}/logo?v=${dto.version}` : null,
    };
    known.set(id, { at: Date.now(), view });
    return view;
  } catch (error) {
    // "Not found" is an answer; anything else may be better in a moment.
    if (error instanceof ApiError && error.status === 404)
      known.set(id, { at: Date.now(), view: null });
    return null;
  }
}

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

/** The company's logo, passed through so the browser only talks to our own apps. Public, like the sign-in page it is on. */
export async function logoResponse(companyId: string): Promise<Response> {
  const id = idOf(companyId);
  const { portalApiUrl, portalKey } = shellEnv();
  if (!id || !portalApiUrl) return new Response(null, { status: 404 });
  const url = `${portalApiUrl.replace(/\/+$/, "")}/api/v1/portal/branding/${id}/logo`;
  try {
    const upstream = await fetch(url, {
      headers: signedHeaders(portalKey, "GET", url),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const type =
      upstream.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() ?? "";
    if (!upstream.ok || !IMAGE_TYPES.has(type))
      return new Response(null, { status: 404 });
    return new Response(await upstream.arrayBuffer(), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
