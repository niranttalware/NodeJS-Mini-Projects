# JSON to XML Converter

A web tool and REST API that converts **JSON into clean, valid XML**, live as you type. Paste JSON, upload a file or load it from a URL, then copy or download the XML. Built with **Node.js and Express**.

![JSON to XML Converter](screenshots/converter-light.png)

| Dark mode | Helpful error messages |
|---|---|
| ![Dark mode](screenshots/converter-dark.png) | ![Error message](screenshots/converter-error.png) |

## Features

- **Live conversion**: the XML updates as you type
- **Three ways to load JSON**: paste, upload or drag-and-drop a `.json` file, or load it from a URL
- **Clear error messages** with line, column and a hint, for example *"Remove the extra comma before ']' (line 3, column 35)"*
- **Options**: root element name, indentation (2 spaces, 4 spaces, tab or minified) and XML declaration on or off
- **Copy** to clipboard or **download** as `.xml`
- **Format** button to tidy up messy JSON
- **Ready-made examples**, including live data from a public API
- **REST API** (`POST /api/convert`) that uses the same converter as the page
- **Private**: pasted and uploaded JSON never leaves the browser
- **Light and dark themes** and a responsive layout

## Tech stack

| Layer | Technology |
|---|---|
| Server | Node.js, Express, Axios (for loading JSON from URLs) |
| Client | HTML, CSS, vanilla JavaScript |
| Converter | Custom module (`lib/converter.js`) shared by the browser and the server |

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 18 or later.

```bash
cd "JsonToXML Convertor"
npm install      # first time only
npm start
```

You'll see `JSON to XML Converter running on http://localhost:3000`. Open **http://localhost:3000**, then:

1. Paste JSON on the left, upload a file, use **Load from URL**, or click an example.
2. The XML appears on the right. Adjust the root element, indentation or declaration if needed.
3. Click **Copy** or **Download .xml**.

To use a different port: `PORT=4000 npm start` (macOS/Linux) or `$env:PORT=4000; npm start` (PowerShell).

## How JSON maps to XML

| JSON | XML |
|---|---|
| `{"name": "Asha"}` | `<root><name>Asha</name></root>` |
| `{"skills": ["Node", "SQL"]}` | `<skills><skill>Node</skill><skill>SQL</skill></skills>` |
| `{"categories": ["a"]}` | `<categories><category>a</category></categories>` |
| `{"manager": null}` | `<manager/>` |
| `{"first name": 1}` | `<first_name>1</first_name>` (invalid XML names are fixed) |
| `{"note": "a & b"}` | `<note>a &amp; b</note>` (special characters are escaped) |

Arrays become a wrapper element whose children use the singular form of its name (`users` → `user`, `addresses` → `address`). When there's no obvious singular, the children are called `item`.

## REST API

### `POST /api/convert`

```bash
curl -X POST http://localhost:3000/api/convert \
  -H "Content-Type: application/json" \
  -d '{"json": "{\"name\": \"Asha\", \"skills\": [\"Node\"]}", "rootName": "user", "indent": 2}'
```

Response:

```json
{ "xml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<user>\n  <name>Asha</name>\n  <skills>\n    <skill>Node</skill>\n  </skills>\n</user>\n" }
```

| Field | Type | Default | Description |
|---|---|---|---|
| `json` | string | required | The JSON text to convert |
| `rootName` | string | `"root"` | Name of the outer element |
| `indent` | `0`, `2`, `4` or `"tab"` | `2` | Indentation; `0` gives minified XML |
| `declaration` | boolean | `true` | Include `<?xml version="1.0" encoding="UTF-8"?>` |

Invalid JSON returns **400** with a message such as `{"error": "Invalid JSON: Remove the extra comma before '}' (line 1, column 8)"}`.

### `GET /api/fetch?url=<address>`

Downloads JSON from a web address on the server (browsers often block this directly because of CORS) and returns `{ "json": "<formatted JSON>" }`. Limited to `http`/`https` addresses, 1 MB and 10 seconds.

## Project structure

```
JsonToXML Convertor/
├── index.js            Express server and API (port 3000)
├── lib/
│   └── converter.js    JSON → XML conversion and JSON error reporting
├── public/             The web page
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── screenshots/
└── package.json
```
