"use client";

import { ConfigProvider, theme as antdTheme, type ThemeConfig } from "antd";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { BrandPalette } from "@onepunch/client-core/theme/brand-palette";
import {
  themeCookie,
  themeOf,
  type ShellTheme,
  type ThemeId,
} from "@onepunch/client-core/theme/theme";

interface ThemeContextValue {
  theme: ShellTheme;
  setTheme: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// The HRIS's neutrals, so the same Ant Design component looks the same in both apps. Light: every gray antd would paint is a faint brand
// tint (text, borders, fills, placeholders). Dark: the HRIS's neutral dark borders and text.
const LIGHT_NEUTRALS = {
  colorText: "#182f35",
  colorTextSecondary: "#31616d",
  colorTextTertiary: "#3b707d",
  colorTextQuaternary: "#87b8c4",
  colorTextDisabled: "#87b8c4",
  colorTextPlaceholder: "#7aacb8",
  colorBorder: "#c0f0fc",
  colorBorderSecondary: "#d8f6fd",
  colorSplit: "rgba(8, 145, 178, 0.12)",
  colorFill: "rgba(8, 145, 178, 0.14)",
  colorFillSecondary: "rgba(8, 145, 178, 0.09)",
  colorFillTertiary: "rgba(8, 145, 178, 0.06)",
  colorFillQuaternary: "rgba(8, 145, 178, 0.03)",
  colorBgContainerDisabled: "#f3fcfe",
};

const DARK_NEUTRALS = {
  colorText: "#f2f2f4",
  colorTextSecondary: "#a1a1a6",
  colorTextTertiary: "#8e8e93",
  colorBorder: "#3a3a3e",
  colorBorderSecondary: "#2e2e32",
};

/** The light neutrals tinted with the agency's colour instead of the default, as the HRIS does. */
function brandNeutrals(brand: BrandPalette): typeof LIGHT_NEUTRALS {
  const tint = (alpha: number) => `rgba(${brand.rgb}, ${alpha})`;
  return {
    colorText: brand.textBase,
    colorTextSecondary: brand.textSecondary,
    colorTextTertiary: brand.textMuted,
    colorTextQuaternary: brand.textQuaternary,
    colorTextDisabled: brand.textQuaternary,
    colorTextPlaceholder: brand.textPlaceholder,
    colorBorder: brand.borderChip,
    colorBorderSecondary: brand.borderSubtle,
    colorSplit: tint(0.12),
    colorFill: tint(0.14),
    colorFillSecondary: tint(0.09),
    colorFillTertiary: tint(0.06),
    colorFillQuaternary: tint(0.03),
    colorBgContainerDisabled: brand.bgDisabled,
  };
}

/** How a theme looks to Ant Design: the HRIS's component tokens (its App.tsx), so the two apps look alike. */
export function antdConfig(
  theme: ShellTheme,
  brand?: BrandPalette,
): ThemeConfig {
  const dark = theme.mode === "dark";
  const primary = brand?.primary ?? theme.primary;
  const rgb = brand?.rgb ?? (dark ? "9, 159, 195" : "8, 145, 178");
  const neutrals = dark
    ? DARK_NEUTRALS
    : brand
      ? brandNeutrals(brand)
      : LIGHT_NEUTRALS;
  // The brand color at a given strength, for brand-tinted shadows and focus rings.
  const tint = (alpha: number) => `rgba(${rgb}, ${alpha})`;
  const chrome = dark ? "#161618" : "#ffffff";
  // Dark mode: fields stay neutral at rest and on hover; the brand only marks the focused one.
  const field = {
    borderRadius: 10,
    controlHeight: 38,
    ...(dark
      ? { hoverBorderColor: "#4a4a4f", activeBorderColor: primary }
      : {}),
  };
  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      ...neutrals,
      colorPrimary: primary,
      colorSuccess: primary,
      colorLink: primary,
      colorBgLayout: theme.canvas,
      colorBgContainer: theme.surface,
      ...(dark ? { colorBgElevated: theme.surface } : {}),
      borderRadius: 10,
      fontFamily:
        "var(--font-poppins), ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
      boxShadow: dark
        ? "0 12px 32px rgba(0, 0, 0, 0.45)"
        : `0 12px 32px ${tint(0.14)}`,
      boxShadowSecondary: dark
        ? "0 8px 20px rgba(0, 0, 0, 0.35)"
        : `0 8px 20px ${tint(0.1)}`,
    },
    components: {
      Layout: { bodyBg: theme.canvas, headerBg: chrome, siderBg: chrome },
      Menu: {
        itemBg: chrome,
        ...(dark ? {} : { subMenuItemBg: "#ffffff" }),
        itemHeight: 38,
        itemMarginBlock: 2,
        itemMarginInline: 8,
        itemColor: dark ? "#e5e5ea" : (brand?.textBase ?? "#182f35"),
        itemHoverBg: dark ? "#2a2a2d" : (brand?.bgHover ?? "#ecfafe"),
        itemHoverColor: primary,
        itemSelectedBg: brand?.bgSelected ?? (dark ? "#153137" : "#e2f8fd"),
        itemSelectedColor: primary,
        itemBorderRadius: 10,
        subMenuItemBorderRadius: 10,
        activeBarHeight: 0,
        activeBarBorderWidth: 0,
      },
      Card: { borderRadiusLG: 18 },
      Button: {
        borderRadius: 10,
        controlHeight: 38,
        fontWeight: 600,
        primaryShadow: dark ? "none" : `0 8px 20px ${tint(0.22)}`,
      },
      Input: {
        ...field,
        activeShadow: `0 0 0 3px ${tint(dark ? 0.18 : 0.14)}`,
      },
      InputNumber: field,
      Select: field,
      DatePicker: field,
      Table: {
        borderRadius: 12,
        headerBg: dark ? "#26262a" : "#ffffff",
        headerColor: dark ? "#e5e5ea" : (brand?.tableHeaderColor ?? "#1e5967"),
        headerSplitColor: "transparent",
        rowHoverBg: dark ? "#252528" : (brand?.bgDisabled ?? "#f3fcfe"),
        borderColor: dark ? "#2e2e32" : (brand?.borderSubtle ?? "#d8f6fd"),
        cellPaddingBlock: 12,
      },
      Tabs: {
        itemSelectedColor: primary,
        itemHoverColor: primary,
        inkBarColor: primary,
      },
      Tag: { borderRadiusSM: 999 },
      Modal: { borderRadiusLG: 16 },
      Dropdown: { borderRadiusLG: 12 },
    },
  };
}

/** Holds the chosen theme, writes it to the cookie and the page when it changes, and gives Ant Design its look. */
export function ThemeProvider({
  initial,
  children,
}: {
  initial: ThemeId;
  children: ReactNode;
}) {
  const [id, setId] = useState<ThemeId>(initial);
  const theme = themeOf(id);

  const setTheme = useCallback((next: ThemeId) => {
    const chosen = themeOf(next);
    setId(chosen.id);
    // The page's own variables (the Tailwind classes) follow at once; the cookie makes the next page load start in it.
    document.documentElement.dataset.theme = chosen.id;
    document.documentElement.dataset.mode = chosen.mode;
    document.cookie = themeCookie(chosen.id);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  const config = useMemo(() => antdConfig(theme), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider theme={config}>{children}</ConfigProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider.");
  return value;
}
