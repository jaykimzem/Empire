<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { jsonResponse(['success'=>false,'message'=>'Method not allowed'],405); }

$data  = json_decode(file_get_contents('php://input'), true);
$email = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
if (!$email) { jsonResponse(['success'=>false,'message'=>'Invalid email address']); }

try {
    $db = getDB();
    $db->prepare("INSERT IGNORE INTO newsletter (email) VALUES (?)")->execute([$email]);
    jsonResponse(['success'=>true,'message'=>'Subscribed successfully!']);
} catch (PDOException $e) {
    error_log('Newsletter error: ' . $e->getMessage());
    jsonResponse(['success'=>false,'message'=>'Database error'],500);
}
