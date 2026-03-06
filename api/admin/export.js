import jwt from 'jsonwebtoken';
import { getDB, cors } from '../_utils.js';

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_at_least_32_chars_long_!!';
function verifyAdmin(req) {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.admin_token ?? '';
    try { jwt.verify(token, JWT_SECRET); return true; } catch { return false; }
}

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (!verifyAdmin(req)) { res.status(401).send('Unauthorized'); return; }

    try {
        const sql = getDB();
        const rows = await sql`
      SELECT r.id, r.full_name, r.phone, r.email, r.city, r.business_status,
             r.ticket_type, r.amount, r.payment_status, r.mpesa_receipt,
             r.created_at, e.name AS event_name
      FROM registrations r LEFT JOIN events e ON r.event_id = e.id
      ORDER BY r.created_at DESC
    `;

        const filename = `her-empire-brunch-${new Date().toISOString().slice(0, 10)}.csv`;
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        const headers = ['#', 'Name', 'Phone', 'Email', 'City', 'Business Status', 'Event', 'Ticket', 'Amount (KES)', 'Payment', 'M-Pesa Receipt', 'Registered At'];
        const csvRows = [headers.join(',')];
        rows.forEach(r => {
            csvRows.push([
                r.id, `"${r.full_name}"`, r.phone, r.email, r.city || '', r.business_status || '',
                `"${r.event_name || ''}"`, r.ticket_type || '', r.amount, r.payment_status,
                r.mpesa_receipt || '', (r.created_at || '').toString().slice(0, 19)
            ].join(','));
        });

        res.send(csvRows.join('\n'));
    } catch (e) {
        res.status(500).send('Database error: ' + e.message);
    }
}
