import { getDB, json, cors } from './_utils.js';

export default async function handler(req, res) {
    if (cors(req, res)) return;
    if (req.method !== 'POST') return json(res, { success: false, message: 'Method not allowed' }, 405);
    const { name, email, phone, subject, message } = req.body ?? {};
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '');
    if (!name?.trim() || !validEmail || !message?.trim()) {
        return json(res, { success: false, message: 'Name, email, and message are required.' });
    }
    try {
        const sql = getDB();
        await sql`INSERT INTO contact_messages (name, email, phone, subject, message)
              VALUES (${name.trim()}, ${email.trim()}, ${phone || ''}, ${subject || ''}, ${message.trim()})`;
        return json(res, { success: true, message: "Message received! We'll reply within 24 hours." });
    } catch (e) {
        console.error('Contact error:', e.message);
        return json(res, { success: false, message: 'Database error. Please try again.' }, 500);
    }
}
