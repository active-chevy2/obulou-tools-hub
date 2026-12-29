import React, { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  ListSubheader,
  Menu,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import { ToolLayout } from "../components/ToolLayout";
import { CopyButton } from "../components/CopyButton";
import { InfoTooltip } from "../components/InfoTooltip";
import { downloadBlob } from "../lib/clipboard";
import { FONT_MONO } from "../theme";
import { PRESETS, buildExport, buildExportData, categoriesOf, mapModels, normalizeBase, sortModels } from "../lib/llm";

function PrintDocument({ data, endpoint }) {
  const generated = `${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC`;
  return (
    <Box
      className="print-doc"
      aria-hidden="true"
      sx={{
        display: "none",
        "@media print": {
          display: "block",
          color: "#111111",
          bgcolor: "#ffffff",
          p: 0,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          // Print uses points, so the printed report keeps its size at any screen scale.
          "& h1": { m: 0, mb: "6pt", fontSize: "15pt" },
          "& .print-meta": { fontSize: "8.25pt", mb: "12pt", fontFamily: "monospace" },
          "& .print-section": { breakInside: "avoid-page", mb: "13.5pt" },
          "& .print-section h2": { m: 0, mb: "4.5pt", fontSize: "9.75pt" },
          "& table": { width: "100%", borderCollapse: "collapse", fontSize: "8.25pt" },
          "& th": { textAlign: "left", borderBottom: "var(--hairline) solid #222", padding: "3pt 4.5pt" },
          "& td": { padding: "2.25pt 4.5pt" },
          "& .print-mono": { fontFamily: "monospace" },
        },
      }}
    >
      <h1>API Models Directory</h1>
      <div className="print-meta">
        <div>Endpoint: {endpoint}</div>
        <div>Scope: {data.scopeLabel}</div>
        <div>Total models: {data.models.length}</div>
        <div>Generated: {generated}</div>
      </div>
      {data.groups
        .filter((g) => g.models.length)
        .map((g) => (
          <section key={g.category} className="print-section">
            {data.grouped && (
              <h2>
                {g.category} ({g.models.length})
              </h2>
            )}
            <table>
              <thead>
                <tr>
                  {["#", "Model ID", ...(data.grouped ? [] : ["Category"]), "Owner", "Created"].map((h) => (
                    <th key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.models.map((m, i) => (
                  <tr key={m.id}>
                    <td>{i + 1}</td>
                    <td className="print-mono">{m.id}</td>
                    {!data.grouped && <td>{m.provider}</td>}
                    <td>{m.owner}</td>
                    <td className="print-mono">{m.created}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
    </Box>
  );
}

export default function LlmInspector() {
  const [baseUrl, setBaseUrl] = useState(() => new URLSearchParams(window.location.search).get("url") || "");
  const [autoV1, setAutoV1] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [models, setModels] = useState([]);
  const [endpoint, setEndpoint] = useState("");
  const [status, setStatus] = useState(null);
  const [errorText, setErrorText] = useState("");
  const [curl, setCurl] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [provider, setProvider] = useState("");
  const [sortMode, setSortMode] = useState("id-asc");
  const [scope, setScope] = useState("all-grouped");
  const [exportAnchor, setExportAnchor] = useState(null);
  const [exportMsg, setExportMsg] = useState(null);
  const [testModel, setTestModel] = useState("");
  const [testPrompt, setTestPrompt] = useState("");
  const [testOut, setTestOut] = useState("");
  const [testMeta, setTestMeta] = useState("");
  const [testBusy, setTestBusy] = useState(false);

  const base = normalizeBase(baseUrl, autoV1);
  const categories = useMemo(() => categoriesOf(models), [models]);
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return sortModels(
      models.filter(
        (m) =>
          (!provider || m.provider === provider) &&
          (!q || m.id.toLowerCase().includes(q) || m.owner.toLowerCase().includes(q) || m.provider.toLowerCase().includes(q))
      ),
      sortMode
    );
  }, [models, filter, provider, sortMode]);

  const authHeaders = (extra = {}) => (apiKey.trim() ? { ...extra, Authorization: `Bearer ${apiKey.trim()}` } : extra);

  const fetchModels = async () => {
    if (!base) {
      setStatus({ type: "error", msg: "Enter a base URL first." });
      return;
    }
    setBusy(true);
    setErrorText("");
    setStatus({ type: "info", msg: "Fetching models…" });
    const url = `${base}/models`;
    try {
      const res = await fetch(url, { headers: authHeaders() });
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch (_) {
        throw new Error(`Response was not valid JSON.\n\nPreview:\n${text.slice(0, 400)}`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}\n\n${JSON.stringify(json, null, 2).slice(0, 900)}`);
      const raw = Array.isArray(json.data) ? json.data : Array.isArray(json.models) ? json.models : Array.isArray(json) ? json : [];
      if (!raw.length) throw new Error(`Endpoint responded HTTP ${res.status} with zero models.\n\nRaw:\n${text.slice(0, 500)}`);
      const mapped = mapModels(raw);
      setModels(mapped);
      setEndpoint(url);
      setFilter("");
      setProvider("");
      setScope("all-grouped");
      setTestModel(mapped[0].id);
      setTestOut("");
      setTestMeta("");
      setStatus({ type: "success", msg: `Loaded ${mapped.length} model(s).` });
    } catch (err) {
      setModels([]);
      setEndpoint("");
      setTestModel("");
      setTestOut("");
      setTestMeta("");
      const msg = String(err?.message || err);
      let hint = "";
      if (/failed to fetch|networkerror|load failed/i.test(msg)) {
        hint = "\n\nBrowser request failed (likely CORS, unreachable local port, or mixed HTTP/HTTPS). Test via cURL below:";
      } else if (/\b(401|403)\b/.test(msg)) {
        hint = "\n\nAuthentication failed. Verify that your API key is valid.";
      } else if (/\b404\b/.test(msg)) {
        hint = "\n\nEndpoint not found. Check whether this provider expects /v1 or a custom subpath.";
      }
      const c = apiKey.trim()
        ? `curl -sS "${base}/models" -H "Authorization: Bearer YOUR_API_KEY"`
        : `curl -sS "${base}/models"`;
      setCurl(c);
      setErrorText(`${msg}${hint}\n\ncURL:\n${c}`);
      setStatus({ type: "error", msg: "Fetch failed." });
    } finally {
      setBusy(false);
    }
  };

  const filterNote = [provider && `Category: ${provider}`, filter.trim() && `Query: "${filter.trim()}"`].filter(Boolean).join(", ");
  const exportData = () => buildExportData({ scope, models, filtered, sortMode, filterNote });

  const doExport = (format) => {
    setExportAnchor(null);
    if (!models.length) return setExportMsg({ type: "error", text: "Fetch models before exporting." });
    const data = exportData();
    if (!data.models.length) return setExportMsg({ type: "error", text: "No models in the selected scope." });
    const out = buildExport(format, data, endpoint || `${base}/models`);
    downloadBlob(new Blob([out.content], { type: out.mime }), `${data.slug}-${new Date().toISOString().slice(0, 10)}.${out.ext}`);
    setExportMsg({ type: "success", text: `Exported ${data.slug}.${out.ext}` });
  };

  const doPrint = () => {
    if (!models.length) return setExportMsg({ type: "error", text: "Fetch models before printing." });
    if (!exportData().models.length) return setExportMsg({ type: "error", text: "No models in the selected scope." });
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  const runTest = async () => {
    if (!base || !testModel) return;
    setTestBusy(true);
    setTestOut("Sending request…");
    setTestMeta("");
    const started = performance.now();
    try {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          model: testModel,
          messages: [{ role: "user", content: testPrompt.trim() || "Reply with only the word: ready" }],
          max_tokens: 150,
        }),
      });
      const ms = Math.round(performance.now() - started);
      const raw = await res.text();
      let json;
      try {
        json = JSON.parse(raw);
      } catch (_) {
        throw new Error(`HTTP ${res.status} ${res.statusText} (non-JSON response):\n${raw.slice(0, 500)}`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}\n${JSON.stringify(json, null, 2).slice(0, 900)}`);
      const choice = json.choices?.[0];
      const reply = (choice && (choice.message?.content ?? choice.message?.reasoning_content ?? choice.text)) ?? JSON.stringify(json, null, 2);
      const u = json.usage;
      setTestOut(
        `${reply}${u ? `\n\nTokens: ${u.prompt_tokens ?? "?"} prompt + ${u.completion_tokens ?? "?"} completion = ${u.total_tokens ?? "?"} total` : ""}`
      );
      setTestMeta(`${ms} ms`);
    } catch (err) {
      setTestOut(`Error: ${err?.message || err}\n\nNote: This model may lack chat permissions for your key, or CORS may block POST /chat/completions.`);
      setTestMeta("Failed");
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <ToolLayout
      toolId="llm-model-inspector"
      note="Requests are sent directly from your browser. API keys stay in memory only and are never saved or sent to this server."
    >
      <Box className="no-print">
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField
              label="Base URL"
              placeholder="api.openai.com or http://localhost:11434"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchModels()}
              fullWidth
              slotProps={{ htmlInput: { "data-testid": "llm-base-url-input" } }}
            />
            <TextField
              label="API key (optional)"
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchModels()}
              fullWidth
              autoComplete="off"
              slotProps={{
                htmlInput: { "data-testid": "llm-api-key-input" },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <InfoTooltip
                        label="API key storage"
                        text="Kept in memory only. Never persisted or transmitted to Obulou."
                      />
                      <IconButton
                        size="small"
                        onClick={() => setShowKey((s) => !s)}
                        aria-label={showKey ? "Hide API key" : "Show API key"}
                        data-testid="llm-toggle-key-button"
                      >
                        {showKey ? <VisibilityOffRounded sx={{ fontSize: "1.125rem" }} /> : <VisibilityRounded sx={{ fontSize: "1.125rem" }} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Stack>

          <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }} data-testid="llm-preset-list">
            {PRESETS.map(([name, url]) => (
              <Button
                key={name}
                size="small"
                variant="outlined"
                onClick={() => setBaseUrl(url)}
                data-testid={`llm-preset-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                sx={{ minHeight: "1.75rem", px: 1.25, fontSize: "0.75rem", color: "text.secondary" }}
              >
                {name}
              </Button>
            ))}
          </Box>

          <Stack direction="row" spacing={2} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Button variant="contained" onClick={fetchModels} disabled={busy} data-testid="llm-fetch-models-button">
              Fetch models
            </Button>
            <FormControlLabel
              control={<Checkbox size="small" checked={autoV1} onChange={(e) => setAutoV1(e.target.checked)} />}
              label={<Typography variant="body2">Auto-append /v1</Typography>}
              data-testid="llm-auto-v1"
            />
            {base && (
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO, wordBreak: "break-all" }}>
                GET {base}/models
              </Typography>
            )}
          </Stack>
        </Stack>
        {busy && <LinearProgress sx={{ mt: 2 }} />}
      </Box>

      {status && (
        <Alert severity={status.type} sx={{ mt: 3 }} className="no-print" data-testid="llm-status">
          {status.msg}
        </Alert>
      )}

      {errorText && (
        <Box
          sx={{ mt: 2, p: 2, borderRadius: "0.375rem", border: 1, borderColor: "error.main", bgcolor: "background.paper" }}
          className="no-print"
          data-testid="llm-error-panel"
        >
          <Box component="pre" sx={{ m: 0, whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: "0.75rem", fontFamily: FONT_MONO }}>
            {errorText}
          </Box>
          <Box sx={{ mt: 1.5 }}>
            <CopyButton text={curl} label="Copy cURL" data-testid="llm-copy-curl-button" />
          </Box>
        </Box>
      )}

      {models.length > 0 && (
        <Box className="no-print" data-testid="llm-results" sx={{ mt: 5 }}>
          <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" } }}>
              <TextField
                size="small"
                label="Filter models"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                sx={{ flex: 1 }}
                slotProps={{ htmlInput: { "data-testid": "llm-model-search-input" } }}
              />
              <FormControl size="small" sx={{ minWidth: "10.625rem" }}>
                <InputLabel id="llm-cat" shrink>Category</InputLabel>
                <Select
                  labelId="llm-cat"
                  label="Category"
                  displayEmpty
                  notched
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  data-testid="llm-provider-filter"
                >
                  <MenuItem value="">All categories</MenuItem>
                  {categories.map((c) => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: "9.375rem" }}>
                <InputLabel id="llm-sort">Sort by</InputLabel>
                <Select
                  labelId="llm-sort"
                  label="Sort by"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value)}
                  data-testid="llm-sort-select"
                >
                  <MenuItem value="id-asc">ID A–Z</MenuItem>
                  <MenuItem value="id-desc">ID Z–A</MenuItem>
                  <MenuItem value="created-desc">Newest first</MenuItem>
                  <MenuItem value="provider-asc">Category</MenuItem>
                </Select>
              </FormControl>
              <Typography
                variant="caption"
                color="text.secondary"
                data-testid="llm-count"
                sx={{ fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
              >
                {filtered.length === models.length ? `${models.length} models` : `${filtered.length} / ${models.length}`}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: "wrap", alignItems: "center" }}>
              <CopyButton getText={() => filtered.map((m) => m.id).join("\n")} label="Copy IDs" data-testid="llm-copy-ids-button" />
              <CopyButton getText={() => JSON.stringify(filtered.map((m) => m.id), null, 2)} label="Copy JSON" data-testid="llm-copy-json-button" />
              <FormControl size="small" sx={{ minWidth: "13.125rem" }}>
                <InputLabel id="llm-scope">Export scope</InputLabel>
                <Select
                  labelId="llm-scope"
                  label="Export scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  data-testid="llm-export-scope"
                >
                  <MenuItem value="all-grouped">All, grouped by category</MenuItem>
                  <MenuItem value="all-flat">All, single list</MenuItem>
                  <MenuItem value="filtered">Current filtered view</MenuItem>
                  <ListSubheader>Specific category</ListSubheader>
                  {categories.map((c) => (
                    <MenuItem key={c} value={`cat:${c}`}>{c}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="outlined" size="small" onClick={(e) => setExportAnchor(e.currentTarget)} data-testid="llm-export-dropdown-button">
                Export list
              </Button>
              <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
                {[["md", "Markdown (.md)"], ["csv", "CSV (.csv)"], ["json", "JSON (.json)"], ["txt", "Plain text (.txt)"]].map(([f, l]) => (
                  <MenuItem key={f} onClick={() => doExport(f)} data-testid={`llm-export-${f}`} sx={{ fontSize: "0.8125rem" }}>
                    {l}
                  </MenuItem>
                ))}
              </Menu>
              <Button variant="outlined" size="small" onClick={doPrint} data-testid="llm-print-button">
                Print directory
              </Button>
            </Stack>
            {exportMsg && (
              <Alert severity={exportMsg.type} sx={{ mt: 1.5 }} onClose={() => setExportMsg(null)} data-testid="llm-export-status">
                {exportMsg.text}
              </Alert>
            )}
          </Box>

          <TableContainer sx={{ mt: 3, maxHeight: "32.5rem" }}>
            <Table size="small" stickyHeader data-testid="llm-models-table">
              <TableHead>
                <TableRow>
                  <TableCell>Model ID</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Owner</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="right" sx={{ width: "6rem" }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((m, i) => (
                  <TableRow key={m.id} hover data-testid={`llm-model-row-${i}`}>
                    <TableCell sx={{ fontFamily: FONT_MONO, wordBreak: "break-all" }}>{m.id}</TableCell>
                    <TableCell sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{m.provider}</TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>{m.owner}</TableCell>
                    <TableCell sx={{ fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums", color: "text.secondary", whiteSpace: "nowrap" }}>
                      {m.created}
                    </TableCell>
                    <TableCell align="right">
                      <CopyButton text={m.id} variant="text" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {filtered.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }} data-testid="llm-empty">
              No models match your filters.
            </Typography>
          )}

          <Box sx={{ mt: 5, pt: 3, borderTop: 1, borderColor: "divider" }} data-testid="llm-tester">
            <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
              Completion tester
            </Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" } }}>
              <FormControl size="small" sx={{ minWidth: "16.25rem" }}>
                <InputLabel id="llm-test-model">Model</InputLabel>
                <Select
                  labelId="llm-test-model"
                  label="Model"
                  value={filtered.some((m) => m.id === testModel) ? testModel : ""}
                  onChange={(e) => setTestModel(e.target.value)}
                  data-testid="llm-test-model-select"
                >
                  {filtered.map((m) => (
                    <MenuItem key={m.id} value={m.id} sx={{ fontFamily: FONT_MONO, fontSize: "0.8125rem" }}>
                      {m.id}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                size="small"
                fullWidth
                label="Prompt"
                placeholder="Reply with only the word: ready"
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runTest()}
                slotProps={{ htmlInput: { "data-testid": "llm-test-prompt-input" } }}
              />
              <Button
                variant="contained"
                onClick={runTest}
                disabled={testBusy || !testModel}
                data-testid="llm-test-prompt-button"
                sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
              >
                Run completion
              </Button>
            </Stack>
            {testOut && (
              <Box sx={{ mt: 2 }}>
                <Box
                  component="pre"
                  data-testid="llm-test-output"
                  sx={{
                    m: 0,
                    p: 2,
                    borderRadius: "0.375rem",
                    bgcolor: "action.hover",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontSize: "0.75rem",
                    fontFamily: FONT_MONO,
                  }}
                >
                  {testOut}
                </Box>
                {testMeta && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    data-testid="llm-test-meta"
                    sx={{ display: "block", mt: 0.75, fontFamily: FONT_MONO }}
                  >
                    {testMeta}
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        </Box>
      )}

      {models.length > 0 && <PrintDocument data={exportData()} endpoint={endpoint} />}
    </ToolLayout>
  );
}
