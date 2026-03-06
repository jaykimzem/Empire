<?php
/**
 * HER EMPIRE BRUNCH - Configuration File
 * 
 * IMPORTANT: Replace placeholder values with your real credentials before going live.
 * Never commit this file to version control!
 */

// ─── Database ───────────────────────────────────────────────────────────────
define('DB_HOST', 'localhost');
define('DB_NAME', 'empire_brunch');
define('DB_USER', 'root');
define('DB_PASS', '');   // XAMPP default: empty password
define('DB_CHARSET', 'utf8mb4');

// ─── M-Pesa Daraja API (Safaricom) ──────────────────────────────────────────
// Get these from https://developer.safaricom.co.ke/
define('MPESA_ENV',          'sandbox');  // 'sandbox' or 'production'
define('MPESA_CONSUMER_KEY',  'YOUR_CONSUMER_KEY_HERE');
define('MPESA_CONSUMER_SECRET','YOUR_CONSUMER_SECRET_HERE');
define('MPESA_SHORTCODE',     '174379');  // Sandbox shortcode
define('MPESA_PASSKEY',       'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919'); // Sandbox passkey
define('MPESA_CALLBACK_URL',  'https://your-domain.co.ke/api/mpesa_callback.php');
// For local testing, use ngrok: https://ngrok.com/ to expose localhost

// ─── Admin ──────────────────────────────────────────────────────────────────
// Change this password! Generate hash: password_hash('your_password', PASSWORD_BCRYPT)
define('ADMIN_PASSWORD_HASH', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'); // password: "password" - CHANGE THIS!
define('SESSION_NAME', 'empire_admin_session');

// ─── App ────────────────────────────────────────────────────────────────────
define('SITE_NAME', 'Her Empire Brunch');
define('SITE_EMAIL', 'hello@herempirebrunch.co.ke');
define('SITE_URL', 'http://localhost/Empire');

// ─── Database connection helper ─────────────────────────────────────────────
function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    }
    return $pdo;
}

// ─── JSON response helper ────────────────────────────────────────────────────
function jsonResponse(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    echo json_encode($data);
    exit;
}

// ─── Admin session helper ────────────────────────────────────────────────────
function requireAdmin(): void {
    session_name(SESSION_NAME);
    session_start();
    if (empty($_SESSION['admin_logged_in'])) {
        jsonResponse(['success' => false, 'message' => 'Unauthorized'], 401);
    }
}
