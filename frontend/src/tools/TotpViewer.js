import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import { ToolLayout } from "../components/ToolLayout";
import { Dropzone } from "../components/Dropzone";
import { InfoTooltip } from "../components/InfoTooltip";
import { copyText } from "../lib/clipboard";
import { generateTOTP, clearKeyCache } from "../lib/totp";
import { parseExportFile } from "../lib/totpParser";
import { FONT_MONO } from "../theme";

const DEMO_VAULT = JSON.stringify({
  encrypted: false,
  items: [
    { name: "Demo GitHub", login: { totp: "otpauth://totp/GitHub:demo@example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=GitHub" } },
    { name: "Demo Mastodon", login: { totp: "otpauth://totp/Mastodon:demo?secret=JBSWY3DPEHPK3PXP&issuer=Mastodon&digits=8" } },
    { name: "Demo Cloud (SHA256, 60s)", login: { totp: "otpauth://totp/Cloud:demo?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA&algorithm=SHA256&period=60" } },
  ],
});

const formatCode = (code) => {
  const half = Math.ceil(code.length / 2);
  return `${code.slice(0, half)} ${code.slice(half)}`;
};

function CodeRow({ account, state, onCopy, index }) {
  const remaining = state ? state.remaining : account.period;
  const pct = (remaining / account.period) * 100;
  const expiring = remaining <= 5;
  const sub = account.account || account.issuer;

  return (
    <Box
      data-testid={`totp-code-card-${index}`}
      sx={{
        py: 2.25,
        borderBottom: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="subtitle1" noWrap>
          {account.name}
        </Typography>
        {sub && (
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
            {sub}
          </Typography>
        )}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 0.75 }}>
          <Box
            component="button"
            type="button"
            onClick={() => onCopy(state?.code)}
            title="Copy code"
            data-testid={`totp-code-value-${index}`}
            sx={{
              all: "unset",
              cursor: "pointer",
              fontFamily: FONT_MONO,
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              fontSize: { xs: "1.5rem", sm: "1.75rem" },
              letterSpacing: "0.06em",
              lineHeight: 1.2,
              color: expiring ? "warning.main" : "text.primary",
              "&:focus-visible": {
                outline: "var(--focus-ring) solid",
                outlineColor: "primary.main",
                outlineOffset: "var(--focus-ring)",
                borderRadius: "0.1875rem",
              },
            }}
          >
            {state ? (state.error ? "Error" : formatCode(state.code)) : "--- ---"}
          </Box>
          <Tooltip title="Copy code" arrow>
            <IconButton
              size="small"
              onClick={() => onCopy(state?.code)}
              data-testid={`totp-copy-button-${index}`}
              aria-label="Copy code"
              sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}
            >
              <ContentCopyRounded sx={{ fontSize: "1rem" }} />
            </IconButton>
          </Tooltip>
        </Box>
        {state?.error && (
          <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>
            {state.error}
          </Typography>
        )}
      </Box>

      <Box sx={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
        <CircularProgress
          variant="determinate"
          value={100}
          size="2.375rem"
          thickness={3}
          sx={{ color: "divider" }}
        />
        <CircularProgress
          variant="determinate"
          value={pct}
          size="2.375rem"
          thickness={3}
          sx={{
            position: "absolute",
            left: 0,
            color: expiring ? "warning.main" : "primary.main",
            "& .MuiCircularProgress-circle": { transition: "stroke-dashoffset .5s linear" },
          }}
        />
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <Typography
            variant="caption"
            sx={{
              fontFamily: FONT_MONO,
              fontVariantNumeric: "tabular-nums",
              fontSize: "0.6875rem",
              fontWeight: 500,
              color: expiring ? "warning.main" : "text.secondary",
            }}
          >
            {remaining}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

export default function TotpViewer() {
  const [accounts, setAccounts] = useState([]);
  const [states, setStates] = useState({});
  const [message, setMessage] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("original");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToastState] = useState({ open: false, msg: "" });
  const setToast = (msg) => setToastState({ open: true, msg });
  const nextId = useRef(1);
  const seen = useRef(new Set());

  useEffect(() => {
    if (!accounts.length) return undefined;
    let cancelled = false;
    const tick = async () => {
      const now = Date.now();
      const updates = {};
      await Promise.all(
        accounts.map(async (acc) => {
          try {
            const r = await generateTOTP(acc, now);
            updates[acc.id] = { code: r.code, remaining: r.remaining, counter: r.counter };
          } catch (err) {
            updates[acc.id] = { code: "", remaining: acc.period, error: err.message };
          }
        })
      );
      if (!cancelled) setStates(updates);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [accounts]);

  const addAccounts = (loaded) => {
    const fresh = [];
    for (const acc of loaded) {
      const key = `${acc.secret}|${acc.name}|${acc.account}`;
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      fresh.push({ ...acc, id: nextId.current++ });
    }
    if (fresh.length) setAccounts((prev) => [...prev, ...fresh]);
    return fresh.length;
  };

  const onFiles = async (files) => {
    const loaded = [];
    const problems = [];
    for (const file of files) {
      try {
        loaded.push(...parseExportFile(file.name, await file.text()));
      } catch (err) {
        problems.push(`${file.name}: ${err.message}`);
      }
    }
    const added = addAccounts(loaded);
    if (problems.length) setMessage({ type: "error", text: problems.join(" | ") });
    else if (added) setMessage({ type: "success", text: `Loaded ${added} account(s).` });
    else if (loaded.length) setMessage({ type: "info", text: "All accounts in the selected file(s) are already loaded." });
    else setMessage({ type: "warning", text: "No TOTP entries found. Verify the file is a Bitwarden Authenticator export." });
  };

  const loadDemo = () => {
    const added = addAccounts(parseExportFile("demo.json", DEMO_VAULT));
    setMessage({ type: "info", text: added ? "Loaded sample vault with fictional accounts." : "Sample vault already loaded." });
  };

  const wipe = () => {
    setAccounts([]);
    setStates({});
    seen.current.clear();
    clearKeyCache();
    setQuery("");
    setConfirmOpen(false);
    setMessage({ type: "success", text: "Vault cleared from memory." });
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = accounts.filter((a) => !q || `${a.name} ${a.account} ${a.issuer}`.toLowerCase().includes(q));
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    if (sort === "account") return [...list].sort((a, b) => (a.account || a.name).localeCompare(b.account || b.name, undefined, { sensitivity: "base" }));
    if (sort === "expiry") return [...list].sort((a, b) => (states[a.id]?.remaining ?? 99) - (states[b.id]?.remaining ?? 99));
    return list;
  }, [accounts, query, sort, states]);

  const onCopy = async (code) => {
    if (!code) return;
    setToast((await copyText(code)) ? "Code copied" : "Copy failed");
  };

  return (
    <ToolLayout
      toolId="totp"
      maxWidth="lg"
      actions={
        <Box
          data-testid="totp-privacy-banner"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
            In-memory only
          </Typography>
          <InfoTooltip
            label="Security details"
            text="Files are read strictly in browser memory, never uploaded or persisted, and wiped when you close this tab or clear the vault. Handle unencrypted exports like passwords."
          />
        </Box>
      }
    >
      <Dropzone
        testId="totp-file-dropzone"
        accept=".json,.csv,application/json,text/csv"
        title="Drop Bitwarden JSON or CSV export"
        hint="Unencrypted export format"
        onFiles={onFiles}
      >
        <Button size="small" variant="outlined" onClick={loadDemo} data-testid="totp-load-demo-button">
          Load sample vault
        </Button>
      </Dropzone>

      {message && (
        <Alert severity={message.type} sx={{ mt: 2 }} onClose={() => setMessage(null)} data-testid="totp-message">
          {message.text}
        </Alert>
      )}

      {accounts.length > 0 && (
        <Box sx={{ mt: 5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2, alignItems: { sm: "center" } }}>
            <TextField
              size="small"
              label="Search accounts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{ flex: 1 }}
              slotProps={{ htmlInput: { "data-testid": "totp-search-input" } }}
            />
            <FormControl size="small" sx={{ minWidth: "10.5rem" }}>
              <InputLabel id="totp-sort-label">Sort by</InputLabel>
              <Select
                labelId="totp-sort-label"
                label="Sort by"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                data-testid="totp-sort-select"
              >
                <MenuItem value="original">Original order</MenuItem>
                <MenuItem value="name">Name A–Z</MenuItem>
                <MenuItem value="account">Account A–Z</MenuItem>
                <MenuItem value="expiry">Expiring soonest</MenuItem>
              </Select>
            </FormControl>
            <Typography
              variant="caption"
              color="text.secondary"
              data-testid="totp-count"
              sx={{ fontFamily: FONT_MONO, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
            >
              {visible.length === accounts.length ? `${accounts.length} loaded` : `${visible.length} / ${accounts.length}`}
            </Typography>
            <Button
              size="small"
              color="error"
              variant="outlined"
              onClick={() => setConfirmOpen(true)}
              data-testid="totp-clear-vault-button"
            >
              Clear vault
            </Button>
          </Stack>

          <Box
            sx={{
              borderTop: 1,
              borderColor: "divider",
              display: "grid",
              columnGap: 4,
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
            }}
            data-testid="totp-cards"
          >
            {visible.map((acc, i) => (
              <CodeRow key={acc.id} account={acc} state={states[acc.id]} onCopy={onCopy} index={i} />
            ))}
          </Box>
          {visible.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
              No accounts match your search.
            </Typography>
          )}
        </Box>
      )}

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} data-testid="totp-confirm-dialog" maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: "1rem", fontWeight: 600 }}>Clear vault from memory?</DialogTitle>
        <DialogContent>
          <DialogContentText variant="body2">
            This removes every loaded account. You will need to re-import the export file to view codes again.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button size="small" onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button size="small" color="error" variant="contained" onClick={wipe} data-testid="totp-confirm-clear-button">
            Clear vault
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={1800}
        onClose={() => setToastState((prev) => ({ ...prev, open: false }))}
        message={toast.msg}
      />
    </ToolLayout>
  );
}
