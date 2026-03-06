<?php
require_once __DIR__ . '/../../config.php';
requireAdmin();

try {
    $db = getDB();

    // Stats
    $stats = [
        'total_registrations' => $db->query("SELECT COUNT(*) FROM registrations")->fetchColumn(),
        'confirmed_payments'  => $db->query("SELECT COUNT(*) FROM registrations WHERE payment_status='confirmed'")->fetchColumn(),
        'total_revenue'       => $db->query("SELECT COALESCE(SUM(amount),0) FROM registrations WHERE payment_status='confirmed'")->fetchColumn(),
        'active_events'       => $db->query("SELECT COUNT(*) FROM events WHERE status='active'")->fetchColumn(),
    ];

    // Recent registrations (last 100)
    $registrations = $db->query("
        SELECT r.id, r.full_name, r.phone, r.email, r.city, r.ticket_type,
               r.amount, r.payment_status, r.mpesa_receipt, r.created_at,
               e.name AS event_name
        FROM registrations r
        LEFT JOIN events e ON r.event_id = e.id
        ORDER BY r.created_at DESC
        LIMIT 100
    ")->fetchAll();

    // Events
    $events = $db->query("
        SELECT e.*, COUNT(r.id) AS registration_count
        FROM events e
        LEFT JOIN registrations r ON r.event_id = e.id
        GROUP BY e.id
        ORDER BY e.event_date ASC
    ")->fetchAll();

    jsonResponse(['success' => true, 'stats' => $stats, 'registrations' => $registrations, 'events' => $events]);
} catch (PDOException $e) {
    error_log('Admin data error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error'], 500);
}
