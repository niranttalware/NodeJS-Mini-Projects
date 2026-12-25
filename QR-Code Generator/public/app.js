(() => {
    const MAX_LENGTH = Number(document.body.dataset.maxLength) || 1000;
    const $ = (id) => document.getElementById(id);

    const tabs = [...document.querySelectorAll('.tab')];
    const field = (name) => document.querySelector(`[data-field="${name}"]`);
    const contentError = $('content-error');
    const dark = $('dark');
    const darkHex = $('dark-hex');
    const light = $('light');
    const lightHex = $('light-hex');
    const ecc = $('ecc');
    const size = $('size');
    const margin = $('margin');
    const marginValue = $('margin-value');
    const contrastWarning = $('contrast-warning');
    const qrBox = $('qr-box');
    const qrEmpty = $('qr-empty');
    const spinner = $('spinner');
    const metaContent = $('meta-content');
    const metaInfo = $('meta-info');
    const downloadPng = $('download-png');
    const downloadSvg = $('download-svg');
    const copyPng = $('copy-png');
    const toast = $('toast');

    let type = 'url';
    let currentText = '';
    let controller = null;
    let toastTimer = null;

    /* ---------- building the text that goes inside the QR code ---------- */

    // Wi-Fi QR format needs \ ; , : " escaped with a backslash.
    const wifiEscape = (s) => s.replace(/([\\;,:"])/g, '\\$1');

    function buildContent() {
        switch (type) {
            case 'url': {
                const url = field('url').value.trim();
                if (!url) return { text: '', error: '' };
                if (/\s/.test(url)) return { text: '', error: 'A web address can\'t contain spaces.' };
                const full = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
                return { text: full, label: full };
            }
            case 'text': {
                const text = field('text').value;
                return { text: text.trim() ? text : '', label: text.trim() };
            }
            case 'wifi': {
                const ssid = field('ssid').value;
                const security = field('security').value;
                const password = field('password').value;
                if (!ssid.trim()) return { text: '', error: '' };
                if (security !== 'nopass' && !password) return { text: '', error: 'Enter the Wi-Fi password, or choose "None" for an open network.' };
                const parts = [`WIFI:T:${security}`, `S:${wifiEscape(ssid)}`];
                if (security !== 'nopass') parts.push(`P:${wifiEscape(password)}`);
                if (field('hidden').checked) parts.push('H:true');
                return { text: parts.join(';') + ';;', label: `Wi-Fi “${ssid}” (${security === 'nopass' ? 'open' : security})` };
            }
            case 'email': {
                const to = field('to').value.trim();
                if (!to) return { text: '', error: '' };
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { text: '', error: 'That email address doesn\'t look right.' };
                const params = new URLSearchParams();
                if (field('subject').value.trim()) params.set('subject', field('subject').value.trim());
                if (field('body').value.trim()) params.set('body', field('body').value.trim());
                const query = params.toString().replace(/\+/g, '%20');
                return { text: `mailto:${to}${query ? '?' + query : ''}`, label: `Email to ${to}` };
            }
            case 'phone': {
                const raw = field('phone').value.trim();
                if (!raw) return { text: '', error: '' };
                const phone = raw.replace(/[\s().-]/g, '');
                if (!/^\+?\d{4,15}$/.test(phone)) return { text: '', error: 'Enter a phone number using digits, e.g. +91 98765 43210.' };
                return { text: `tel:${phone}`, label: `Call ${raw}` };
            }
        }
        return { text: '' };
    }

    /* ---------- colours ---------- */

    function luminance(hex) {
        const [r, g, b] = [1, 3, 5].map((i) => {
            const c = parseInt(hex.slice(i, i + 2), 16) / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function checkContrast() {
        const fg = luminance(dark.value);
        const bg = luminance(light.value);
        const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
        let message = '';
        if (ratio < 3) message = 'Low contrast: phones may not be able to scan this. Use a darker foreground or lighter background.';
        else if (fg > bg) message = 'Light-on-dark codes don\'t scan in some older apps. Dark on light is the safest choice.';
        contrastWarning.textContent = message;
        contrastWarning.hidden = !message;
    }

    function syncColor(picker, text, fromText) {
        if (fromText) {
            let v = text.value.trim();
            if (!v.startsWith('#')) v = '#' + v;
            if (!/^#[0-9a-f]{6}$/i.test(v)) return false;
            picker.value = v.toLowerCase();
        } else {
            text.value = picker.value;
        }
        return true;
    }

    /* ---------- talking to the server ---------- */

    function requestBody(format, text = currentText) {
        return JSON.stringify({
            text,
            format,
            size: Number(format === 'svg' ? 512 : size.value),
            margin: Number(margin.value),
            ecc: ecc.value,
            dark: dark.value,
            light: light.value,
        });
    }

    async function fetchQr(format, signal) {
        const res = await fetch('/api/qr', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody(format),
            signal,
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || 'Could not generate the QR code.');
        }
        return res;
    }

    function setActionsEnabled(enabled) {
        downloadPng.disabled = downloadSvg.disabled = copyPng.disabled = !enabled;
    }

    function showEmpty(message) {
        qrBox.replaceChildren();
        qrBox.hidden = true;
        qrEmpty.hidden = false;
        qrEmpty.querySelector('p').textContent = message;
        metaContent.textContent = '—';
        metaInfo.textContent = '—';
        setActionsEnabled(false);
    }

    async function update() {
        const { text, label, error } = buildContent();
        contentError.textContent = error || '';
        currentText = text;

        if (controller) controller.abort();
        if (!text) {
            showEmpty(error ? 'Fix the highlighted problem to see your QR code.' : 'Fill in the content to see your QR code.');
            return;
        }
        if (text.length > MAX_LENGTH) {
            contentError.textContent = `That's ${text.length} characters. Please keep it under ${MAX_LENGTH}.`;
            showEmpty('Too much content for one QR code.');
            return;
        }

        controller = new AbortController();
        spinner.hidden = false;
        try {
            const res = await fetchQr('svg', controller.signal);
            const svg = await res.text();
            qrBox.innerHTML = svg; // SVG generated by our own server
            qrBox.setAttribute('aria-label', `QR code for ${label}`);
            qrBox.hidden = false;
            qrEmpty.hidden = true;
            metaContent.textContent = label;
            metaContent.title = text;
            const version = Number(res.headers.get('X-QR-Version'));
            const modules = 17 + 4 * version;
            metaInfo.textContent = `${text.length} characters · version ${version} (${modules}×${modules}) · ${ecc.options[ecc.selectedIndex].text.split(' –')[0]} error correction`;
            setActionsEnabled(true);
        } catch (err) {
            if (err.name === 'AbortError') return;
            contentError.textContent = err.message === 'Failed to fetch' ? 'The QR server is not running. Start it with "npm start".' : err.message;
            showEmpty('Could not create the QR code.');
        } finally {
            spinner.hidden = true;
        }
    }

    let timer = null;
    const scheduleUpdate = () => { clearTimeout(timer); timer = setTimeout(update, 180); };

    /* ---------- tabs ---------- */

    function selectTab(tab, focus) {
        tabs.forEach((t) => {
            const selected = t === tab;
            t.setAttribute('aria-selected', String(selected));
            t.tabIndex = selected ? 0 : -1;
            $(t.getAttribute('aria-controls')).hidden = !selected;
        });
        type = tab.dataset.type;
        if (focus) tab.focus();
        update();
    }

    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => selectTab(tab));
        tab.addEventListener('keydown', (e) => {
            const next = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (next) {
                e.preventDefault();
                selectTab(tabs[(i + next + tabs.length) % tabs.length], true);
            }
        });
    });

    /* ---------- inputs ---------- */

    document.querySelectorAll('[data-field]').forEach((el) => el.addEventListener('input', scheduleUpdate));

    field('security').addEventListener('change', () => {
        $('wifi-password-field').hidden = field('security').value === 'nopass';
    });

    [[dark, darkHex], [light, lightHex]].forEach(([picker, text]) => {
        picker.addEventListener('input', () => { syncColor(picker, text, false); checkContrast(); scheduleUpdate(); });
        text.addEventListener('input', () => {
            const ok = syncColor(picker, text, true);
            text.setAttribute('aria-invalid', String(!ok));
            if (ok) { checkContrast(); scheduleUpdate(); }
        });
        text.addEventListener('blur', () => { text.value = picker.value; text.removeAttribute('aria-invalid'); });
    });

    document.querySelectorAll('.swatch').forEach((sw) => sw.addEventListener('click', () => {
        dark.value = darkHex.value = sw.dataset.dark;
        light.value = lightHex.value = sw.dataset.light;
        checkContrast();
        update();
    }));

    margin.addEventListener('input', () => { marginValue.textContent = margin.value; scheduleUpdate(); });
    ecc.addEventListener('change', update);

    /* ---------- download & copy ---------- */

    function showToast(message) {
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
    }

    function saveBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function download(format) {
        try {
            const blob = await (await fetchQr(format)).blob();
            saveBlob(blob, `qr-${type}.${format}`);
            showToast(`Downloaded qr-${type}.${format}`);
        } catch (err) {
            showToast(err.message);
        }
    }

    downloadPng.addEventListener('click', () => download('png'));
    downloadSvg.addEventListener('click', () => download('svg'));

    copyPng.addEventListener('click', async () => {
        try {
            if (!window.ClipboardItem) throw new Error('unsupported');
            // Pass a promise so the browser keeps the click's permission while the image downloads.
            const blob = fetchQr('png').then((res) => res.blob());
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            showToast('QR code copied – paste it anywhere');
        } catch {
            showToast('Your browser can\'t copy images. Use Download PNG instead.');
        }
    });

    /* ---------- start ---------- */

    checkContrast();
    update();
})();
