import jwt from 'jsonwebtoken';
import { getDB, json, cors } from '../_utils.js';

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_at_least_32_chars_long_!!';

function verifyAdmin(req) {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.admin_token ?? '';
    if (!token) return false;
    try { jwt.verify(token, JWT_SECRET); return true; }
    catch { return false; }
}

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (!verifyAdmin(req)) return json(res, { success: false, message: 'Unauthorized' }, 401);

    try {
        const sql = getDB();

        const [[total], [confirmed], [revenue], [activeEvents],
            registrations, events] = await Promise.all([
                sql`SELECT COUNT(*) AS count FROM registrations`,
                sql`SELECT COUNT(*) AS count FROM registrations WHERE payment_status='confirmed'`,
                sql`SELECT COALESCE(SUM(amount),0) AS total FROM registrations WHERE payment_status='confirmed'`,
                sql`SELECT COUNT(*) AS count FROM events WHERE status='active'`,
                sql`SELECT r.id, r.full_name, r.phone, r.email, r.city, r.ticket_type,
                 r.amount, r.payment_status, r.mpesa_receipt, r.created_at, e.name AS event_name
          FROM registrations r LEFT JOIN events e ON r.event_id = e.id
          ORDER BY r.created_at DESC LIMIT 100`,
                sql`SELECT e.*, COUNT(r.id) AS registration_count
          FROM events e LEFT JOIN registrations r ON r.event_id = e.id
          GROUP BY e.id ORDER BY e.event_date ASC`,
            ]);

        return json(res, {
            success: true,
            stats: {
                total_registrations: total.count,
                confirmed_payments: confirmed.count,
                total_revenue: revenue.total,
                active_events: activeEvents.count,
            },
            registrations,
            events,
        });
    } catch (e) {
        console.error('Admin data error:', e.message);
        return json(res, { success: false, message: 'Database error' }, 500);
    }
}
