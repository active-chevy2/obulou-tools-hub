import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CssBaseline, ThemeProvider, useMediaQuery } from "@mui/material";
import { getTheme } from "./theme";

const STORAGE_KEY = "obulou_theme_mode";
const ORDER = ["system", "light", "dark"];
const DEFAULT_MODE = "system";
const FALLBACK_THEME = "light";

const ColorModeContext = createContext({
  mode: DEFAULT_MODE,
  resolved: FALLBACK_THEME,
  cycle: () => {},
});

const readStored = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return ORDER.includes(v) ? v : DEFAULT_MODE;
  } catch (_) {
    return DEFAULT_MODE;
  }
};

export function ColorModeProvider({ children }) {
  // noSsr reads the system setting on the first render, so there is no flash of the wrong theme.
  // If the browser cannot report it, this is false and the theme falls back to light.
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)", { noSsr: true });
  const [mode, setMode] = useState(readStored);
  const resolved = mode === "system" ? (prefersDark ? "dark" : FALLBACK_THEME) : mode;
  const theme = useMemo(() => getTheme(resolved), [resolved]);

  const cycle = useCallback(() => {
    setMode((prev) => {
      const next = ORDER[(ORDER.indexOf(prev) + 1) % ORDER.length];
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (_) {}
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme.palette.background.default);
  }, [resolved, theme]);

  const value = useMemo(() => ({ mode, resolved, cycle }), [mode, resolved, cycle]);

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}

export const useColorMode = () => useContext(ColorModeContext);
