import React, { useRef, useState } from "react";
import { Box, Typography, alpha, useTheme } from "@mui/material";
import UploadFileRounded from "@mui/icons-material/UploadFileRounded";

export function Dropzone({
  onFiles = () => {},
  accept,
  multiple = true,
  title,
  hint,
  testId,
  inputRef: externalRef,
  children,
}) {
  const theme = useTheme();
  const internalRef = useRef(null);
  const inputRef = externalRef || internalRef;
  const [over, setOver] = useState(false);

  const handle = (list) => {
    const files = Array.from(list || []);
    if (files.length) onFiles(files);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <Box
      data-testid={testId}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { e.preventDefault(); setOver(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer?.files);
      }}
      sx={{
        cursor: "pointer",
        px: { xs: 2.5, md: 3.5 },
        py: { xs: 3, md: 3.5 },
        borderRadius: "0.5625rem",
        border: "var(--hairline) dashed",
        borderColor: over ? "primary.main" : "divider",
        bgcolor: over ? alpha(theme.palette.primary.main, 0.06) : "background.paper",
        transition: "border-color .15s ease, background-color .15s ease",
        "&:hover, &:focus-visible": {
          borderColor: "primary.main",
          outline: "none",
        },
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 0.75,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple={multiple}
        accept={accept}
        data-testid={`${testId}-input`}
        onChange={(e) => handle(e.target.files)}
      />
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <UploadFileRounded sx={{ fontSize: "1.125rem", color: over ? "primary.main" : "text.secondary" }} />
        <Typography variant="subtitle1">{title}</Typography>
      </Box>
      {hint && (
        <Typography variant="body2" color="text.secondary">
          {hint}
        </Typography>
      )}
      {children && (
        <Box
          onClick={(e) => e.stopPropagation()}
          sx={{ mt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}
        >
          {children}
        </Box>
      )}
    </Box>
  );
}
