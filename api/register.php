<?php
/**
 * Registration endpoint – saves attendee to DB
 */
require_once __DIR__ . '/../config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405); }

$data = json_decode(file_get_contents('php://input'), true);
if (!$data) { jsonResponse(['success' => false, 'message' => 'Invalid JSON']); }

// Validate required fields
$required = ['full_name', 'phone', 'email', 'amount', 'event_id'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        jsonResponse(['success' => false, 'message' => "Missing required field: $field"]);
    }
}

// Sanitize phone
$phone = preg_replace('/[^0-9]/', '', $data['phone']);
if (strlen($phone) === 9) $phone = '254' . $phone;          // 7XXXXXXXX → 2547XXXXXXXX
if (str_starts_with($phone, '0')) $phone = '254' . substr($phone, 1); // 07... → 2547...
if (!preg_match('/^254[17]\d{8}$/', $phone)) {
    jsonResponse(['success' => false, 'message' => 'Invalid Kenyan phone number. Use 07XXXXXXXX or 254XXXXXXXXX']);
}

try {
    $db = getDB();
    $stmt = $db->prepare("
        INSERT INTO registrations
              (event_id, full_name, phone, email, city, business_status, how_heard, ticket_type, amount, payment_status)
        VALUES (:event_id, :full_name, :phone, :email, :city, :business_status, :how_heard, :ticket_type, :amount, 'pending')
    ");
    $stmt->execute([
        ':event_id'        => (int) $data['event_id'],
        ':full_name'       => trim($data['full_name']),
        ':phone'           => $phone,
        ':email'           => trim($data['email']),
        ':city'            => $data['city'] ?? '',
        ':business_status' => $data['business_status'] ?? '',
        ':how_heard'       => $data['how_heard'] ?? '',
        ':ticket_type'     => $data['ticket_type'] ?? 'Standard Ticket',
        ':amount'          => (float) $data['amount'],
    ]);
    $registrationId = $db->lastInsertId();
    jsonResponse(['success' => true, 'registration_id' => $registrationId, 'phone' => $phone]);
} catch (PDOException $e) {
    error_log('Register error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error. Please try again.'], 500);
}
