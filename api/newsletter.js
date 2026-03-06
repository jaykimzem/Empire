import { getDB, json, cors } from './_utils.js';

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (req.method !== 'POST') return json(res, { success: false, message: 'Method not allowed' }, 405);
    const email = req.body?.email?.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '');
    if (!valid) return json(res, { success: false, message: 'Invalid email address' });
    try {
        const sql = getDB();
        await sql`INSERT INTO newsletter (email) VALUES (${email}) ON CONFLICT (email) DO NOTHING`;
        return json(res, { success: true, message: 'Subscribed successfully!' });
    } catch (e) {
        console.error('Newsletter error:', e.message);
        return json(res, { success: false, message: 'Database error' }, 500);
    }
}
