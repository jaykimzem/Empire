<?php
require_once __DIR__ . '/../../config.php';
requireAdmin();

$method = $_SERVER['REQUEST_METHOD'];

try {
    $db = getDB();

    if ($method === 'GET') {
        $events = $db->query("SELECT * FROM events ORDER BY event_date ASC")->fetchAll();
        jsonResponse(['success' => true, 'events' => $events]);
    }

    if ($method === 'POST') {
        $d = json_decode(file_get_contents('php://input'), true);
        if (!$d || empty($d['name']) || empty($d['event_date']) || empty($d['venue'])) {
            jsonResponse(['success'=>false,'message'=>'Name, date, and venue are required.']);
        }
        if (isset($d['id']) && $d['id']) {
            // UPDATE
            $db->prepare("
                UPDATE events SET name=?,description=?,event_date=?,event_time=?,venue=?,city=?,
                price_standard=?,price_vip=?,price_group=?,status=?
                WHERE id=?
            ")->execute([
                $d['name'], $d['description']??'', $d['event_date'], $d['event_time']??'10:00',
                $d['venue'], $d['city']??'Nairobi', $d['price_standard']??2500,
                $d['price_vip']??5000, $d['price_group']??6500, $d['status']??'active', (int)$d['id']
            ]);
            jsonResponse(['success'=>true,'message'=>'Event updated.']);
        } else {
            // INSERT
            $db->prepare("
                INSERT INTO events (name,description,event_date,event_time,venue,city,price_standard,price_vip,price_group)
                VALUES (?,?,?,?,?,?,?,?,?)
            ")->execute([
                $d['name'], $d['description']??'', $d['event_date'], $d['event_time']??'10:00',
                $d['venue'], $d['city']??'Nairobi', $d['price_standard']??2500,
                $d['price_vip']??5000, $d['price_group']??6500
            ]);
            jsonResponse(['success'=>true,'message'=>'Event created.','id'=>$db->lastInsertId()]);
        }
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        if (!$id) { jsonResponse(['success'=>false,'message'=>'ID required.']); }
        $db->prepare("DELETE FROM events WHERE id=?")->execute([$id]);
        jsonResponse(['success'=>true,'message'=>'Event deleted.']);
    }

    jsonResponse(['success'=>false,'message'=>'Method not allowed'],405);
} catch (PDOException $e) {
    error_log('Events admin error: ' . $e->getMessage());
    jsonResponse(['success'=>false,'message'=>'Database error'],500);
}
