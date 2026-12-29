import React, { useState } from "react";
import { Link as RouterLink, Outlet, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import AppsRounded from "@mui/icons-material/AppsRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import BrightnessAutoRounded from "@mui/icons-material/BrightnessAutoRounded";
import InstallMobileRounded from "@mui/icons-material/InstallMobileRounded";
import { TOOLS, findTool } from "../toolIcons";
import { useColorMode } from "../ColorModeContext";
import { usePwaInstall } from "../usePwaInstall";
import { FONT_MONO } from "../theme";

const MODE_ICON = {
  system: BrightnessAutoRounded,
  light: LightModeRounded,
  dark: DarkModeRounded,
};

const MODE_LABEL = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

function ThemeToggle() {
  const { mode, cycle } = useColorMode();
  const Icon = MODE_ICON[mode];
  return (
    <Tooltip title={`Theme: ${MODE_LABEL[mode]} (click to cycle)`} arrow>
      <IconButton
        size="small"
        data-testid="theme-toggle-button"
        onClick={cycle}
        aria-label={`Theme: ${MODE_LABEL[mode]}`}
        sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}
      >
        <Icon sx={{ fontSize: 19 }} />
      </IconButton>
    </Tooltip>
  );
}

function InstallButton() {
  const { canPrompt, installed, ios, install } = usePwaInstall();
  const [open, setOpen] = useState(false);
  const compact = useMediaQuery((t) => t.breakpoints.down("sm"));

  if (installed) return null;
  const onClick = () => (canPrompt ? install() : setOpen(true));

  return (
    <>
      {compact ? (
        <Tooltip title="Install app" arrow>
          <IconButton
            size="small"
            data-testid="pwa-install-button"
            onClick={onClick}
            aria-label="Install app"
            sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}
          >
            <InstallMobileRounded sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
      ) : (
        <Button
          data-testid="pwa-install-button"
          size="small"
          variant="outlined"
          onClick={onClick}
          sx={{ mr: 0.5 }}
        >
          Install app
        </Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} data-testid="pwa-install-dialog" maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: "1rem", fontWeight: 600 }}>Install Obulou Apps</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {ios
              ? "In Safari, tap Share then select Add to Home Screen."
              : "Open your browser menu and select Install app (Chrome/Edge) or Add to Home Screen (Android). Requires HTTPS."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button size="small" onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function ToolSwitcher() {
  const [anchor, setAnchor] = useState(null);
  const { pathname } = useLocation();
  const activeTool = findTool(pathname);

  return (
    <>
      <Tooltip title="Switch tool" arrow>
        <IconButton
          size="small"
          data-testid="tool-switcher-button"
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label="Switch tool"
          sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}
        >
          <AppsRounded sx={{ fontSize: 19 }} />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { sx: { minWidth: 220, mt: 0.5 } } }}
      >
        <MenuItem
          component={RouterLink}
          to="/"
          selected={!activeTool}
          onClick={() => setAnchor(null)}
          data-testid="tool-switcher-home"
          sx={{ fontSize: "0.875rem", py: 1 }}
        >
          All tools
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        {TOOLS.map(({ id, route, title }) => (
          <MenuItem
            key={id}
            component={RouterLink}
            to={route}
            selected={activeTool?.id === id}
            onClick={() => setAnchor(null)}
            data-testid={`tool-switcher-${id}`}
            sx={{ fontSize: "0.875rem", py: 1 }}
          >
            {title}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function Header() {
  const { pathname } = useLocation();
  const tool = findTool(pathname);

  return (
    <AppBar position="sticky" className="no-print" data-testid="app-header">
      <Container maxWidth="lg" disableGutters>
        <Toolbar sx={{ gap: 0.5, minHeight: { xs: 56, sm: 56 }, px: { xs: 2, sm: 3 } }}>
          <Box sx={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center" }}>
            {tool ? (
              <Button
                component={RouterLink}
                to="/"
                size="small"
                color="inherit"
                startIcon={<ArrowBackRounded sx={{ fontSize: 16 }} />}
                data-testid="back-to-launcher-button"
                sx={{
                  ml: -1,
                  color: "text.secondary",
                  "&:hover": { color: "text.primary", bgcolor: "transparent" },
                }}
              >
                All tools
              </Button>
            ) : (
              <Link
                component={RouterLink}
                to="/"
                underline="none"
                color="text.primary"
                data-testid="brand-link"
                sx={{
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  letterSpacing: "-0.02em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: "primary.main" }}
                />
                Obulou Apps
              </Link>
            )}
          </Box>
          <InstallButton />
          <ToolSwitcher />
          <ThemeToggle />
        </Toolbar>
      </Container>
    </AppBar>
  );
}

function Footer() {
  return (
    <Box
      component="footer"
      className="no-print"
      data-testid="app-footer"
      sx={{ mt: 8, borderTop: 1, borderColor: "divider" }}
    >
      <Container
        maxWidth="lg"
        sx={{
          py: 3,
          px: { xs: 2, sm: 3 },
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
          flexWrap: "wrap",
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
          apps.obulou.com
        </Typography>
        <Typography variant="caption" color="text.secondary">
          No accounts · No telemetry
        </Typography>
      </Container>
    </Box>
  );
}

export default function AppShell() {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header />
      <Box component="main" sx={{ flex: 1 }}>
        <Outlet />
      </Box>
      <Footer />
    </Box>
  );
}
