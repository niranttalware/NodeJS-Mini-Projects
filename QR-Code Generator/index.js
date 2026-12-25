const express = require('express');
const path = require('path');
const qr = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_LENGTH = 1000; // keeps the QR code small enough for phones to scan reliably

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const render = (res, status, { text = '', qrCode = null, error = null } = {}) =>
    res.status(status).render('index', { text, qrCode, error, maxLength: MAX_LENGTH });

app.get('/', (req, res) => render(res, 200));

// Refreshing the result page sends a GET here; send people back to the form.
app.get('/generate', (req, res) => res.redirect('/'));

app.post('/generate', async (req, res) => {
    const text = typeof req.body.url === 'string' ? req.body.url.trim() : '';

    if (!text) {
        return render(res, 400, { error: 'Please enter a URL or some text.' });
    }
    if (text.length > MAX_LENGTH) {
        return render(res, 400, {
            text,
            error: `That's ${text.length} characters. Please keep it under ${MAX_LENGTH} so the QR code stays scannable.`,
        });
    }

    try {
        const qrCode = await qr.toDataURL(text, { width: 320, margin: 2, errorCorrectionLevel: 'M' });
        render(res, 200, { text, qrCode });
    } catch (err) {
        console.error('QR generation failed:', err.message);
        render(res, 500, { text, error: 'Could not generate a QR code for that text. Try something shorter.' });
    }
});

app.listen(PORT, () => {
    console.log(`QR Code Generator running on http://localhost:${PORT}`);
});
