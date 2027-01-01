const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const FRANKFURTER = "https://api.frankfurter.dev/v2";
const CACHE_TTL_MS = 60 * 60 * 1000;
const cache = new Map();
const CURRENCY_CODE = /^[A-Z]{3}$/;

app.disable("x-powered-by");
app.use(express.static(path.join(__dirname, "public"), {
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0
}));

async function cachedJson(key, url) {
  const now = Date.now();
  const existing = cache.get(key);
  if (existing && now - existing.savedAt < CACHE_TTL_MS) return existing.data;

  const response = await fetch(url, {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok) {
    const error = new Error(`Exchange-rate provider returned HTTP ${response.status}.`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  cache.set(key, { data, savedAt: now });
  return data;
}

function sendApiError(res, error) {
  console.error("API error:", error.message);
  const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 502;
  res.status(status).json({
    error: "Exchange-rate data is temporarily unavailable. Please try again."
  });
}

app.get("/api/currencies", async (req, res) => {
  try {
    const data = await cachedJson("currencies", `${FRANKFURTER}/currencies`);
    res.set("Cache-Control", "public, max-age=3600");
    res.json(data);
  } catch (error) {
    sendApiError(res, error);
  }
});

app.get("/api/rates", async (req, res) => {
  const base = String(req.query.base || "USD").toUpperCase();
  if (!CURRENCY_CODE.test(base)) {
    return res.status(400).json({ error: "Base currency must be a three-letter code." });
  }

  try {
    const data = await cachedJson(`rates:${base}`, `${FRANKFURTER}/rates?base=${encodeURIComponent(base)}`);
    res.set("Cache-Control", "public, max-age=3600");
    res.json(data);
  } catch (error) {
    sendApiError(res, error);
  }
});

app.get("/api/rate", async (req, res) => {
  const from = String(req.query.from || "").toUpperCase();
  const to = String(req.query.to || "").toUpperCase();

  if (!CURRENCY_CODE.test(from) || !CURRENCY_CODE.test(to)) {
    return res.status(400).json({ error: "Both currencies must be three-letter codes." });
  }

  if (from === to) {
    return res.json({
      date: new Date().toISOString().slice(0, 10),
      base: from,
      quote: to,
      rate: 1
    });
  }

  try {
    const data = await cachedJson(`pair:${from}:${to}`, `${FRANKFURTER}/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}`);
    res.set("Cache-Control", "public, max-age=3600");
    res.json(data);
  } catch (error) {
    sendApiError(res, error);
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Currency converter running at http://localhost:${PORT}`);
});