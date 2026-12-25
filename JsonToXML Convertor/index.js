const path = require("path");
const express = require("express");
const axios = require("axios");
const json2xml = require("json2xml");

const app = express();
const PORT = process.env.PORT || 3000;
const API_URL = "https://jsonplaceholder.typicode.com/posts";

// Home page (public/index.html) and its styles.
app.use(express.static(path.join(__dirname, "public")));

// Browsers ask for this automatically; answer it so it isn't treated as a post id.
app.get("/favicon.ico", (req, res) => res.sendStatus(204));

/**
 * GET /:id          -> downloads the post as <id>.xml
 * GET /:id?view=1   -> shows the XML in the browser instead of downloading
 */
app.get("/:id", async (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return res.status(400).json({ message: "The post id must be a positive whole number, e.g. /1" });
  }

  try {
    const { data } = await axios.get(`${API_URL}/${id}`, { timeout: 10000 });

    const post = {
      userId: data.userId,
      id: data.id,
      title: data.title,
    };

    // Wrap the fields in a single <post> root element so the result is valid XML.
    const xml = json2xml({ post }, { header: true });

    res.type("application/xml");
    if (!req.query.view) {
      res.attachment(`${id}.xml`);
    }
    res.send(xml);
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ message: `Post ${id} was not found. Try an id from 1 to 100.` });
    }
    console.error(`Could not fetch post ${id}:`, error.message);
    res.status(502).json({ message: "Could not reach the JSON source API. Check your internet connection and try again." });
  }
});

app.listen(PORT, () => {
  console.log(`JSON to XML Converter running on http://localhost:${PORT}`);
});
