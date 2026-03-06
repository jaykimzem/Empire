import { getDB, json } from './_utils.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') { res.status(200).end(); return; }

    const body = req.body;
    const cb = body?.Body?.stkCallback;
    if (!cb) { res.status(200).end(); return; }

    const resultCode = parseInt(cb.ResultCode ?? -1);
    const checkoutRequestId = cb.CheckoutRequestID ?? '';

    try {
        const sql = getDB();
        if (resultCode === 0) {
            const items = {};
            (cb.CallbackMetadata?.Item ?? []).forEach(i => { items[i.Name] = i.Value; });
            const receipt = items['MpesaReceiptNumber'] ?? null;
            const amount = items['Amount'] ?? null;
            const phone = items['PhoneNumber'] ?? null;
            const txDate = items['TransactionDate'] ?? null;

            await sql`UPDATE registrations SET payment_status='confirmed', mpesa_receipt=${receipt} WHERE checkout_request_id=${checkoutRequestId}`;
            const regs = await sql`SELECT id FROM registrations WHERE checkout_request_id=${checkoutRequestId} LIMIT 1`;
            if (regs.length) {
                await sql`INSERT INTO payments (registration_id, checkout_request_id, merchant_request_id, result_code, result_desc, mpesa_receipt, phone, amount, transaction_date, raw_callback)
                  VALUES (${regs[0].id}, ${checkoutRequestId}, ${cb.MerchantRequestID ?? ''}, 0, 'Success', ${receipt}, ${phone}, ${amount}, ${txDate}, ${JSON.stringify(body)})`;
            }
        } else {
            await sql`UPDATE registrations SET payment_status='failed' WHERE checkout_request_id=${checkoutRequestId}`;
            const regs = await sql`SELECT id FROM registrations WHERE checkout_request_id=${checkoutRequestId} LIMIT 1`;
            if (regs.length) {
                await sql`INSERT INTO payments (registration_id, checkout_request_id, result_code, result_desc, raw_callback)
                  VALUES (${regs[0].id}, ${checkoutRequestId}, ${resultCode}, ${cb.ResultDesc ?? 'Failed'}, ${JSON.stringify(body)})`;
            }
        }
    } catch (e) { console.error('Callback error:', e.message); }

    res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
