import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { ToolLayout } from "../components/ToolLayout";
import { Dropzone } from "../components/Dropzone";
import { downloadBlob, formatBytes } from "../lib/clipboard";
import { TINY_THRESHOLD_BYTES, extractImagesFromMhtml } from "../lib/mhtml";
import { buildZipBlob, dedupeEntries } from "../lib/zip";
import { FONT_MONO } from "../theme";

const SORTERS = {
  "name-asc": (a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true, sensitivity: "base" }),
  "name-desc": (a, b) => b.filename.localeCompare(a.filename, undefined, { numeric: true, sensitivity: "base" }),
  "size-asc": (a, b) => a.size - b.size,
  "size-desc": (a, b) => b.size - a.size,
  "format-asc": (a, b) => a.badge.localeCompare(b.badge) || a.filename.localeCompare(b.filename, undefined, { numeric: true }),
};

function demoCanvas(label, c1, c2, mime) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 200;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 320, 200);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 320, 200);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(label, 24, 108);
  return c.toDataURL(mime, 0.9).split(",")[1];
}

function buildDemoFile() {
  const parts = [
    ["demo-one.png", "image/png", demoCanvas("Sample 1", "#18181b", "#276C2B", "image/png")],
    ["demo-two.jpg", "image/jpeg", demoCanvas("Sample 2", "#27272a", "#3f3f46", "image/jpeg")],
    ["demo-three.png", "image/png", demoCanvas("Sample 3", "#0f3d16", "#52b859", "image/png")],
  ];
  const B = "----=_ExtraChivoDemoBoundary";
  let out = `From: <Saved by ExtraChivo>\r\nSubject: Demo archive\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n`;
  out += `--${B}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\nContent-Location: https://example.com/\r\n\r\n<html><body><h1>Demo</h1></body></html>\r\n`;
  for (const [name, mime, b64] of parts) {
    out += `--${B}\r\nContent-Type: ${mime}\r\nContent-Transfer-Encoding: base64\r\nContent-Location: https://example.com/img/${name}\r\n\r\n${b64.replace(/(.{76})/g, "$1\r\n")}\r\n`;
  }
  out += `--${B}--\r\n`;
  return new File([out], "demo-archive.mhtml", { type: "multipart/related" });
}

export default function ExtraChivo() {
  const [images, setImages] = useState([]);
  const [archives, setArchives] = useState([]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [includeInline, setIncludeInline] = useState(true);
  const [skipTiny, setSkipTiny] = useState(true);
  const [sortBy, setSortBy] = useState("default");
  const [format, setFormat] = useState("ALL");
  const [lightboxId, setLightboxId] = useState(null);
  const urls = useRef(new Set());
  const uid = useRef(1);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const processFiles = async (files) => {
    setBusy(true);
    setStatus({ type: "info", text: `Parsing ${files.length} archive(s) locally…` });
    await new Promise((r) => setTimeout(r, 30));
    const warnings = [];
    const newImages = [];
    const newArchives = [];
    for (const file of files) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const archiveId = `arch-${uid.current++}`;
        const parts = extractImagesFromMhtml(bytes, file.name);
        const enriched = parts.map((p) => {
          const url = URL.createObjectURL(new Blob([p.bytes], { type: p.mime }));
          urls.current.add(url);
          return {
            ...p,
            id: `img-${uid.current++}`,
            archiveId,
            archiveName: file.name,
            size: p.bytes.length,
            objectUrl: url,
            isTiny: p.bytes.length < TINY_THRESHOLD_BYTES,
            selected: true,
            width: null,
            height: null,
          };
        });
        newArchives.push({ id: archiveId, name: file.name, count: enriched.length });
        newImages.push(...enriched);
        if (!enriched.length) warnings.push(`No images found in "${file.name}".`);
      } catch (err) {
        warnings.push(`Failed to parse "${file.name}": ${err.message}`);
      }
    }
    setImages((p) => [...p, ...newImages]);
    setArchives((p) => [...p, ...newArchives]);
    setBusy(false);
    if (newImages.length) {
      const tiny = skipTiny ? newImages.filter((i) => i.isTiny).length : 0;
      setStatus({
        type: "success",
        text: [
          `Extracted ${newImages.length} image(s) from ${newArchives.length} archive(s).`,
          tiny ? `${tiny} tiny image(s) (< 1 KB) hidden.` : "",
          ...warnings,
        ]
          .filter(Boolean)
          .join(" "),
      });
    } else {
      setStatus({
        type: "warning",
        text: warnings.join(" ") || "No recognisable MIME images or inline data URIs found.",
      });
    }
  };

  const clearAll = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current.clear();
    setImages([]);
    setArchives([]);
    setStatus(null);
    setFormat("ALL");
  };

  const patchImage = (id, patch) => setImages((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const base = useMemo(
    () => images.filter((i) => (includeInline || i.sourceType !== "inline") && (!skipTiny || !i.isTiny)),
    [images, includeInline, skipTiny]
  );
  const formats = useMemo(() => {
    const counts = new Map();
    base.forEach((i) => counts.set(i.badge, (counts.get(i.badge) || 0) + 1));
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [base]);
  const activeFormat = format === "ALL" || formats.some(([f]) => f === format) ? format : "ALL";
  const visible = useMemo(() => {
    const list = base.filter((i) => activeFormat === "ALL" || i.badge === activeFormat);
    return SORTERS[sortBy] ? [...list].sort(SORTERS[sortBy]) : list;
  }, [base, activeFormat, sortBy]);
  const selected = visible.filter((i) => i.selected);
  const selectedBytes = selected.reduce((n, i) => n + i.size, 0);
  const lightbox = images.find((i) => i.id === lightboxId);
  const inlineTotal = images.filter((i) => i.sourceType === "inline").length;
  const tinyTotal = images.filter((i) => i.isTiny).length;

  const setAllVisible = (value) => {
    const ids = new Set(visible.map((i) => i.id));
    setImages((prev) => prev.map((i) => (ids.has(i.id) ? { ...i, selected: value } : i)));
  };

  const downloadZip = () => {
    const zip = buildZipBlob(dedupeEntries(selected));
    downloadBlob(zip, `extrachivo-${new Date().toISOString().slice(0, 10)}.zip`);
  };

  return (
    <ToolLayout
      toolId="extrachivo"
      maxWidth="xl"
      note="Archives are parsed locally in your browser from files saved as 'Webpage, Single File'. Nothing is uploaded."
    >
      <Dropzone
        testId="extrachivo-file-dropzone"
        accept=".mht,.mhtml,multipart/related,message/rfc822"
        title="Drop .mht or .mhtml archives"
        hint="Single-file webpage archives"
        onFiles={processFiles}
      >
        <Button
          size="small"
          variant="outlined"
          onClick={() => processFiles([buildDemoFile()])}
          data-testid="extrachivo-load-demo-button"
        >
          Load sample archive
        </Button>
      </Dropzone>

      {busy && <LinearProgress sx={{ mt: 2 }} />}

      {status && (
        <Alert severity={status.type} sx={{ mt: 2 }} onClose={() => setStatus(null)} data-testid="extrachivo-status">
          {status.text}
        </Alert>
      )}

      {archives.length > 0 && (
        <Box
          sx={{
            mt: 2.5,
            display: "flex",
            gap: 2,
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
          }}
          data-testid="extrachivo-archives"
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}>
            {archives.map((a) => (
              <Typography key={a.id} variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
                {a.name} ({a.count})
              </Typography>
            ))}
          </Box>
          <Button size="small" color="error" variant="outlined" onClick={clearAll} data-testid="extrachivo-clear-all-button">
            Clear archives
          </Button>
        </Box>
      )}

      {images.length > 0 && (
        <>
          <Box sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: "divider" }} data-testid="extrachivo-controls">
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={2}
              sx={{ alignItems: { lg: "center" }, justifyContent: "space-between" }}
            >
              <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                <FormControlLabel
                  control={<Switch size="small" checked={includeInline} onChange={(e) => setIncludeInline(e.target.checked)} />}
                  label={<Typography variant="body2">Inline data URIs ({inlineTotal})</Typography>}
                  data-testid="extrachivo-include-inline"
                />
                <FormControlLabel
                  control={<Switch size="small" checked={skipTiny} onChange={(e) => setSkipTiny(e.target.checked)} />}
                  label={<Typography variant="body2">Skip &lt; 1 KB ({tinyTotal})</Typography>}
                  data-testid="extrachivo-skip-tiny"
                />
                <FormControl size="small" sx={{ minWidth: "10rem" }}>
                  <InputLabel id="ec-sort">Sort by</InputLabel>
                  <Select
                    labelId="ec-sort"
                    label="Sort by"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    data-testid="extrachivo-sort-select"
                  >
                    <MenuItem value="default">Archive order</MenuItem>
                    <MenuItem value="name-asc">Name A–Z</MenuItem>
                    <MenuItem value="name-desc">Name Z–A</MenuItem>
                    <MenuItem value="size-desc">Largest first</MenuItem>
                    <MenuItem value="size-asc">Smallest first</MenuItem>
                    <MenuItem value="format-asc">Format</MenuItem>
                  </Select>
                </FormControl>
              </Stack>

              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  data-testid="extrachivo-selection-summary"
                  sx={{ fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums" }}
                >
                  {selected.length} / {visible.length} selected
                </Typography>
                <Button size="small" onClick={() => setAllVisible(true)} data-testid="extrachivo-select-all">
                  Select all
                </Button>
                <Button size="small" onClick={() => setAllVisible(false)} data-testid="extrachivo-deselect-all">
                  Clear selection
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  disabled={!selected.length}
                  onClick={downloadZip}
                  data-testid="extrachivo-download-zip-button"
                >
                  {selected.length ? `Download ZIP (${formatBytes(selectedBytes)})` : "Download ZIP"}
                </Button>
              </Stack>
            </Stack>

            <Box sx={{ mt: 2 }}>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={activeFormat}
                onChange={(_, v) => v && setFormat(v)}
                data-testid="extrachivo-format-filter"
              >
                <ToggleButton value="ALL">All ({base.length})</ToggleButton>
                {formats.map(([f, n]) => (
                  <ToggleButton key={f} value={f}>
                    {f} ({n})
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Box>

          {visible.length === 0 ? (
            <Alert severity="info" sx={{ mt: 3 }} data-testid="extrachivo-empty-filter">
              No images match the active filters.
              <Button
                size="small"
                onClick={() => {
                  setIncludeInline(true);
                  setSkipTiny(false);
                  setFormat("ALL");
                }}
                sx={{ ml: 1 }}
              >
                Reset filters
              </Button>
            </Alert>
          ) : (
            <Box
              sx={{
                mt: 3,
                display: "grid",
                columnGap: 2.5,
                rowGap: 3.5,
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                  md: "repeat(3, 1fr)",
                  lg: "repeat(4, 1fr)",
                  xl: "repeat(5, 1fr)",
                },
              }}
              data-testid="extrachivo-gallery"
            >
              {visible.map((img, idx) => (
                <Box key={img.id} data-testid={`extrachivo-image-card-${idx}`} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <Box
                    sx={{
                      position: "relative",
                      height: "10.25rem",
                      borderRadius: "0.375rem",
                      border: 1,
                      borderColor: img.selected ? "primary.main" : "divider",
                      overflow: "hidden",
                      bgcolor: "action.hover",
                      backgroundImage:
                        "linear-gradient(45deg,#8882 25%,transparent 25%,transparent 75%,#8882 75%),linear-gradient(45deg,#8882 25%,transparent 25%,transparent 75%,#8882 75%)",
                      backgroundSize: "0.875rem 0.875rem",
                      backgroundPosition: "0 0,0.4375rem 0.4375rem",
                    }}
                  >
                    <Box
                      component="img"
                      src={img.objectUrl}
                      alt={img.filename}
                      loading="lazy"
                      onClick={() => setLightboxId(img.id)}
                      onLoad={(e) => {
                        const nw = e.currentTarget.naturalWidth;
                        const nh = e.currentTarget.naturalHeight;
                        if (img.width !== nw || img.height !== nh) {
                          patchImage(img.id, { width: nw, height: nh });
                        }
                      }}
                      sx={{ width: "100%", height: "100%", objectFit: "contain", cursor: "zoom-in", display: "block" }}
                    />
                    <Checkbox
                      size="small"
                      checked={img.selected}
                      onChange={(e) => patchImage(img.id, { selected: e.target.checked })}
                      sx={{ position: "absolute", top: "0.25rem", left: "0.25rem", bgcolor: "background.paper", borderRadius: "0.28125rem", p: 0.25 }}
                      slotProps={{ input: { "aria-label": `Select ${img.filename}` } }}
                      data-testid={`extrachivo-select-${idx}`}
                    />
                  </Box>

                  <TextField
                    size="small"
                    value={img.filename}
                    sx={{ "& input": { fontSize: "0.78125rem", fontFamily: FONT_MONO } }}
                    onChange={(e) => patchImage(img.id, { filename: e.target.value })}
                    slotProps={{
                      htmlInput: {
                        "aria-label": "File name",
                        "data-testid": `extrachivo-rename-${idx}`,
                      },
                    }}
                  />

                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums" }}>
                    {img.badge} · {formatBytes(img.size)}
                    {img.width && img.height ? ` · ${img.width}×${img.height}` : img.badge === "SVG" ? " · vector" : ""} · {img.sourceType}
                  </Typography>

                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="outlined" onClick={() => setLightboxId(img.id)} data-testid={`extrachivo-view-${idx}`}>
                      Preview
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => downloadBlob(new Blob([img.bytes], { type: img.mime }), img.filename)}
                      data-testid={`extrachivo-download-${idx}`}
                    >
                      Download
                    </Button>
                  </Stack>
                </Box>
              ))}
            </Box>
          )}
        </>
      )}

      <Dialog
        open={Boolean(lightbox)}
        onClose={() => setLightboxId(null)}
        maxWidth="lg"
        fullWidth
        data-testid="extrachivo-lightbox-dialog"
      >
        {lightbox && (
          <>
            <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, pr: 1.5 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle1" noWrap sx={{ fontFamily: FONT_MONO }}>
                  {lightbox.filename}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
                  {lightbox.badge} · {formatBytes(lightbox.size)}
                  {lightbox.width ? ` · ${lightbox.width}×${lightbox.height}` : ""}
                </Typography>
              </Box>
              <Tooltip title="Close preview" arrow>
                <IconButton
                  size="small"
                  onClick={() => setLightboxId(null)}
                  aria-label="Close preview"
                  data-testid="extrachivo-lightbox-close"
                >
                  <CloseRounded sx={{ fontSize: "1.1875rem" }} />
                </IconButton>
              </Tooltip>
            </DialogTitle>
            <DialogContent sx={{ display: "grid", placeItems: "center", bgcolor: "action.hover", py: 3 }}>
              <Box
                component="img"
                src={lightbox.objectUrl}
                alt={lightbox.filename}
                sx={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain" }}
              />
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button
                size="small"
                variant="contained"
                onClick={() => downloadBlob(new Blob([lightbox.bytes], { type: lightbox.mime }), lightbox.filename)}
                data-testid="extrachivo-lightbox-download"
              >
                Download
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </ToolLayout>
  );
}
