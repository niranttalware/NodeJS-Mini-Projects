const path = require("path");
const express = require("express");
const axios = require("axios");
const { convert, parseJson } = require("./lib/converter");

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_FETCH_BYTES = 1024 * 1024; // 1 MB

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

// The page uses the same converter as the API, so results are identical.
app.get("/converter.js", (req, res) => res.sendFile(path.join(__dirname, "lib", "converter.js")));
app.get("/favicon.ico", (req, res) => res.sendStatus(204));

const INDENTS = { 0: "", 2: "  ", 4: "    ", tab: "\t" };

/**
 * POST /api/convert
 * Body: { "json": "<JSON text>", "rootName": "root", "indent": 2 | 4 | "tab" | 0, "declaration": true }
 * Returns: { "xml": "..." }
 */
app.post("/api/convert", (req, res) => {
  const { json, rootName, indent = 2, declaration = true } = req.body || {};
  if (typeof json !== "string" || !json.trim()) {
    return res.status(400).json({ error: 'Send your JSON as text in the "json" field.' });
  }
  if (!(String(indent) in INDENTS)) {
    return res.status(400).json({ error: 'indent must be 0, 2, 4 or "tab".' });
  }
  try {
    const xml = convert(parseJson(json), { rootName, indent: INDENTS[indent], declaration: declaration !== false });
    res.json({ xml });
  } catch (err) {
    res.status(400).json({ error: `Invalid JSON: ${err.message}` });
  }
});

/**
 * GET /api/fetch?url=https://...
 * Downloads JSON from a URL on the server (browsers often block this because of CORS).
 */
app.get("/api/fetch", async (req, res) => {
  let url;
  try {
    url = new URL(String(req.query.url || ""));
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    return res.status(400).json({ error: "Enter a full web address starting with http:// or https://" });
  }

  try {
    const response = await axios.get(url.href, {
      timeout: 10000,
      maxContentLength: MAX_FETCH_BYTES,
      responseType: "text",
      transformResponse: (body) => body,
      headers: { Accept: "application/json" },
    });
    try {
      const data = JSON.parse(response.data);
      res.json({ json: JSON.stringify(data, null, 2) });
    } catch {
      res.status(422).json({ error: "That address didn't return JSON." });
    }
  } catch (err) {
    const status = err.response?.status;
    const message = status
      ? `The website responded with an error (${status}).`
      : err.code === "ECONNABORTED"
        ? "The website took too long to respond."
        : err.message?.includes("maxContentLength")
          ? "That file is larger than 1 MB."
          : "Couldn't reach that address. Check the URL and your internet connection.";
    res.status(502).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`JSON to XML Converter running on http://localhost:${PORT}`);
});
