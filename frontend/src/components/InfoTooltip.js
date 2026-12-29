import React from "react";
import { IconButton, Tooltip } from "@mui/material";
import InfoOutlined from "@mui/icons-material/InfoOutlined";

export function InfoTooltip({ text, label = "More information", testId, size = "small" }) {
  if (!text) return null;
  return (
    <Tooltip title={text} arrow enterTouchDelay={0}>
      <IconButton
        size={size}
        aria-label={label}
        data-testid={testId}
        sx={{
          p: 0.5,
          color: "text.secondary",
          "&:hover": { color: "text.primary", bgcolor: "transparent" },
        }}
      >
        <InfoOutlined sx={{ fontSize: "1rem" }} />
      </IconButton>
    </Tooltip>
  );
}
