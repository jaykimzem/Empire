<?php
/**
 * Admin Authentication Endpoint
 */
require_once __DIR__ . '/../../config.php';

session_name(SESSION_NAME);
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Check session
if (isset($_GET['check'])) {
    jsonResponse(['authenticated' => !empty($_SESSION['admin_logged_in'])]);
}
// Logout
if (isset($_GET['logout'])) {
    session_destroy();
    jsonResponse(['success' => true]);
}

$data     = json_decode(file_get_contents('php://input'), true);
$password = $data['password'] ?? '';

if (password_verify($password, ADMIN_PASSWORD_HASH)) {
    $_SESSION['admin_logged_in'] = true;
    $_SESSION['admin_at']        = time();
    jsonResponse(['success' => true]);
} else {
    jsonResponse(['success' => false, 'message' => 'Invalid credentials'], 401);
}
