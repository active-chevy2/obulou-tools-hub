import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Link,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import { ToolLayout } from "../components/ToolLayout";
import { CopyButton } from "../components/CopyButton";
import { InfoTooltip } from "../components/InfoTooltip";
import { API } from "../config";
import { extractRelMe, normaliseInputUrl } from "../lib/relMe";
import { FONT_MONO } from "../theme";

const SNIPPET = '<a rel="me" href="https://mastodon.social/@yourname">Mastodon</a>';

function MatchRow({ item, index }) {
  return (
    <Box
      data-testid={`rel-me-result-${index}`}
      sx={{
        py: 2,
        borderBottom: 1,
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        gap: 0.75,
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          {item.isHttp && item.resolvedUrl ? (
            <Link
              href={item.resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              sx={{
                color: "primary.main",
                fontFamily: FONT_MONO,
                fontSize: "0.8125rem",
                wordBreak: "break-all",
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
              }}
            >
              {item.resolvedUrl}
              <OpenInNewRounded sx={{ fontSize: 13, flexShrink: 0 }} />
            </Link>
          ) : (
            <Typography sx={{ fontFamily: FONT_MONO, fontSize: "0.8125rem", wordBreak: "break-all" }}>
              {item.resolvedUrl || item.displayHref}
            </Typography>
          )}
        </Box>
        {item.resolvedUrl && (
          <CopyButton text={item.resolvedUrl} label="Copy URL" data-testid={`rel-me-copy-link-${index}`} />
        )}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, rowGap: 0.5 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
          {`<${item.tag} rel="${item.rel}">`}
        </Typography>
        {item.resolvedUrl && item.displayHref !== item.resolvedUrl && (
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
            href: {item.displayHref}
          </Typography>
        )}
        {item.text && (
          <Typography variant="caption" color="text.secondary">
            {item.text}
          </Typography>
        )}
        {item.title && (
          <Typography variant="caption" color="text.secondary">
            title: {item.title}
          </Typography>
        )}
        {item.type && (
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: FONT_MONO }}>
            type: {item.type}
          </Typography>
        )}
        {item.protocol === "http:" && (
          <Chip size="small" color="warning" variant="outlined" label="HTTP" />
        )}
        {item.isDuplicate && (
          <Chip size="small" variant="outlined" label="Duplicate" />
        )}
      </Box>
    </Box>
  );
}

export default function RelMeChecker() {
  const [url, setUrl] = useState("");
  const [captcha, setCaptcha] = useState(null);
  const [answer, setAnswer] = useState("");
  const [hp, setHp] = useState("");
  const [status, setStatus] = useState(null);
  const [meta, setMeta] = useState("");
  const [matches, setMatches] = useState([]);
  const [busy, setBusy] = useState(false);
  const urlRef = useRef(null);

  const loadCaptcha = useCallback(async () => {
    try {
      const res = await fetch(`${API}/challenge`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to load verification challenge.");
      setCaptcha(data);
      setAnswer("");
    } catch (err) {
      setCaptcha(null);
      setStatus({ type: "error", msg: err.message });
    }
  }, []);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha]);

  const reset = () => {
    setStatus(null);
    setMeta("");
    setMatches([]);
  };

  const submit = async (e) => {
    e.preventDefault();
    reset();
    const target = normaliseInputUrl(url);
    if (!target) {
      setStatus({ type: "error", msg: "Enter a valid URL." });
      return;
    }
    if (!captcha) {
      setStatus({ type: "info", msg: "Loading verification challenge…" });
      await loadCaptcha();
      return;
    }
    if (!answer.trim()) {
      setStatus({ type: "error", msg: "Enter the verification math result." });
      return;
    }
    setUrl(target);
    setBusy(true);
    setStatus({ type: "info", msg: "Fetching page…" });
    try {
      const params = new URLSearchParams({
        url: target,
        captchaToken: captcha.token,
        captchaAnswer: answer.trim(),
        hp,
      });
      const res = await fetch(`${API}/check?${params.toString()}`);
      const data = await res.json().catch(() => ({ error: `Server returned HTTP ${res.status}` }));
      if (!res.ok || data.error) throw new Error(data.error || `Server returned HTTP ${res.status}`);
      const found = extractRelMe(data.html, data.finalUrl || target);
      setMeta(`${data.finalUrl || target} · HTTP ${data.status}`);
      setMatches(found);
      setStatus(
        found.length
          ? { type: "success", msg: `Found ${found.length} rel="me" link(s).` }
          : { type: "warning", msg: `Page loaded (HTTP ${data.status}), no rel="me" links found.` }
      );
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setBusy(false);
      loadCaptcha();
    }
  };

  const clear = () => {
    setUrl("");
    reset();
    loadCaptcha();
    urlRef.current?.focus();
  };

  return (
    <ToolLayout
      toolId="rel-me-checker"
      maxWidth="md"
      note="Pages are fetched server-side to avoid browser CORS restrictions."
    >
      <Typography
        variant="caption"
        color="text.secondary"
        data-testid="rel-me-server-notice"
        sx={{ display: "block", mb: 2.5 }}
      >
        This tool connects to our server for two things: the anti-bot check, and fetching the public website you enter so it can find{" "}
        <Box component="span" sx={{ fontFamily: FONT_MONO }}>
          rel=&quot;me&quot;
        </Box>{" "}
        links.
      </Typography>

      <Box component="form" onSubmit={submit} data-testid="rel-me-form">
        <Stack spacing={2}>
          <TextField
            inputRef={urlRef}
            label="Website URL"
            placeholder="https://example.com or mastodon.social/@you"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            fullWidth
            autoComplete="off"
            slotProps={{ htmlInput: { "data-testid": "rel-me-url-input" } }}
          />
          <input
            type="text"
            name="website"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            data-testid="rel-me-honeypot"
          />
          <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
            <Box
              sx={{
                borderRadius: 1,
                overflow: "hidden",
                border: 1,
                borderColor: "divider",
                height: 40,
                width: 156,
                bgcolor: "#f8fafc",
                display: "grid",
                placeItems: "center",
              }}
            >
              {captcha && (
                <img
                  src={captcha.image}
                  alt="Anti-bot arithmetic challenge"
                  width={156}
                  height={40}
                  style={{ display: "block", filter: "grayscale(1) contrast(1.15)" }}
                  data-testid="rel-me-captcha-image"
                />
              )}
            </Box>
            <Tooltip title="New challenge" arrow>
              <span>
                <IconButton
                  size="small"
                  onClick={loadCaptcha}
                  disabled={busy}
                  data-testid="rel-me-refresh-captcha-button"
                  aria-label="New challenge"
                >
                  <RefreshRounded sx={{ fontSize: 19 }} />
                </IconButton>
              </span>
            </Tooltip>
            <TextField
              label="Math check"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              size="small"
              autoComplete="off"
              sx={{ width: 132 }}
              slotProps={{ htmlInput: { inputMode: "numeric", "data-testid": "rel-me-captcha-input" } }}
            />
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              type="submit"
              variant="contained"
              disabled={busy}
              data-testid="rel-me-submit-button"
            >
              Inspect links
            </Button>
            <Button variant="outlined" onClick={clear} disabled={busy} data-testid="rel-me-clear-button">
              Clear form
            </Button>
          </Stack>
        </Stack>
        {busy && <LinearProgress sx={{ mt: 2 }} />}
      </Box>

      <Box aria-live="polite" sx={{ mt: 3 }}>
        {status && <Alert severity={status.type} data-testid="rel-me-status">{status.msg}</Alert>}
        {meta && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 1.5, fontFamily: FONT_MONO, wordBreak: "break-all" }}
            data-testid="rel-me-meta"
          >
            {meta}
          </Typography>
        )}
      </Box>

      {matches.length > 0 && (
        <Box sx={{ mt: 2, borderTop: 1, borderColor: "divider" }} data-testid="rel-me-results-list">
          {matches.map((m, i) => (
            <MatchRow key={`${m.resolvedUrl}-${i}`} item={m} index={i} />
          ))}
        </Box>
      )}

      <Box
        data-testid="rel-me-explainer"
        sx={{
          mt: 6,
          pt: 3,
          borderTop: 1,
          borderColor: "divider",
          display: "flex",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Typography variant="subtitle2">HTML snippet</Typography>
          <InfoTooltip
            label="How mutual rel=me verification works"
            text="Place this link on your website pointing to your Mastodon or Fediverse profile, then add your website URL to that profile's metadata to receive verification."
          />
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Box
            component="code"
            sx={{
              px: 1.25,
              py: 0.75,
              borderRadius: 1,
              bgcolor: "action.hover",
              fontSize: "0.75rem",
              wordBreak: "break-all",
            }}
          >
            {SNIPPET}
          </Box>
          <CopyButton text={SNIPPET} label="Copy snippet" data-testid="rel-me-copy-snippet" />
        </Box>
      </Box>
    </ToolLayout>
  );
}
