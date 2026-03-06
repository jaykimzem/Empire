import { getDB, json, cors, normalizePhone } from './_utils.js';

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (req.method !== 'POST') return json(res, { success: false, message: 'Method not allowed' }, 405);

    const d = req.body;
    if (!d?.full_name || !d?.phone || !d?.email || !d?.amount || !d?.event_id) {
        return json(res, { success: false, message: 'Missing required fields' });
    }

    const phone = normalizePhone(d.phone);
    if (!phone) return json(res, { success: false, message: 'Invalid Kenyan phone number. Use 07XXXXXXXX' });

    try {
        const sql = getDB();
        const rows = await sql`
      INSERT INTO registrations
            (event_id, full_name, phone, email, city, business_status, how_heard, ticket_type, amount, payment_status)
      VALUES (${parseInt(d.event_id)}, ${d.full_name.trim()}, ${phone}, ${d.email.trim()},
              ${d.city || ''}, ${d.business_status || ''}, ${d.how_heard || ''}, ${d.ticket_type || 'Standard Ticket'},
              ${parseFloat(d.amount)}, 'pending')
      RETURNING id
    `;
        const registrationId = rows[0].id;
        return json(res, { success: true, registration_id: registrationId, phone });
    } catch (err) {
        console.error('Register error:', err.message);
        return json(res, { success: false, message: 'Database error. Please try again.' }, 500);
    }
}
