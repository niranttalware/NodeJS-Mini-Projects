(() => {
    const { convert, parseJson } = window.JsonToXml;
    const STORAGE_KEY = 'json-to-xml:input';

    const $ = (id) => document.getElementById(id);
    const input = $('json-input');
    const output = $('xml-output');
    const jsonStatus = $('json-status');
    const jsonStatusText = $('json-status-text');
    const xmlStatusText = $('xml-status-text');
    const rootNameInput = $('root-name');
    const indentSelect = $('indent');
    const declarationBox = $('declaration');
    const copyBtn = $('copy-btn');
    const downloadBtn = $('download-btn');
    const fileInput = $('file-input');
    const dropZone = $('drop-zone');
    const urlToggle = $('url-toggle');
    const urlForm = $('url-form');
    const urlInput = $('url-input');
    const urlLoad = $('url-load');
    const toast = $('toast');

    const EXAMPLES = {
        user: {
            id: 101,
            name: 'Asha Patil',
            email: 'asha@example.com',
            isActive: true,
            address: { city: 'Pune', state: 'Maharashtra', zip: '411001' },
            skills: ['Node.js', 'Angular', 'SQL'],
            manager: null,
        },
        products: {
            store: 'Tech Corner',
            currency: 'INR',
            products: [
                { sku: 'KB-01', name: 'Mechanical Keyboard', price: 3499, inStock: true, tags: ['wired', 'rgb'] },
                { sku: 'MS-07', name: 'Wireless Mouse', price: 899, inStock: false, tags: ['bluetooth'] },
                { sku: 'HD-22', name: 'USB-C Hub & Charger', price: 1999, inStock: true, tags: [] },
            ],
        },
    };
    const API_EXAMPLE_URL = 'https://jsonplaceholder.typicode.com/posts?_limit=3';

    let currentXml = '';
    let fileBaseName = '';
    let toastTimer = null;

    /* ---------- helpers ---------- */

    function showToast(message) {
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
    }

    const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Colour the XML: declaration, tag names and brackets.
    function highlight(xml) {
        return escapeHtml(xml)
            .replace(/&lt;\?xml.*?\?&gt;/, (m) => `<span class="x-decl">${m}</span>`)
            .replace(/&lt;(\/?)([A-Za-z_][\w.-]*)(\/?)&gt;/g,
                '<span class="x-punct">&lt;$1</span><span class="x-tag">$2</span><span class="x-punct">$3&gt;</span>');
    }

    function formatBytes(n) {
        return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`;
    }

    function setJsonStatus(state, text) {
        jsonStatus.dataset.state = state;
        jsonStatusText.textContent = text;
    }

    function describe(data) {
        if (Array.isArray(data)) return `array with ${data.length} item${data.length === 1 ? '' : 's'}`;
        if (data && typeof data === 'object') {
            const n = Object.keys(data).length;
            return `object with ${n} key${n === 1 ? '' : 's'}`;
        }
        return data === null ? 'null' : typeof data;
    }

    /* ---------- conversion ---------- */

    function render() {
        const text = input.value;
        localStorage.setItem(STORAGE_KEY, text);

        if (!text.trim()) {
            currentXml = '';
            setJsonStatus('empty', 'Waiting for JSON');
            output.innerHTML = '<span class="placeholder">Your XML will appear here.</span>';
            xmlStatusText.textContent = '—';
            copyBtn.disabled = downloadBtn.disabled = true;
            return;
        }

        try {
            const data = parseJson(text);
            currentXml = convert(data, {
                rootName: rootNameInput.value,
                indent: indentSelect.value,
                declaration: declarationBox.checked,
            });
            setJsonStatus('ok', `Valid JSON · ${describe(data)}`);
            output.innerHTML = highlight(currentXml);
            const lines = currentXml.trimEnd().split('\n').length;
            xmlStatusText.textContent = `${lines} line${lines === 1 ? '' : 's'} · ${formatBytes(new Blob([currentXml]).size)}`;
            copyBtn.disabled = downloadBtn.disabled = false;
            output.classList.remove('stale');
        } catch (err) {
            // Keep the last good XML visible but dimmed, so the output doesn't flicker while typing.
            setJsonStatus('error', `Invalid JSON: ${err.message}`);
            output.classList.toggle('stale', Boolean(currentXml));
            if (!currentXml) output.innerHTML = '<span class="placeholder">Fix the JSON on the left to see the XML.</span>';
            copyBtn.disabled = downloadBtn.disabled = true;
        }
    }

    let renderTimer = null;
    const scheduleRender = () => { clearTimeout(renderTimer); renderTimer = setTimeout(render, 120); };

    function setInput(text, name = '') {
        input.value = text;
        fileBaseName = name;
        render();
        input.scrollTop = 0;
    }

    /* ---------- events: editor ---------- */

    input.addEventListener('input', scheduleRender);
    [rootNameInput, indentSelect, declarationBox].forEach((el) => el.addEventListener('input', render));

    // Tab inserts two spaces instead of leaving the editor.
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault();
            input.setRangeText('  ', input.selectionStart, input.selectionEnd, 'end');
            scheduleRender();
        }
    });

    $('format-btn').addEventListener('click', () => {
        try {
            input.value = JSON.stringify(parseJson(input.value), null, 2);
            render();
        } catch (err) {
            showToast('Fix the JSON errors first, then format.');
        }
    });

    $('clear-btn').addEventListener('click', () => {
        setInput('');
        input.focus();
    });

    /* ---------- events: examples ---------- */

    document.querySelectorAll('[data-example]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.example;
            if (key === 'api') {
                loadFromUrl(API_EXAMPLE_URL, 'posts');
                return;
            }
            setInput(JSON.stringify(EXAMPLES[key], null, 2), key);
            rootNameInput.value = key === 'user' ? 'user' : 'catalog';
            render();
        });
    });

    /* ---------- events: upload & drag-and-drop ---------- */

    function readFile(file) {
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showToast('That file is larger than 5 MB.');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            setInput(String(reader.result), file.name.replace(/\.[^.]+$/, ''));
            showToast(`Loaded ${file.name}`);
        };
        reader.onerror = () => showToast('Could not read that file.');
        reader.readAsText(file);
    }

    fileInput.addEventListener('change', () => {
        readFile(fileInput.files[0]);
        fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach((type) => dropZone.addEventListener(type, (e) => {
        e.preventDefault();
        dropZone.classList.add('dragging');
    }));
    ['dragleave', 'drop'].forEach((type) => dropZone.addEventListener(type, () => dropZone.classList.remove('dragging')));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        readFile(e.dataTransfer.files[0]);
    });

    /* ---------- events: load from URL ---------- */

    function toggleUrlForm(open) {
        urlForm.hidden = !open;
        urlToggle.setAttribute('aria-expanded', String(open));
        if (open) urlInput.focus();
    }

    urlToggle.addEventListener('click', () => toggleUrlForm(urlForm.hidden));
    $('url-cancel').addEventListener('click', () => toggleUrlForm(false));

    async function loadFromUrl(url, name) {
        setJsonStatus('loading', 'Loading JSON from the web…');
        urlLoad.disabled = true;
        try {
            const res = await fetch(`/api/fetch?url=${encodeURIComponent(url)}`);
            const body = await res.json();
            if (!res.ok) throw new Error(body.error || 'Could not load that URL.');
            setInput(body.json, name || 'data');
            if (name === 'posts') rootNameInput.value = 'posts';
            render();
            toggleUrlForm(false);
        } catch (err) {
            render();
            showToast(err.message === 'Failed to fetch' ? 'The converter server is not running.' : err.message);
        } finally {
            urlLoad.disabled = false;
        }
    }

    urlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const url = urlInput.value.trim();
        if (url) loadFromUrl(url, new URL(url, location.href).pathname.split('/').filter(Boolean).pop() || 'data');
    });

    /* ---------- events: copy & download ---------- */

    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(currentXml);
            showToast('XML copied to clipboard');
        } catch {
            showToast('Copy failed. Select the text and press Ctrl+C.');
        }
    });

    downloadBtn.addEventListener('click', () => {
        const name = (fileBaseName || rootNameInput.value || 'data').replace(/[^\w.-]+/g, '_');
        const url = URL.createObjectURL(new Blob([currentXml], { type: 'application/xml' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.xml`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000); // revoking immediately can cancel the download
        showToast(`Downloaded ${name}.xml`);
    });

    /* ---------- start ---------- */

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) {
        setInput(saved);
    } else {
        rootNameInput.value = 'user';
        setInput(JSON.stringify(EXAMPLES.user, null, 2), 'user');
    }
})();
