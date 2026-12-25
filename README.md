# Node.js Mini Projects

A collection of small Node.js applications.

| Project | Description | Stack |
|---|---|---|
| [Chat-Application](./Chat-Application) | **Chat Room** – real-time group chat with online users, typing indicator and timestamps | Node.js, Express, Socket.IO, HTML/CSS/JS |
| [JsonToXML Convertor](./JsonToXML%20Convertor) | Fetches a post from a public JSON API, previews it as XML and downloads it as an `.xml` file | Node.js, Express, Axios, json2xml |
| [QR-Code Generator](./QR-Code%20Generator) | Turns any URL or text into a QR code you can download as a PNG | Node.js, Express, EJS, qrcode |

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

Open **http://localhost:3000**, enter a post ID from 1 to 100, then click **Preview** or **Download XML**.
You can also call it directly: `/1` downloads `1.xml`, and `/1?view=1` shows the XML in the browser.
Needs an internet connection, because the posts come from [JSONPlaceholder](https://jsonplaceholder.typicode.com/).

## QR-Code Generator

```bash
cd "QR-Code Generator"
npm install
npm start
```

Open **http://localhost:3000**, enter a URL or text (up to 1000 characters) and click **Generate QR code**, then **Download PNG** to save it.

> JsonToXML Convertor and QR-Code Generator both use port 3000, so run one at a time.
