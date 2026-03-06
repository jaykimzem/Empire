import jwt from 'jsonwebtoken';
import { getDB, json, cors } from '../_utils.js';

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_at_least_32_chars_long_!!';
function verifyAdmin(req) {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.admin_token ?? '';
    try { jwt.verify(token, JWT_SECRET); return true; } catch { return false; }
}

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (!verifyAdmin(req)) return json(res, { success: false, message: 'Unauthorized' }, 401);

    const sql = getDB();
    const { method } = req;

    try {
        if (method === 'GET') {
            const events = await sql`SELECT * FROM events ORDER BY event_date ASC`;
            return json(res, { success: true, events });
        }

        if (method === 'POST') {
            const d = req.body;
            if (d.id) {
                await sql`UPDATE events SET name=${d.name}, description=${d.description || ''}, event_date=${d.event_date},
                  event_time=${d.event_time || '10:00'}, venue=${d.venue}, city=${d.city || 'Nairobi'},
                  price_standard=${d.price_standard || 2500}, price_vip=${d.price_vip || 5000},
                  price_group=${d.price_group || 6500}, status=${d.status || 'active'},
                  updated_at=NOW() WHERE id=${parseInt(d.id)}`;
                return json(res, { success: true, message: 'Event updated.' });
            } else {
                const rows = await sql`INSERT INTO events (name,description,event_date,event_time,venue,city,price_standard,price_vip,price_group)
          VALUES (${d.name}, ${d.description || ''}, ${d.event_date}, ${d.event_time || '10:00'}, ${d.venue},
                  ${d.city || 'Nairobi'}, ${d.price_standard || 2500}, ${d.price_vip || 5000}, ${d.price_group || 6500}) RETURNING id`;
                return json(res, { success: true, message: 'Event created.', id: rows[0].id });
            }
        }

        if (method === 'DELETE') {
            const id = parseInt(req.query.id);
            if (!id) return json(res, { success: false, message: 'ID required' });
            await sql`DELETE FROM events WHERE id=${id}`;
            return json(res, { success: true, message: 'Event deleted.' });
        }

        return json(res, { success: false, message: 'Method not allowed' }, 405);
    } catch (e) {
        return json(res, { success: false, message: e.message }, 500);
    }
}
