# Chat Room – Real-time Group Chat

A real-time group chat built with **Node.js, Express and Socket.IO**. Everyone who opens the page joins one shared room, and messages, joins, leaves and "is typing…" updates appear for everyone instantly, with no page refresh.

![Chat Room – desktop](screenshots/chat-light.png)

| Join screen | Dark mode | Mobile |
|---|---|---|
| ![Join screen](screenshots/join-screen.png) | ![Dark mode](screenshots/chat-dark.png) | ![Mobile](screenshots/chat-mobile.png) |

## Features

- **Instant messaging** over WebSockets (Socket.IO)
- **Online users list** with coloured initials avatars and a live count
- **Typing indicator** ("Ravi is typing…", "Several people are typing")
- **Join and leave notifications** in the chat
- **Message grouping and timestamps**: consecutive messages from one person are grouped
- **Unread count in the browser tab** and a notification sound for new messages
- **Connection status** with automatic reconnect
- **Responsive layout**: the people list becomes a slide-out menu on phones
- **Light and dark themes** that follow the system setting
- **Safe by default**: messages are rendered as plain text (no HTML injection), and names and messages are trimmed and length-limited on the server

## Tech stack

| Layer | Technology |
|---|---|
| Server | Node.js, Express, Socket.IO |
| Client | HTML, CSS, vanilla JavaScript, Socket.IO client |

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 18 or later.

```bash
cd Chat-Application
npm install      # first time only
npm start
```

You'll see `Chat server running on http://localhost:8000`.

1. Open **http://localhost:8000** in your browser.
2. Enter your name and click **Join chat**.
3. To chat as a second person, open the same address in another browser window, enter a different name, and send messages between the windows.

Press **Ctrl+C** in the terminal to stop the server.

### Other ways to run it

| Command | What it does |
|---|---|
| `npm start` | Starts the server |
| `npm run dev` | Starts the server and restarts it automatically when you edit server code (uses nodemon) |

You can also open `public/index.html` with VS Code **Live Server** (any localhost port) while `npm start` is running.

## How it works

```
Browser A ──┐                         ┌── Browser B
            │   WebSocket (Socket.IO) │
            └────►  Node.js server  ◄─┘
                 (keeps the list of
                  people online)
```

1. The browser connects to the server with Socket.IO and sends `new-user-joined` with the user's name.
2. When someone sends a message, the server **broadcasts** it to everyone else with the sender's name and time.
3. The server tracks who is online and sends the updated list whenever someone joins or leaves.
4. Messages are not stored: they exist only while people are on the page.

### Socket events

| Event | Direction | Payload |
|---|---|---|
| `new-user-joined` | client → server | `name` |
| `send` | client → server | `message` |
| `typing` | client → server | `true` / `false` |
| `users` | server → clients | `[{ id, name }]` |
| `user-joined` / `user-left` | server → clients | `name` |
| `receive` | server → clients | `{ id, user, message, time }` |
| `typing` | server → clients | `{ id, user, isTyping }` |

## Project structure

```
Chat-Application/
├── server/
│   └── index.js        Express + Socket.IO server (port 8000)
├── public/             Files served to the browser
│   ├── index.html
│   ├── css/styles.css
│   ├── js/client.js    Chat logic in the browser
│   └── assets/         Logo and notification sound
├── screenshots/
└── package.json
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `EADDRINUSE: port 8000` | The server is already running in another terminal. Stop it with Ctrl+C or use that one. |
| Page says "Chat server is not running" | Run `npm start` in the `Chat-Application` folder, then refresh. |
| No notification sound | Browsers block sound until you click on the page once. |

## Possible improvements

- Save message history in a database (e.g. MongoDB)
- Multiple rooms and private messages
- Let people on other devices join over the network or the internet
