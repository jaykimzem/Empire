<?php
require_once __DIR__ . '/../../config.php';
requireAdmin();

try {
    $db   = getDB();
    $rows = $db->query("
        SELECT r.id, r.full_name, r.phone, r.email, r.city,
               r.business_status, r.ticket_type, r.amount,
               r.payment_status, r.mpesa_receipt,
               r.created_at, e.name AS event_name
        FROM registrations r
        LEFT JOIN events e ON r.event_id = e.id
        ORDER BY r.created_at DESC
    ")->fetchAll();

    $filename = 'her-empire-brunch-registrations-' . date('Y-m-d') . '.csv';
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Pragma: no-cache');
    header('Expires: 0');

    $out = fopen('php://output', 'w');
    fputcsv($out, ['#','Name','Phone','Email','City','Business Status','Event','Ticket','Amount (KES)','Payment','M-Pesa Receipt','Registered At']);
    foreach ($rows as $r) {
        fputcsv($out, [
            $r['id'],$r['full_name'],$r['phone'],$r['email'],$r['city'],
            $r['business_status'],$r['event_name'],$r['ticket_type'],
            $r['amount'],$r['payment_status'],$r['mpesa_receipt'],
            $r['created_at']
        ]);
    }
    fclose($out);
} catch (PDOException $e) {
    http_response_code(500);
    echo 'Database error: ' . $e->getMessage();
}
