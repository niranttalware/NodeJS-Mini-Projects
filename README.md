# Node.js Mini Projects

Three small, complete Node.js web applications. Each one has its own README with screenshots, features, API docs and project structure.

| Project | Description | Stack |
|---|---|---|
| [**Chat Room**](./Chat-Application) | Real-time group chat with online users, typing indicator, timestamps and dark mode | Node.js, Express, Socket.IO |
| [**JSON to XML Converter**](./JsonToXML%20Convertor) | Converts JSON to clean XML live as you type, with file upload, URL loading, helpful error messages and a REST API | Node.js, Express, Axios |
| [**QR Code Generator**](./QR-Code%20Generator) | QR codes for links, text, Wi-Fi, email and phone numbers, with custom colours, live preview and PNG/SVG download | Node.js, Express, EJS, qrcode |

<p>
  <img src="Chat-Application/screenshots/chat-light.png" alt="Chat Room" width="32%">
  <img src="JsonToXML%20Convertor/screenshots/converter-light.png" alt="JSON to XML Converter" width="32%">
  <img src="QR-Code%20Generator/screenshots/qr-light.png" alt="QR Code Generator" width="32%">
</p>

## Quick start

**Requirements:** [Node.js](https://nodejs.org/) 18 or later.

```bash
git clone https://github.com/niranttalware/NodeJS-Mini-Projects.git
cd NodeJS-Mini-Projects
```

Every project runs the same way: go into its folder, install once, then start it.

| Project | Commands | Then open |
|---|---|---|
| Chat Room | `cd Chat-Application`<br>`npm install`<br>`npm start` | http://localhost:8000 |
| JSON to XML Converter | `cd "JsonToXML Convertor"`<br>`npm install`<br>`npm start` | http://localhost:3000 |
| QR Code Generator | `cd "QR-Code Generator"`<br>`npm install`<br>`npm start` | http://localhost:3000 |

Press **Ctrl+C** to stop a server. The converter and the QR generator both use port 3000, so run one at a time, or start one on another port with `PORT=4000 npm start` (PowerShell: `$env:PORT=4000; npm start`).

`node_modules` is not committed, which is why `npm install` is needed the first time.
