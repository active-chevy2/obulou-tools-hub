import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Container, Typography } from "@mui/material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Seo } from "../components/Seo";
import { TOOLS } from "../toolIcons";
import { FONT_MONO } from "../theme";

export default function Launcher() {
  return (
    <Container maxWidth="md" sx={{ pt: { xs: 5, md: 8 }, pb: 4, px: { xs: 2, sm: 3 } }}>
      <Seo path="/" title="" />

      <Box sx={{ mb: 5 }}>
        <Typography
          variant="h1"
          data-testid="hero-title"
          sx={{ fontSize: { xs: "1.75rem", sm: "2.25rem" } }}
        >
          Tools
        </Typography>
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
              "&:hover .tool-row-arrow": { transform: "translateX(3px)", color: "text.primary" },
              "&:focus-visible": {
                outline: "2px solid",
                outlineColor: "primary.main",
                outlineOffset: -2,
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
                fontSize: 18,
                color: "text.secondary",
                flexShrink: 0,
                transition: "transform .15s ease, color .15s ease",
              }}
            />
          </Box>
        ))}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 3 }}>
        Only{" "}
        <Box component="span" sx={{ fontFamily: FONT_MONO }}>
          rel=&quot;me&quot; Checker
        </Box>{" "}
        fetches pages server-side. All other tools process files locally in your browser.
      </Typography>
    </Container>
  );
}
