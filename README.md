# Node.js Mini Projects

A collection of small Node.js applications.

| Project | Description | Stack |
|---|---|---|
| [Chat-Application](./Chat-Application) | **Chat Room** – real-time group chat with online users, typing indicator and timestamps | Node.js, Express, Socket.IO, HTML/CSS/JS |
| [JsonToXML Convertor](./JsonToXML%20Convertor) | Converts any JSON (pasted, uploaded or loaded from a URL) into clean XML, live as you type | Node.js, Express, Axios |
| [QR-Code Generator](./QR-Code%20Generator) | Creates QR codes for links, text, Wi-Fi, email and phone numbers, with custom colours and PNG/SVG download | Node.js, Express, EJS, qrcode |

Requires [Node.js](https://nodejs.org/) 18 or later. `node_modules` is not committed: run `npm install` in each project before starting it.

## Chat-Application

```bash
cd Chat-Application/nodeServer
npm install
npm start
```

Open **http://localhost:8000**, enter a name, then open the same address in a second window to chat as another person.
The page also works from VS Code Live Server (any `localhost` port) while the server is running.

## JsonToXML Convertor

```bash
cd "JsonToXML Convertor"
npm install
npm start
```

Open **http://localhost:3000**, then:

1. Paste JSON on the left, drop or upload a `.json` file, use **Load from URL**, or pick an example.
2. The XML appears on the right as you type. Choose the root element name, indentation and whether to include the XML declaration.
3. Click **Copy** or **Download .xml**.

Invalid JSON is reported with the line, column and a hint (for example "Remove the extra comma before ']'").

How JSON maps to XML:

| JSON | XML |
|---|---|
| `{"name": "Asha"}` | `<root><name>Asha</name></root>` |
| `{"skills": ["Node", "SQL"]}` | `<skills><skill>Node</skill><skill>SQL</skill></skills>` |
| `{"manager": null}` | `<manager/>` |
| `{"first name": 1}` | `<first_name>1</first_name>` (invalid XML names are fixed) |

It also has an API:

```bash
curl -X POST http://localhost:3000/api/convert \
  -H "Content-Type: application/json" \
  -d '{"json": "{\"name\": \"Asha\"}", "rootName": "user", "indent": 2}'
# -> {"xml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<user>\n  <name>Asha</name>\n</user>\n"}
```

`indent` can be `0`, `2`, `4` or `"tab"`; `declaration: false` leaves out the `<?xml ...?>` line.

## QR-Code Generator

```bash
cd "QR-Code Generator"
npm install
npm start
```

Open **http://localhost:3000**, then:

1. Pick a type – **Link**, **Text**, **Wi-Fi**, **Email** or **Phone** – and fill it in. The preview updates as you type.
2. Optionally pick colours (or a preset), error correction level, download size and border.
3. Click **Download PNG**, **SVG**, or **Copy** to put the image on your clipboard.

A warning appears if your colours have too little contrast to scan reliably.

It also has an API that returns the image:

```bash
curl -X POST http://localhost:3000/api/qr \
  -H "Content-Type: application/json" \
  -d '{"text": "https://example.com", "format": "png", "size": 512}' \
  --output qr.png
```

Options: `format` (`svg` or `png`), `size` (128–2048), `margin` (0–10), `ecc` (`L`, `M`, `Q`, `H`), `dark` and `light` (colours like `#111827`).

> JsonToXML Convertor and QR-Code Generator both use port 3000, so run one at a time.
