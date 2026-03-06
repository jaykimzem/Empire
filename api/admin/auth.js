import jwt from 'jsonwebtoken';
import { json, cors } from '../_utils.js';

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_at_least_32_chars_long_!!';
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin123';
const TOKEN_EXPIRY = '8h';

function verifyToken(req) {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.admin_token ?? '';
    if (!token) return null;
    try { return jwt.verify(token, JWT_SECRET); }
    catch { return null; }
}

export default function handler(req, res) {
    if (cors(req, res)) return;

    // Check: GET /api/admin/auth?check=1
    if (req.method === 'GET' && req.query.check) {
        return json(res, { authenticated: !!verifyToken(req) });
    }

    // Logout: GET /api/admin/auth?logout=1
    if (req.method === 'GET' && req.query.logout) {
        res.setHeader('Set-Cookie', 'admin_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict');
        return json(res, { success: true });
    }

    // Login: POST
    if (req.method !== 'POST') return json(res, { success: false, message: 'Method not allowed' }, 405);

    const { password } = req.body ?? {};
    if (password !== ADMIN_PASS) {
        return json(res, { success: false, message: 'Invalid credentials' }, 401);
    }

    const token = jwt.sign({ admin: true, iat: Date.now() }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
    res.setHeader('Set-Cookie', `admin_token=${token}; Path=/; Max-Age=28800; HttpOnly; SameSite=Strict; Secure`);
    return json(res, { success: true, token });
}
