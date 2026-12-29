import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Container, Typography } from "@mui/material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Seo } from "../components/Seo";
import { HeaderActions } from "../components/AppShell";
import { TOOLS } from "../toolIcons";

export default function Launcher() {
  return (
    <Container maxWidth="md" sx={{ pt: { xs: 5, md: 8 }, pb: 4, px: { xs: 2, sm: 3 } }}>
      <Seo path="/" title="" />

      <Box
        sx={{
          mb: 5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography
          variant="h1"
          data-testid="hero-title"
          sx={{ fontSize: { xs: "1.75rem", sm: "2.25rem" } }}
        >
          Tools
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, ml: "auto" }}>
          <HeaderActions />
        </Box>
      </Box>

      <Box
        component="nav"
        aria-label="Available tools"
        data-testid="launcher-grid"
        sx={{ borderTop: 1, borderColor: "divider" }}
      >
        {TOOLS.map(({ id, route, title, description }) => (
          <Box
            key={id}
            component={RouterLink}
            to={route}
            data-testid={`launcher-tile-${id}`}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 3,
              py: 2.5,
              borderBottom: 1,
              borderColor: "divider",
              textDecoration: "none",
              color: "inherit",
              transition: "background-color .15s ease",
              "&:hover .tool-row-title": { color: "primary.main" },
              "&:hover .tool-row-arrow": { transform: "translateX(0.1875rem)", color: "text.primary" },
              "&:focus-visible": {
                outline: "var(--focus-ring) solid",
                outlineColor: "primary.main",
                outlineOffset: "calc(-1 * var(--focus-ring))",
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover .tool-row-arrow": { transform: "none" },
              },
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                className="tool-row-title"
                variant="subtitle1"
                sx={{ fontSize: "1rem", transition: "color .15s ease" }}
              >
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {description}
              </Typography>
            </Box>
            <ArrowForwardRounded
              className="tool-row-arrow"
              sx={{
                fontSize: "1.125rem",
                color: "text.secondary",
                flexShrink: 0,
                transition: "transform .15s ease, color .15s ease",
              }}
            />
          </Box>
        ))}
      </Box>
    </Container>
  );
}
