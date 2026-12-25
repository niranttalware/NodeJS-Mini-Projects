const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 8000;
const MAX_NAME_LENGTH = 24;
const MAX_MESSAGE_LENGTH = 1000;

// Allow the page from any localhost port (Live Server uses 5500, 5501, ...).
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: LOCAL_ORIGIN, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 1e5,
});

// Also serve the chat page itself, so http://localhost:8000 works without Live Server.
app.use('/nodeServer', (req, res) => res.sendStatus(404));
app.use(express.static(path.join(__dirname, '..')));

const users = new Map(); // socket.id -> display name

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const userList = () => [...users].map(([id, name]) => ({ id, name }));

io.on('connection', (socket) => {
    socket.on('new-user-joined', (rawName) => {
        const name = clean(rawName, MAX_NAME_LENGTH) || 'Guest';
        const isNew = !users.has(socket.id);
        users.set(socket.id, name);
        if (isNew) {
            console.log(`${name} joined`);
            socket.broadcast.emit('user-joined', name);
        }
        io.emit('users', userList());
    });

    socket.on('send', (rawMessage) => {
        const user = users.get(socket.id);
        const message = clean(rawMessage, MAX_MESSAGE_LENGTH);
        if (!user || !message) return;
        socket.broadcast.emit('receive', { id: socket.id, user, message, time: Date.now() });
    });

    socket.on('typing', (isTyping) => {
        const user = users.get(socket.id);
        if (!user) return;
        socket.broadcast.emit('typing', { id: socket.id, user, isTyping: Boolean(isTyping) });
    });

    socket.on('disconnect', () => {
        const user = users.get(socket.id);
        if (!user) return;
        users.delete(socket.id);
        console.log(`${user} left`);
        socket.broadcast.emit('typing', { id: socket.id, user, isTyping: false });
        socket.broadcast.emit('user-left', user);
        io.emit('users', userList());
    });
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Is the chat server already running in another terminal?`);
    } else {
        console.error(err);
    }
    process.exit(1);
});

server.listen(PORT, () => {
    console.log(`Chat server running on http://localhost:${PORT}`);
});
