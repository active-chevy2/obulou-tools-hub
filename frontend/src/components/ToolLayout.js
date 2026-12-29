import React from "react";
import { Box, Container, Typography } from "@mui/material";
import { TOOLS } from "../toolIcons";
import { InfoTooltip } from "./InfoTooltip";

export function ToolLayout({
  toolId,
  children,
  maxWidth = "lg",
  title,
  description,
  note,
  noteTestId,
  actions,
}) {
  const tool = TOOLS.find((t) => t.id === toolId) || TOOLS[0];
  const heading = title ?? tool.title;
  const subtext = description !== undefined ? description : tool.description;

  return (
    <Container
      maxWidth={maxWidth}
      sx={{ pt: { xs: 4, md: 6 }, pb: 4, px: { xs: 2, sm: 3 } }}
      data-testid={`tool-page-${toolId}`}
    >
      <Box
        className="no-print"
        sx={{
          mb: 4,
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "flex-start" },
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0, maxWidth: "40rem" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <Typography
              variant="h2"
              component="h1"
              data-testid="tool-header-title"
              sx={{ fontSize: { xs: "1.5rem", md: "1.75rem" } }}
            >
              {heading}
            </Typography>
            {note && <InfoTooltip text={note} label="Privacy and execution details" testId={noteTestId} />}
          </Box>
          {subtext && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              {subtext}
            </Typography>
          )}
        </Box>
        {actions && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0, flexWrap: "wrap" }}>
            {actions}
          </Box>
        )}
      </Box>
      {children}
    </Container>
  );
}
