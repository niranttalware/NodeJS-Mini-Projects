(() => {
    const SERVER_URL = 'http://localhost:8000';
    const GROUP_WINDOW_MS = 5 * 60 * 1000; // messages from the same person within 5 min are grouped
    const APP_TITLE = 'Chat Room';

    const $ = (id) => document.getElementById(id);
    const joinScreen = $('join-screen');
    const joinForm = $('join-form');
    const nameInput = $('name-input');
    const nameError = $('name-error');
    const serverStatus = $('server-status');
    const serverStatusText = $('server-status-text');
    const app = $('app');
    const sidebar = $('sidebar');
    const backdrop = $('backdrop');
    const menuBtn = $('menu-btn');
    const userListEl = $('user-list');
    const onlineCount = $('online-count');
    const roomSub = $('room-sub');
    const meAvatar = $('me-avatar');
    const meName = $('me-name');
    const leaveBtn = $('leave-btn');
    const connPill = $('conn-pill');
    const connText = $('conn-text');
    const messagesEl = $('messages');
    const emptyState = $('empty-state');
    const jumpBtn = $('jump-btn');
    const typingEl = $('typing');
    const form = $('send-container');
    const msgInput = $('msgInput');
    const sendBtn = $('send-btn');

    // The Socket.IO script comes from our Node server. If it didn't load, the server isn't running.
    if (typeof io === 'undefined') {
        setServerStatus('offline', 'Chat server is not running. Start it with "npm start" in the Chat-Application folder, then refresh.');
        $('join-btn').disabled = true;
        return;
    }

    const socket = io(SERVER_URL);
    const notifySound = new Audio('assets/notification.wav');

    let myName = null;
    let lastGroup = null;   // { key, time, body } of the last message group, for grouping
    let unread = 0;
    const typers = new Map(); // socket id -> { name, timer }
    let typingTimer = null;
    let amTyping = false;

    /* ---------- helpers ---------- */

    function setServerStatus(state, text) {
        serverStatus.dataset.state = state;
        serverStatusText.textContent = text;
    }

    function setConnection(state, text) {
        connPill.dataset.state = state;
        connText.textContent = text;
    }

    function initials(name) {
        const parts = name.trim().split(/\s+/);
        return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
    }

    // Distinct avatar colours, all dark enough for white initials to stay readable.
    const AVATAR_COLORS = ['#4f46e5', '#0e7490', '#15803d', '#b45309', '#be123c', '#7e22ce', '#1d4ed8', '#a21caf', '#047857', '#c2410c'];

    function colorFor(name) {
        let hash = 0;
        for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
        return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
    }

    function makeAvatar(name) {
        const el = document.createElement('div');
        el.className = 'avatar';
        el.textContent = initials(name);
        el.style.background = colorFor(name);
        el.setAttribute('aria-hidden', 'true');
        return el;
    }

    const formatTime = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    function isNearBottom() {
        return messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 80;
    }

    function scrollToBottom() {
        messagesEl.scrollTop = messagesEl.scrollHeight;
        jumpBtn.hidden = true;
    }

    /* ---------- messages ---------- */

    function addMessage({ text, user, mine, time, senderId }) {
        emptyState.hidden = true;
        const stick = mine || isNearBottom();
        const key = mine ? 'me' : senderId;
        const grouped = lastGroup && lastGroup.key === key && time - lastGroup.time < GROUP_WINDOW_MS;

        if (!grouped) {
            const group = document.createElement('div');
            group.className = 'group' + (mine ? ' mine' : '');
            if (!mine) group.append(makeAvatar(user));

            const body = document.createElement('div');
            body.className = 'group-body';
            const meta = document.createElement('div');
            meta.className = 'meta';
            const author = document.createElement('span');
            author.className = 'author';
            author.textContent = mine ? 'You' : user;
            const when = document.createElement('time');
            when.dateTime = new Date(time).toISOString();
            when.textContent = formatTime(time);
            meta.append(author, when);
            body.append(meta);
            group.append(body);
            messagesEl.append(group);
            lastGroup = { key, time, body };
        }
        lastGroup.time = time;

        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.textContent = text; // textContent keeps user input safe (no HTML injection)
        bubble.title = new Date(time).toLocaleString();
        lastGroup.body.append(bubble);

        if (stick) scrollToBottom();
        else jumpBtn.hidden = false;
    }

    function addSystemMessage(text) {
        emptyState.hidden = true;
        const stick = isNearBottom();
        const el = document.createElement('div');
        el.className = 'system';
        const span = document.createElement('span');
        span.textContent = text;
        el.append(span);
        messagesEl.append(el);
        lastGroup = null;
        if (stick) scrollToBottom();
    }

    function clearMessages() {
        messagesEl.querySelectorAll('.group, .system').forEach((el) => el.remove());
        emptyState.hidden = false;
        lastGroup = null;
    }

    /* ---------- people online ---------- */

    function renderUsers(users) {
        const sorted = [...users].sort((a, b) =>
            (b.id === socket.id) - (a.id === socket.id) || a.name.localeCompare(b.name));
        userListEl.replaceChildren(...sorted.map((u) => {
            const li = document.createElement('li');
            const avatar = makeAvatar(u.name);
            const status = document.createElement('span');
            status.className = 'presence';
            avatar.append(status);
            const name = document.createElement('span');
            name.className = 'user-name';
            name.textContent = u.name;
            li.append(avatar, name);
            if (u.id === socket.id) {
                const you = document.createElement('span');
                you.className = 'you-tag';
                you.textContent = 'you';
                li.append(you);
            }
            return li;
        }));
        onlineCount.textContent = users.length;
        roomSub.textContent = `${users.length} ${users.length === 1 ? 'person' : 'people'} online`;
    }

    /* ---------- typing indicator ---------- */

    function renderTyping() {
        const names = [...typers.values()].map((t) => t.name);
        if (!names.length) {
            typingEl.replaceChildren();
            return;
        }
        let text;
        if (names.length === 1) text = `${names[0]} is typing`;
        else if (names.length === 2) text = `${names[0]} and ${names[1]} are typing`;
        else text = 'Several people are typing';
        const dots = document.createElement('span');
        dots.className = 'dots';
        dots.setAttribute('aria-hidden', 'true');
        dots.innerHTML = '<i></i><i></i><i></i>';
        const label = document.createElement('span');
        label.textContent = text;
        typingEl.replaceChildren(dots, label);
    }

    function setTyping(value) {
        if (amTyping === value) return;
        amTyping = value;
        socket.emit('typing', value);
    }

    /* ---------- join / leave ---------- */

    joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        if (!name) {
            nameError.textContent = 'Please enter your name to join.';
            nameInput.setAttribute('aria-invalid', 'true');
            nameInput.focus();
            return;
        }
        nameError.textContent = '';
        nameInput.removeAttribute('aria-invalid');

        myName = name;
        meName.textContent = name;
        meAvatar.textContent = initials(name);
        meAvatar.style.background = colorFor(name);

        if (socket.connected) socket.emit('new-user-joined', name);
        else socket.connect();

        joinScreen.hidden = true;
        app.hidden = false;
        addSystemMessage(`You joined as ${name}`);
        msgInput.focus();
    });

    leaveBtn.addEventListener('click', () => {
        myName = null;
        setTyping(false);
        socket.disconnect();
        typers.clear();
        renderTyping();
        clearMessages();
        closeSidebar();
        app.hidden = true;
        joinScreen.hidden = false;
        nameInput.focus();
        socket.connect();
    });

    /* ---------- sending ---------- */

    // The keyboard hint doesn't fit on phones (and they have no Shift+Enter anyway).
    const narrowScreen = window.matchMedia('(max-width: 560px)');
    const setPlaceholder = () => {
        msgInput.placeholder = narrowScreen.matches ? 'Type a message…' : 'Type a message…  (Enter to send, Shift+Enter for new line)';
    };
    setPlaceholder();
    narrowScreen.addEventListener('change', setPlaceholder);

    function autosize() {
        msgInput.style.height = 'auto';
        msgInput.style.height = Math.min(msgInput.scrollHeight, 140) + 'px';
    }

    msgInput.addEventListener('input', () => {
        autosize();
        sendBtn.disabled = !msgInput.value.trim();
        if (msgInput.value.trim()) {
            setTyping(true);
            clearTimeout(typingTimer);
            typingTimer = setTimeout(() => setTyping(false), 1500);
        } else {
            setTyping(false);
        }
    });

    msgInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            form.requestSubmit();
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const message = msgInput.value.trim();
        if (!message || !socket.connected) return;
        socket.emit('send', message);
        addMessage({ text: message, user: myName, mine: true, time: Date.now() });
        msgInput.value = '';
        sendBtn.disabled = true;
        autosize();
        clearTimeout(typingTimer);
        setTyping(false);
        msgInput.focus();
    });

    jumpBtn.addEventListener('click', scrollToBottom);
    messagesEl.addEventListener('scroll', () => {
        if (isNearBottom()) jumpBtn.hidden = true;
    });

    /* ---------- mobile sidebar ---------- */

    function closeSidebar() {
        sidebar.classList.remove('open');
        backdrop.classList.remove('show');
        menuBtn.setAttribute('aria-expanded', 'false');
    }
    menuBtn.addEventListener('click', () => {
        const open = !sidebar.classList.contains('open');
        sidebar.classList.toggle('open', open);
        backdrop.classList.toggle('show', open);
        menuBtn.setAttribute('aria-expanded', String(open));
    });
    backdrop.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });

    /* ---------- unread count in tab title ---------- */

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            unread = 0;
            document.title = APP_TITLE;
        }
    });

    /* ---------- socket events ---------- */

    socket.on('connect', () => {
        setServerStatus('online', 'Connected to server');
        setConnection('online', 'Connected');
        if (myName) socket.emit('new-user-joined', myName); // (re)join after connecting
    });

    socket.on('connect_error', () => {
        setServerStatus('offline', 'Can\'t reach the chat server. Is "npm start" running in the Chat-Application folder?');
        setConnection('offline', 'Reconnecting…');
    });

    socket.on('disconnect', (reason) => {
        if (reason === 'io client disconnect') return; // we left on purpose
        setServerStatus('offline', 'Lost connection. Reconnecting…');
        setConnection('offline', 'Reconnecting…');
        typers.clear();
        renderTyping();
    });

    socket.on('users', (users) => { if (myName) renderUsers(users); });

    socket.on('user-joined', (name) => { if (myName) addSystemMessage(`${name} joined the chat`); });

    socket.on('user-left', (name) => { if (myName) addSystemMessage(`${name} left the chat`); });

    socket.on('receive', (data) => {
        if (!myName) return;
        const t = typers.get(data.id);
        if (t) { clearTimeout(t.timer); typers.delete(data.id); renderTyping(); }
        addMessage({ text: data.message, user: data.user, mine: false, time: data.time, senderId: data.id });
        notifySound.currentTime = 0;
        notifySound.play().catch(() => {}); // browsers block sound until you click the page once
        if (document.hidden) {
            unread += 1;
            document.title = `(${unread}) ${APP_TITLE}`;
        }
    });

    socket.on('typing', ({ id, user, isTyping }) => {
        const existing = typers.get(id);
        if (existing) clearTimeout(existing.timer);
        if (isTyping) {
            // Safety net: hide the indicator if we never get the "stopped typing" event.
            typers.set(id, { name: user, timer: setTimeout(() => { typers.delete(id); renderTyping(); }, 4000) });
        } else {
            typers.delete(id);
        }
        renderTyping();
    });
})();
