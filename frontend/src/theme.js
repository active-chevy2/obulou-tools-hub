import { createTheme, alpha } from "@mui/material/styles";

export const FONT_HEAD = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
export const FONT_BODY = FONT_HEAD;
export const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

const TOKENS = {
  dark: {
    bg: "#09090b",
    paper: "#111113",
    subtle: "#18181b",
    border: "#27272a",
    text: "#f4f4f5",
    textSecondary: "#a1a1aa",
    primary: "#52b859",
    primaryDark: "#3fa347",
    contrast: "#071308",
    warning: "#f59e0b",
    error: "#f87171",
    success: "#52b859",
  },
  light: {
    bg: "#fafafa",
    paper: "#ffffff",
    subtle: "#f4f4f5",
    border: "#e4e4e7",
    text: "#09090b",
    textSecondary: "#52525b",
    primary: "#276C2B",
    primaryDark: "#1e5421",
    contrast: "#ffffff",
    warning: "#b45309",
    error: "#b91c1c",
    success: "#276C2B",
  },
};

export const getTheme = (mode) => {
  const t = TOKENS[mode] || TOKENS.dark;
  const isDark = mode === "dark";

  return createTheme({
    spacing: 8,
    palette: {
      mode,
      primary: { main: t.primary, dark: t.primaryDark, contrastText: t.contrast },
      background: { default: t.bg, paper: t.paper },
      text: { primary: t.text, secondary: t.textSecondary },
      divider: t.border,
      success: { main: t.success },
      warning: { main: t.warning },
      error: { main: t.error },
      subtle: t.subtle,
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily: FONT_BODY,
      h1: {
        fontFamily: FONT_HEAD,
        fontWeight: 600,
        fontSize: "2.25rem",
        letterSpacing: "-0.03em",
        lineHeight: 1.15,
      },
      h2: {
        fontFamily: FONT_HEAD,
        fontWeight: 600,
        fontSize: "1.75rem",
        letterSpacing: "-0.025em",
        lineHeight: 1.2,
      },
      h3: {
        fontFamily: FONT_HEAD,
        fontWeight: 600,
        fontSize: "1.25rem",
        letterSpacing: "-0.02em",
        lineHeight: 1.3,
      },
      h6: {
        fontFamily: FONT_HEAD,
        fontWeight: 600,
        fontSize: "1rem",
        letterSpacing: "-0.015em",
      },
      subtitle1: { fontWeight: 600, fontSize: "0.9375rem", lineHeight: 1.4 },
      subtitle2: { fontWeight: 600, fontSize: "0.8125rem", lineHeight: 1.4 },
      body1: { fontSize: "0.9375rem", lineHeight: 1.55 },
      body2: { fontSize: "0.875rem", lineHeight: 1.5 },
      caption: { fontSize: "0.75rem", lineHeight: 1.4 },
      button: { textTransform: "none", fontWeight: 500, fontSize: "0.875rem", letterSpacing: "-0.005em" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: t.bg,
            color: t.text,
            scrollbarWidth: "thin",
          },
          "::selection": {
            backgroundColor: alpha(t.primary, isDark ? 0.35 : 0.2),
          },
        },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundColor: t.bg,
            backgroundImage: "none",
            borderBottom: `1px solid ${t.border}`,
            boxShadow: "none",
            color: t.text,
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundImage: "none",
            boxShadow: "none",
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            border: `1px solid ${t.border}`,
            boxShadow: "none",
            backgroundColor: t.paper,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            border: `1px solid ${t.border}`,
            boxShadow: "none",
            backgroundColor: t.paper,
            borderRadius: 8,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true, disableRipple: false },
        styleOverrides: {
          root: {
            borderRadius: 6,
            paddingInline: 14,
            minHeight: 36,
            boxShadow: "none",
            transition: "background-color .15s ease, border-color .15s ease, color .15s ease",
          },
          sizeSmall: {
            minHeight: 32,
            paddingInline: 10,
            fontSize: "0.8125rem",
          },
          outlined: {
            borderColor: t.border,
            color: t.text,
            "&:hover": {
              borderColor: t.textSecondary,
              backgroundColor: t.subtle,
            },
          },
          outlinedError: {
            borderColor: alpha(t.error, 0.45),
            color: t.error,
            "&:hover": {
              borderColor: t.error,
              backgroundColor: alpha(t.error, 0.08),
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 6,
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            borderRadius: 6,
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 500,
            fontSize: "0.8125rem",
            padding: "5px 12px",
            borderColor: t.border,
            color: t.textSecondary,
            "&.Mui-selected": {
              backgroundColor: t.subtle,
              color: t.text,
              borderColor: t.border,
              "&:hover": {
                backgroundColor: t.subtle,
              },
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: t.paper,
            borderRadius: 6,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: t.border,
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: t.textSecondary,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: t.primary,
              borderWidth: 1,
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottomColor: t.border,
            paddingBlock: 10,
            paddingInline: 12,
            fontSize: "0.8125rem",
          },
          head: {
            backgroundColor: t.bg,
            color: t.textSecondary,
            fontWeight: 600,
            fontSize: "0.75rem",
            borderBottom: `1px solid ${t.border}`,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: 40,
            borderBottom: `1px solid ${t.border}`,
          },
          indicator: {
            height: 2,
            backgroundColor: t.primary,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 500,
            fontSize: "0.875rem",
            minHeight: 40,
            paddingInline: 14,
            minWidth: 0,
            color: t.textSecondary,
            "&.Mui-selected": {
              color: t.text,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontFamily: FONT_MONO,
            fontSize: "0.6875rem",
            fontWeight: 500,
            borderRadius: 4,
            height: 22,
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            boxShadow: "none",
            fontSize: "0.8125rem",
            paddingBlock: 8,
            alignItems: "center",
          },
          standardInfo: {
            backgroundColor: t.subtle,
            color: t.text,
            border: `1px solid ${t.border}`,
            "& .MuiAlert-icon": { color: t.textSecondary },
          },
          standardSuccess: {
            backgroundColor: alpha(t.success, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `1px solid ${alpha(t.success, 0.35)}`,
            "& .MuiAlert-icon": { color: t.success },
          },
          standardWarning: {
            backgroundColor: alpha(t.warning, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `1px solid ${alpha(t.warning, 0.35)}`,
            "& .MuiAlert-icon": { color: t.warning },
          },
          standardError: {
            backgroundColor: alpha(t.error, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `1px solid ${alpha(t.error, 0.35)}`,
            "& .MuiAlert-icon": { color: t.error },
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            fontSize: "0.75rem",
            lineHeight: 1.45,
            backgroundColor: isDark ? "#f4f4f5" : "#18181b",
            color: isDark ? "#09090b" : "#fafafa",
            borderRadius: 6,
            padding: "6px 10px",
            maxWidth: 280,
          },
          arrow: {
            color: isDark ? "#f4f4f5" : "#18181b",
          },
        },
      },
      MuiSnackbarContent: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? "#f4f4f5" : "#18181b",
            color: isDark ? "#09090b" : "#fafafa",
            fontSize: "0.8125rem",
            borderRadius: 6,
            boxShadow: "none",
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            height: 2,
            borderRadius: 0,
            backgroundColor: t.border,
          },
        },
      },
    },
  });
};
