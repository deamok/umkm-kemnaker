/**
 * Vercel Serverless Function: forwards WhatsApp delivery failure alerts to Telegram.
 * Requires TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel Environment Variables.
 */
module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
        return res.status(200).json({ ok: false, reason: 'not_configured' });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        const type = String(body.type || 'text').slice(0, 30);
        const phone = String(body.phone || '-').slice(0, 40);
        const status = body.status != null ? String(body.status) : '-';
        const error = String(body.error || 'Unknown error').slice(0, 400);

        const text =
            `⚠️ [e-Lapak Web] Gagal kirim WA (${type})\n` +
            `Tujuan: ${phone}\n` +
            `HTTP Status: ${status}\n` +
            `Detail: ${error}`;

        const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text })
        });
        const tgData = await tgRes.json().catch(() => ({}));
        return res.status(200).json({ ok: !!tgData.ok });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
};
