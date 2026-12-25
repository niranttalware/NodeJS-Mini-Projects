# Node.js Mini Projects

A collection of small Node.js applications.

| Project | Description | Stack |
|---|---|---|
| [Chat-Application](./Chat-Application) | **Chat Room** – real-time group chat with online users, typing indicator and timestamps | Node.js, Express, Socket.IO, HTML/CSS/JS |
| [JsonToXML Convertor](./JsonToXML%20Convertor) | Fetches a post from a public JSON API and downloads it as an XML file | Node.js, Express, Axios, json2xml |
| [QR-Code Generator](./QR-Code%20Generator) | Turns any URL or text into a QR code image | Node.js, Express, EJS, qrcode |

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
node index.js
```

Open **http://localhost:3000/1** to download post 1 as `1.xml` (any id from 1 to 100 works).

## QR-Code Generator

```bash
cd "QR-Code Generator"
npm install
node index.js
```

Open **http://localhost:3000**, enter a URL or text and click **Generate**.

> JsonToXML Convertor and QR-Code Generator both use port 3000, so run one at a time.
