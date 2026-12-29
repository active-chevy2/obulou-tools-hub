import { createTheme, alpha } from "@mui/material/styles";

// Sizes are rem, so they all follow the root scale in index.css (--ui-scale).
// Hairlines use --hairline (1px) so they stay crisp at any scale.
const HAIRLINE = "var(--hairline)";
const RADIUS_SM = "0.25rem"; // 4px at 100%
const RADIUS_MD = "0.375rem"; // 6px at 100%
const RADIUS_LG = "0.5rem"; // 8px at 100%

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
    spacing: (factor) => `${factor * 0.5}rem`,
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
    shape: { borderRadius: RADIUS_MD },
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
            borderBottom: `${HAIRLINE} solid ${t.border}`,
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
            border: `${HAIRLINE} solid ${t.border}`,
            boxShadow: "none",
            backgroundColor: t.paper,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            border: `${HAIRLINE} solid ${t.border}`,
            boxShadow: "none",
            backgroundColor: t.paper,
            borderRadius: RADIUS_LG,
            margin: "2rem", // MUI default is 32px
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true, disableRipple: false },
        styleOverrides: {
          root: {
            borderRadius: RADIUS_MD,
            paddingInline: "0.875rem",
            minHeight: "2.25rem",
            boxShadow: "none",
            transition: "background-color .15s ease, border-color .15s ease, color .15s ease",
          },
          sizeSmall: {
            minHeight: "2rem",
            paddingInline: "0.625rem",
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
            borderRadius: RADIUS_MD,
            padding: "0.5rem",
          },
          sizeSmall: { padding: "0.3125rem" },
          sizeLarge: { padding: "0.75rem" },
        },
      },
      MuiCheckbox: {
        styleOverrides: {
          root: { padding: "0.5625rem" }, // MUI default is 9px
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          // MUI moves floating labels with px offsets. These are the same offsets in rem.
          root: {
            "&.MuiInputLabel-outlined:not(.MuiInputLabel-shrink)": {
              transform: "translate(0.875rem, 1rem) scale(1)",
              maxWidth: "calc(100% - 1.5rem)",
            },
            "&.MuiInputLabel-outlined.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)": {
              transform: "translate(0.875rem, 0.5625rem) scale(1)",
            },
            "&.MuiInputLabel-outlined.MuiInputLabel-shrink": {
              transform: "translate(0.875rem, -0.5625rem) scale(0.75)",
              maxWidth: "calc(133% - 2rem)",
            },
            "&.MuiInputLabel-formControl:not(.MuiInputLabel-outlined):not(.MuiInputLabel-shrink)": {
              transform: "translate(0, 1.25rem) scale(1)",
            },
            "&.MuiInputLabel-formControl.MuiInputLabel-sizeSmall:not(.MuiInputLabel-outlined):not(.MuiInputLabel-shrink)": {
              transform: "translate(0, 1.0625rem) scale(1)",
            },
            "&.MuiInputLabel-shrink:not(.MuiInputLabel-outlined)": {
              transform: "translate(0, -0.09375rem) scale(0.75)",
            },
          },
        },
      },
      MuiListSubheader: {
        styleOverrides: {
          root: { lineHeight: "3rem" }, // MUI default is 48px
        },
      },
      MuiCircularProgress: {
        defaultProps: { size: "2.5rem" }, // MUI default is 40px
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: { padding: "1rem 1.5rem" }, // MUI default is 16px 24px
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          root: { padding: "1.25rem 1.5rem" }, // MUI default is 20px 24px
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: "0.5rem", // MUI default is 8px
            "& > :not(style) + :not(style)": { marginLeft: "0.5rem" },
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS_MD,
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 500,
            fontSize: "0.8125rem",
            padding: "0.3125rem 0.75rem",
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
            borderRadius: RADIUS_MD,
            "& .MuiOutlinedInput-input": { padding: "1.03125rem 0.875rem" }, // 16.5px 14px
            "&.MuiInputBase-sizeSmall .MuiOutlinedInput-input": { padding: "0.53125rem 0.875rem" }, // 8.5px 14px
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
            paddingBlock: "0.625rem",
            paddingInline: "0.75rem",
            fontSize: "0.8125rem",
          },
          head: {
            backgroundColor: t.bg,
            color: t.textSecondary,
            fontWeight: 600,
            fontSize: "0.75rem",
            borderBottom: `${HAIRLINE} solid ${t.border}`,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: "2.5rem",
            borderBottom: `${HAIRLINE} solid ${t.border}`,
          },
          indicator: {
            height: "0.125rem",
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
            minHeight: "2.5rem",
            paddingInline: "0.875rem",
            paddingBlock: "0.75rem",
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
            borderRadius: RADIUS_SM,
            height: "1.375rem",
          },
          label: { paddingInline: "0.75rem" },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS_MD,
            boxShadow: "none",
            fontSize: "0.8125rem",
            paddingBlock: "0.5rem",
            paddingInline: "1rem",
            alignItems: "center",
          },
          icon: { padding: "0.4375rem 0", marginRight: "0.75rem" },
          message: { padding: "0.5rem 0" },
          action: { padding: "0.25rem 0 0 1rem", marginRight: "-0.5rem" },
          standardInfo: {
            backgroundColor: t.subtle,
            color: t.text,
            border: `${HAIRLINE} solid ${t.border}`,
            "& .MuiAlert-icon": { color: t.textSecondary },
          },
          standardSuccess: {
            backgroundColor: alpha(t.success, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `${HAIRLINE} solid ${alpha(t.success, 0.35)}`,
            "& .MuiAlert-icon": { color: t.success },
          },
          standardWarning: {
            backgroundColor: alpha(t.warning, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `${HAIRLINE} solid ${alpha(t.warning, 0.35)}`,
            "& .MuiAlert-icon": { color: t.warning },
          },
          standardError: {
            backgroundColor: alpha(t.error, isDark ? 0.12 : 0.08),
            color: t.text,
            border: `${HAIRLINE} solid ${alpha(t.error, 0.35)}`,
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
            borderRadius: RADIUS_MD,
            padding: "0.375rem 0.625rem",
            maxWidth: "17.5rem",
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
            borderRadius: RADIUS_MD,
            boxShadow: "none",
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            height: "0.125rem",
            borderRadius: 0,
            backgroundColor: t.border,
          },
        },
      },
    },
  });
};
