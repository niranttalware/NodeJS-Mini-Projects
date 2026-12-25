const express = require('express');
const path = require('path');
const qr = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_LENGTH = 1000; // keeps codes small enough for phones to scan reliably

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => res.render('index', { maxLength: MAX_LENGTH }));

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * POST /api/qr
 * Body: { text, format: "svg" | "png", size: 128-2048, margin: 0-10,
 *         ecc: "L" | "M" | "Q" | "H", dark: "#rrggbb", light: "#rrggbb" }
 * Returns the image (SVG markup or PNG bytes). The X-QR-Version header gives the QR version (1-40).
 */
app.post('/api/qr', async (req, res) => {
    const { text, format = 'svg', size = 512, margin = 2, ecc = 'M', dark = '#000000', light = '#ffffff' } = req.body || {};

    if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Enter some content for the QR code.' });
    }
    if (text.length > MAX_LENGTH) {
        return res.status(400).json({ error: `Keep the content under ${MAX_LENGTH} characters (it's ${text.length}).` });
    }
    if (!['svg', 'png'].includes(format)) return res.status(400).json({ error: 'format must be "svg" or "png".' });
    if (!['L', 'M', 'Q', 'H'].includes(ecc)) return res.status(400).json({ error: 'ecc must be L, M, Q or H.' });
    if (!HEX.test(dark) || !HEX.test(light)) return res.status(400).json({ error: 'Colours must look like #1a2b3c.' });
    const width = Number(size);
    const quiet = Number(margin);
    if (!Number.isInteger(width) || width < 128 || width > 2048) return res.status(400).json({ error: 'size must be 128 to 2048.' });
    if (!Number.isInteger(quiet) || quiet < 0 || quiet > 10) return res.status(400).json({ error: 'margin must be 0 to 10.' });

    const options = { errorCorrectionLevel: ecc, margin: quiet, width, color: { dark, light } };

    try {
        res.set('X-QR-Version', String(qr.create(text, { errorCorrectionLevel: ecc }).version));
        if (format === 'png') {
            res.type('png').send(await qr.toBuffer(text, { ...options, type: 'png' }));
        } else {
            res.type('image/svg+xml').send(await qr.toString(text, { ...options, type: 'svg' }));
        }
    } catch (err) {
        if (/too big/i.test(err.message)) {
            return res.status(413).json({ error: 'Too much content for one QR code. Shorten it or choose a lower error correction level.' });
        }
        console.error('QR generation failed:', err.message);
        res.status(500).json({ error: 'Could not generate the QR code. Please try again.' });
    }
});

app.listen(PORT, () => {
    console.log(`QR Code Generator running on http://localhost:${PORT}`);
});
