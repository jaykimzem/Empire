/**
 * Shared utilities for Vercel serverless functions
 */
import { neon } from '@neondatabase/serverless';

/** Get a Neon SQL connection */
export function getDB() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL environment variable is not set');
    return neon(url);
}

/** Send a JSON response */
export function json(res, data, status = 200) {
    res.status(status).json(data);
}

/** Handle CORS preflight */
export function cors(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return true;
    }
    return false;
}

/** Normalise Kenyan phone → 2547XXXXXXXX */
export function normalizePhone(phone) {
    const digits = String(phone).replace(/[^0-9]/g, '');
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if (digits.startsWith('0') && digits.length === 10) return '254' + digits.slice(1);
    if (digits.length === 9) return '254' + digits;
    return null;
}

/** Get M-Pesa OAuth token */
export async function getMpesaToken() {
    const base = process.env.MPESA_ENV === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';
    const creds = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString('base64');
    const res = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${creds}` }
    });
    const data = await res.json();
    return data.access_token ?? null;
}
