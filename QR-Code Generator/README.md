# QR Code Generator

A QR code generator for **links, text, Wi-Fi networks, email and phone numbers**, with a live preview, custom colours, and PNG or SVG download. Built with **Node.js, Express, EJS and the `qrcode` library**.

![QR Code Generator](screenshots/qr-light.png)

![QR Code Generator – Wi-Fi code in dark mode](screenshots/qr-dark.png)

## Features

- **Five content types**

  | Type | What happens when someone scans it |
  |---|---|
  | Link | Opens the website (`https://` is added automatically if missing) |
  | Text | Shows the message |
  | Wi-Fi | Joins the network without typing the password (WPA, WEP, open and hidden networks) |
  | Email | Opens a new email with the address, subject and message filled in |
  | Phone | Offers to call the number |

- **Live preview** that updates as you type
- **Custom colours** with six presets, plus a **warning when the contrast is too low** to scan reliably
- **Error correction level** (L, M, Q, H), **download size** (256 to 2048 px) and **border** options
- **Download as PNG or SVG**, or **copy the image** to the clipboard
- **Input validation** with clear messages (invalid email, spaces in a link, missing Wi-Fi password, content too long)
- **REST API** (`POST /api/qr`) that returns the image
- **Light and dark themes**, keyboard-accessible tabs and a responsive layout

## Tech stack

| Layer | Technology |
|---|---|
| Server | Node.js, Express, [`qrcode`](https://www.npmjs.com/package/qrcode) |
| Page | EJS template, CSS, vanilla JavaScript |

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 18 or later.

```bash
cd "QR-Code Generator"
npm install      # first time only
npm start
```

You'll see `QR Code Generator running on http://localhost:3000`. Open **http://localhost:3000**, then:

1. Pick a type (**Link**, **Text**, **Wi-Fi**, **Email** or **Phone**) and fill it in.
2. Optionally change the colours, error correction, size and border.
3. Click **Download PNG**, **SVG** or **Copy**.

Always test a code with your phone camera before printing it.

To use a different port: `PORT=4000 npm start` (macOS/Linux) or `$env:PORT=4000; npm start` (PowerShell).

## REST API

### `POST /api/qr`

```bash
curl -X POST http://localhost:3000/api/qr \
  -H "Content-Type: application/json" \
  -d '{"text": "https://example.com", "format": "png", "size": 512}' \
  --output qr.png
```

| Field | Type | Default | Description |
|---|---|---|---|
| `text` | string | required | Content of the QR code (up to 1000 characters) |
| `format` | `"svg"` or `"png"` | `"svg"` | Image format |
| `size` | number | `512` | Width in pixels, 128 to 2048 |
| `margin` | number | `2` | Border (quiet zone) in modules, 0 to 10 |
| `ecc` | `"L"`, `"M"`, `"Q"`, `"H"` | `"M"` | Error correction: higher survives more damage but makes a denser code |
| `dark` / `light` | `"#rrggbb"` | `#000000` / `#ffffff` | Foreground and background colours |

The response is the image itself. The `X-QR-Version` header gives the QR version (1 to 40). Invalid input returns **400**, and content too large for a QR code returns **413**, each with an `{ "error": "..." }` message.

### Content formats

The page builds these standard formats, which you can also send to the API:

| Type | Format |
|---|---|
| Wi-Fi | `WIFI:T:WPA;S:<network>;P:<password>;;` (`\ ; , : "` are escaped with `\`) |
| Email | `mailto:name@example.com?subject=...&body=...` |
| Phone | `tel:+919876543210` |

## Project structure

```
QR-Code Generator/
├── index.js            Express server and API (port 3000)
├── views/
│   └── index.ejs       Page template
├── public/
│   ├── styles.css
│   └── app.js          Live preview, content types, download and copy
├── screenshots/
└── package.json
```
