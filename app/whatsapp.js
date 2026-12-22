/**
 * Centralized WhatsApp notification helper using WAHA REST API.
 */

const WAHA_URL = (typeof window !== 'undefined' && window.location.hostname.endsWith('vercel.app'))
    ? '/wa-api'
    : 'https://cilebut-one.tail183564.ts.net:8443';
const WAHA_API_KEY = 'cilebut-ONE.server:2026';
const WAHA_SESSION = 'default';

/**
 * Normalize Indonesian phone number to 62xxx format.
 */
export function formatWAPhone(rawPhone) {
    let p = String(rawPhone || '').replace(/\D/g, '');
    if (p.startsWith('0')) p = '62' + p.slice(1);
    if (p && !p.startsWith('62')) p = '62' + p;
    return p;
}

function toChatId(rawPhone) {
    const p = formatWAPhone(rawPhone);
    return p.includes('@') ? p : `${p}@c.us`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

function reportWAFailure(type, phone, status, error) {
    if (typeof window === 'undefined' || !window.location.hostname.endsWith('vercel.app')) {
        return;
    }
    fetch('/api/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, phone, status, error })
    }).catch(() => {});
}

/**
 * Send a plain text WhatsApp message via WAHA.
 */
export async function sendWAText(phone, text, { timeoutMs = 25000 } = {}) {
    try {
        const res = await fetchWithTimeout(`${WAHA_URL}/api/sendText`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Api-Key': WAHA_API_KEY
            },
            body: JSON.stringify({
                session: WAHA_SESSION,
                chatId: toChatId(phone),
                text
            })
        }, timeoutMs);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            reportWAFailure('text', phone, res.status, data?.exception?.message || data?.message || 'HTTP error');
        }
        return { ok: res.ok, status: res.status, data };
    } catch (err) {
        reportWAFailure('text', phone, 'NETWORK_ERR', err?.message || String(err));
        throw err;
    }
}

/**
 * Send an image (base64 or data URL) via WAHA.
 */
export async function sendWAImage(phone, base64OrDataUrl, caption = '', { timeoutMs = 30000, filename = 'image.jpg' } = {}) {
    const raw = String(base64OrDataUrl || '');
    let mimetype = 'image/jpeg';
    let cleanBase64 = raw;

    const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
    if (match) {
        mimetype = match[1];
        cleanBase64 = match[2];
    } else if (raw.includes('base64,')) {
        cleanBase64 = raw.split('base64,')[1];
    } else if (raw.includes(',')) {
        cleanBase64 = raw.split(',')[1];
    }

    try {
        const res = await fetchWithTimeout(`${WAHA_URL}/api/sendImage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Api-Key': WAHA_API_KEY
            },
            body: JSON.stringify({
                session: WAHA_SESSION,
                chatId: toChatId(phone),
                file: {
                    mimetype,
                    filename,
                    data: cleanBase64
                },
                caption
            })
        }, timeoutMs);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            reportWAFailure('image', phone, res.status, data?.exception?.message || data?.message || 'HTTP error');
        }
        return { ok: res.ok, status: res.status, data };
    } catch (err) {
        reportWAFailure('image', phone, 'NETWORK_ERR', err?.message || String(err));
        throw err;
    }
}
