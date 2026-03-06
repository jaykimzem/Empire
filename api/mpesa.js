import { getDB, json, cors, normalizePhone, getMpesaToken } from './_utils.js';

export default async function handler(req, res) {
    if (cors(req, res)) return;

    // ── GET: poll payment status ───────────────────────────────────────────────
    if (req.method === 'GET' && req.query.action === 'status') {
        const { registration_id } = req.query;
        try {
            const sql = getDB();
            const rows = await sql`SELECT payment_status, mpesa_receipt FROM registrations WHERE id = ${parseInt(registration_id)} LIMIT 1`;
            if (!rows.length) return json(res, { status: 'not_found' });
            return json(res, { status: rows[0].payment_status, receipt: rows[0].mpesa_receipt });
        } catch (err) {
            return json(res, { status: 'error', message: err.message }, 500);
        }
    }

    // ── POST: initiate STK Push ────────────────────────────────────────────────
    if (req.method !== 'POST') return json(res, { success: false, message: 'Method not allowed' }, 405);

    const d = req.body;
    if (!d?.phone || !d?.amount || !d?.registration_id) {
        return json(res, { success: false, message: 'Missing required fields' });
    }

    const phone = normalizePhone(d.phone);
    if (!phone) return json(res, { success: false, message: 'Invalid phone number' });

    const amount = Math.ceil(parseFloat(d.amount));
    const regId = parseInt(d.registration_id);
    const accountRef = d.account_ref || `HEB${regId}`;
    const base = process.env.MPESA_ENV === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';

    const token = await getMpesaToken();
    if (!token) return json(res, { success: false, message: 'Failed to get M-Pesa token. Check API credentials.' });

    const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
    const password = Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`).toString('base64');

    const payload = {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: accountRef,
        TransactionDesc: 'Her Empire Brunch Ticket',
    };

    const stkRes = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const result = await stkRes.json();

    if (!result.CheckoutRequestID) {
        const errMsg = result.errorMessage || result.CustomerMessage || 'STK push failed';
        return json(res, { success: false, message: errMsg });
    }

    // Store checkout IDs in DB for callback matching
    try {
        const sql = getDB();
        await sql`UPDATE registrations SET checkout_request_id=${result.CheckoutRequestID}, merchant_request_id=${result.MerchantRequestID} WHERE id=${regId}`;
    } catch (e) { console.error('DB update error:', e.message); }

    return json(res, {
        success: true,
        checkout_request_id: result.CheckoutRequestID,
        merchant_request_id: result.MerchantRequestID,
        message: 'STK push sent. Check your phone.',
    });
}
