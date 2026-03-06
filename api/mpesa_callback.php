<?php
/**
 * M-Pesa STK Callback - Receives payment result from Safaricom
 * This URL must be publicly accessible (use ngrok for local dev)
 */
require_once __DIR__ . '/../config.php';

// M-Pesa posts raw JSON to this endpoint
$callbackData = file_get_contents('php://input');
error_log('M-Pesa Callback: ' . $callbackData);

$response = json_decode($callbackData, true);
if (!$response) exit;

$body       = $response['Body']['stkCallback'] ?? null;
if (!$body) exit;

$resultCode        = (int)($body['ResultCode'] ?? -1);
$checkoutRequestId = $body['CheckoutRequestID'] ?? '';
$merchantRequestId = $body['MerchantRequestID'] ?? '';

try {
    $db = getDB();

    if ($resultCode === 0) {
        // SUCCESS - extract items
        $items        = [];
        $callbackMeta = $body['CallbackMetadata']['Item'] ?? [];
        foreach ($callbackMeta as $item) {
            $items[$item['Name']] = $item['Value'] ?? null;
        }
        $receipt         = $items['MpesaReceiptNumber'] ?? null;
        $amount          = $items['Amount'] ?? null;
        $phone           = $items['PhoneNumber'] ?? null;
        $transactionDate = $items['TransactionDate'] ?? null;

        // Update registration
        $db->prepare("
            UPDATE registrations
            SET payment_status = 'confirmed', mpesa_receipt = ?
            WHERE checkout_request_id = ?
        ")->execute([$receipt, $checkoutRequestId]);

        // Find registration ID for payment log
        $regStmt = $db->prepare("SELECT id FROM registrations WHERE checkout_request_id = ? LIMIT 1");
        $regStmt->execute([$checkoutRequestId]);
        $reg = $regStmt->fetch();

        if ($reg) {
            $db->prepare("
                INSERT INTO payments
                      (registration_id, checkout_request_id, merchant_request_id,
                       result_code, result_desc, mpesa_receipt, phone, amount, transaction_date, raw_callback)
                VALUES (?,?,?,?,?,?,?,?,?,?)
            ")->execute([
                $reg['id'], $checkoutRequestId, $merchantRequestId,
                0, 'Success', $receipt, $phone, $amount, $transactionDate, $callbackData
            ]);
        }
    } else {
        // FAILED
        $resultDesc = $body['ResultDesc'] ?? 'Payment failed';
        $db->prepare("
            UPDATE registrations
            SET payment_status = 'failed'
            WHERE checkout_request_id = ?
        ")->execute([$checkoutRequestId]);

        $regStmt = $db->prepare("SELECT id FROM registrations WHERE checkout_request_id = ? LIMIT 1");
        $regStmt->execute([$checkoutRequestId]);
        $reg = $regStmt->fetch();
        if ($reg) {
            $db->prepare("
                INSERT INTO payments (registration_id, checkout_request_id, result_code, result_desc, raw_callback)
                VALUES (?,?,?,?,?)
            ")->execute([$reg['id'], $checkoutRequestId, $resultCode, $resultDesc, $callbackData]);
        }
    }
} catch (PDOException $e) {
    error_log('Callback DB error: ' . $e->getMessage());
}

// Always respond with 200 to Safaricom
http_response_code(200);
echo json_encode(['ResultCode' => 0, 'ResultDesc' => 'Accepted']);
