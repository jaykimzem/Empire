<?php
/**
 * M-Pesa STK Push + Status Check
 * Integrates with Safaricom Daraja API
 */
require_once __DIR__ . '/../config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

// ── GET: Check payment status ────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'status') {
    $checkoutId     = $_GET['checkout_request_id'] ?? '';
    $registrationId = (int)($_GET['registration_id'] ?? 0);

    try {
        $db   = getDB();
        $stmt = $db->prepare("SELECT payment_status, mpesa_receipt FROM registrations WHERE id = ? LIMIT 1");
        $stmt->execute([$registrationId]);
        $reg  = $stmt->fetch();
        if (!$reg) {
            jsonResponse(['status' => 'not_found']);
        }
        $map = ['confirmed' => 'confirmed', 'failed' => 'failed', 'pending' => 'pending'];
        jsonResponse(['status' => $map[$reg['payment_status']] ?? 'pending', 'receipt' => $reg['mpesa_receipt']]);
    } catch (PDOException $e) {
        jsonResponse(['status' => 'error', 'message' => $e->getMessage()], 500);
    }
    exit;
}

// ── POST: Initiate STK Push ──────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || empty($data['phone']) || empty($data['amount']) || empty($data['registration_id'])) {
    jsonResponse(['success' => false, 'message' => 'Missing required fields']);
}

$phone          = preg_replace('/[^0-9]/', '', $data['phone']);
if (str_starts_with($phone, '0')) $phone = '254' . substr($phone, 1);
if (strlen($phone) === 9) $phone = '254' . $phone;

$amount         = (int) ceil((float)$data['amount']);
$registrationId = (int) $data['registration_id'];
$accountRef     = $data['account_ref'] ?? 'HEB' . $registrationId;

// Step 1: Get OAuth token
$token = getMpesaToken();
if (!$token) {
    jsonResponse(['success' => false, 'message' => 'Failed to get M-Pesa authorization token. Check your API credentials.']);
}

// Step 2: Send STK Push
$baseUrl   = MPESA_ENV === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
$timestamp = date('YmdHis');
$password  = base64_encode(MPESA_SHORTCODE . MPESA_PASSKEY . $timestamp);

$payload = [
    'BusinessShortCode' => MPESA_SHORTCODE,
    'Password'          => $password,
    'Timestamp'         => $timestamp,
    'TransactionType'   => 'CustomerPayBillOnline',
    'Amount'            => $amount,
    'PartyA'            => $phone,
    'PartyB'            => MPESA_SHORTCODE,
    'PhoneNumber'       => $phone,
    'CallBackURL'       => MPESA_CALLBACK_URL,
    'AccountReference'  => $accountRef,
    'TransactionDesc'   => 'Her Empire Brunch Ticket',
];

$ch = curl_init($baseUrl . '/mpesa/stkpush/v1/processrequest');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => json_encode($payload),
    CURLOPT_HTTPHEADER     => [
        'Authorization: Bearer ' . $token,
        'Content-Type: application/json',
    ],
    CURLOPT_TIMEOUT        => 30,
]);
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$result = json_decode($response, true);

if ($httpCode !== 200 || !isset($result['CheckoutRequestID'])) {
    $errMsg = $result['errorMessage'] ?? $result['CustomerMessage'] ?? 'STK push failed.';
    jsonResponse(['success' => false, 'message' => $errMsg]);
}

$checkoutRequestId  = $result['CheckoutRequestID'];
$merchantRequestId  = $result['MerchantRequestID'];

// Save IDs to DB for callback matching
try {
    $db = getDB();
    $db->prepare("
        UPDATE registrations
        SET checkout_request_id = ?, merchant_request_id = ?
        WHERE id = ?
    ")->execute([$checkoutRequestId, $merchantRequestId, $registrationId]);
} catch (PDOException $e) {
    error_log('M-Pesa DB update error: ' . $e->getMessage());
}

jsonResponse([
    'success'             => true,
    'checkout_request_id' => $checkoutRequestId,
    'merchant_request_id' => $merchantRequestId,
    'message'             => 'STK push sent. Please check your phone.',
]);

// ─── Helper: Get OAuth Token ─────────────────────────────────────────────────
function getMpesaToken(): ?string {
    $baseUrl = MPESA_ENV === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';

    $ch = curl_init($baseUrl . '/oauth/v1/generate?grant_type=client_credentials');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD        => MPESA_CONSUMER_KEY . ':' . MPESA_CONSUMER_SECRET,
        CURLOPT_TIMEOUT        => 15,
    ]);
    $response = curl_exec($ch);
    curl_close($ch);
    $data = json_decode($response, true);
    return $data['access_token'] ?? null;
}
