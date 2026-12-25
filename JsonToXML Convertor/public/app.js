(() => {
    const form = document.getElementById('convert-form');
    const input = document.getElementById('post-id');
    const errorEl = document.getElementById('error');
    const previewBtn = document.getElementById('preview-btn');
    const downloadBtn = document.getElementById('download-btn');
    const output = document.getElementById('output');
    const outputTitle = document.getElementById('output-title');
    const xmlEl = document.getElementById('xml');
    const copyBtn = document.getElementById('copy-btn');

    function readId() {
        const value = input.value.trim();
        if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 100) {
            errorEl.textContent = 'Enter a whole number from 1 to 100.';
            output.hidden = true;
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            return null;
        }
        errorEl.textContent = '';
        input.removeAttribute('aria-invalid');
        return value;
    }

    // Puts each XML element on its own line so the preview is easy to read.
    function prettify(xml) {
        return xml.replace(/\?>\s*</, '?>\n<').replace(/<post>/, '<post>\n').replace(/<\/(userId|id|title)>/g, '</$1>\n')
            .split('\n').map((line) => (/^<(userId|id|title)>/.test(line) ? '  ' + line : line)).join('\n');
    }

    async function request(id, view) {
        const res = await fetch(`/${id}${view ? '?view=1' : ''}`);
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.message || 'Something went wrong. Please try again.');
        }
        return res;
    }

    function setBusy(busy) {
        previewBtn.disabled = busy;
        downloadBtn.disabled = busy;
        form.setAttribute('aria-busy', String(busy));
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = readId();
        if (!id) return;
        setBusy(true);
        try {
            const xml = await (await request(id, true)).text();
            xmlEl.textContent = prettify(xml);
            outputTitle.textContent = `${id}.xml`;
            output.hidden = false;
        } catch (err) {
            errorEl.textContent = err.message;
            output.hidden = true;
        } finally {
            setBusy(false);
        }
    });

    downloadBtn.addEventListener('click', async () => {
        const id = readId();
        if (!id) return;
        setBusy(true);
        try {
            const blob = await (await request(id, false)).blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${id}.xml`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            errorEl.textContent = err.message;
        } finally {
            setBusy(false);
        }
    });

    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(xmlEl.textContent);
            copyBtn.textContent = 'Copied';
        } catch {
            copyBtn.textContent = 'Copy failed';
        }
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
    });
})();
