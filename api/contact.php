<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { jsonResponse(['success'=>false,'message'=>'Method not allowed'],405); }

$data    = json_decode(file_get_contents('php://input'), true);
$name    = trim($data['name'] ?? '');
$email   = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
$phone   = trim($data['phone'] ?? '');
$subject = trim($data['subject'] ?? '');
$message = trim($data['message'] ?? '');

if (!$name || !$email || !$message) {
    jsonResponse(['success'=>false,'message'=>'Name, email, and message are required.']);
}

try {
    $db = getDB();
    $db->prepare("
        INSERT INTO contact_messages (name, email, phone, subject, message)
        VALUES (?,?,?,?,?)
    ")->execute([$name, $email, $phone, $subject, $message]);
    jsonResponse(['success'=>true,'message'=>'Message received! We\'ll reply within 24 hours.']);
} catch (PDOException $e) {
    error_log('Contact error: ' . $e->getMessage());
    jsonResponse(['success'=>false,'message'=>'Database error. Please try again.'],500);
}
