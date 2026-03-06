/**
 * HER EMPIRE BRUNCH - M-Pesa Payment Handler
 */

/**
 * Initiate M-Pesa STK Push payment
 * Called from booking.html step 3
 */
async function initiatePayment() {
    const phone = document.getElementById('mpesa-phone').value.trim();
    const name = document.getElementById('full-name') ? document.getElementById('full-name').value.trim() : '';
    const email = document.getElementById('email') ? document.getElementById('email').value.trim() : '';
    const city = document.getElementById('city') ? document.getElementById('city').value : '';
    const biz = document.getElementById('business-status') ? document.getElementById('business-status').value : '';

    // Basic phone validation
    if (!phone) {
        alert('Please enter your M-Pesa phone number.');
        return;
    }
    const cleanPhone = phone.replace(/[\s\-]/g, '');
    if (!/^(?:254|0)?7\d{8}$/.test(cleanPhone)) {
        alert('Please enter a valid Safaricom M-Pesa number (e.g. 0712345678).');
        return;
    }

    // Switch to "pending" UI
    const payBtnArea = document.getElementById('pay-btn-area');
    const statusDiv = document.getElementById('payment-status');
    const statusIcon = document.getElementById('status-icon');
    const statusTitle = document.getElementById('status-title');
    const statusMessage = document.getElementById('status-message');

    payBtnArea.style.display = 'none';
    statusDiv.classList.add('show');
    statusIcon.textContent = '📱';
    statusTitle.textContent = 'Sending payment request…';
    statusMessage.textContent = 'Please wait while we send an M-Pesa prompt to ' + phone;

    try {
        // Step 1: Register the sale
        const regRes = await fetch('../api/register.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                full_name: name,
                phone: cleanPhone,
                email: email,
                city: city,
                business_status: biz,
                ticket_type: window.selectedTicketName || 'Standard Ticket',
                amount: window.selectedPrice || 2500,
                event_id: 1
            })
        });
        const regData = await regRes.json();
        if (!regData.success) {
            showError(statusIcon, statusTitle, statusMessage, payBtnArea, regData.message || 'Registration failed. Please try again.');
            return;
        }
        const registrationId = regData.registration_id;

        // Step 2: Trigger STK Push
        const mpesaRes = await fetch('../api/mpesa.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone: cleanPhone,
                amount: window.selectedPrice || 2500,
                registration_id: registrationId,
                account_ref: 'HEB' + registrationId
            })
        });
        const mpesaData = await mpesaRes.json();
        if (!mpesaData.success) {
            showError(statusIcon, statusTitle, statusMessage, payBtnArea, mpesaData.message || 'Failed to send M-Pesa request. Try again.');
            return;
        }

        // Step 3: Start polling for payment confirmation
        statusTitle.textContent = 'Waiting for M-Pesa PIN…';
        statusMessage.textContent = 'An M-Pesa prompt has been sent to your phone. Enter your PIN to confirm payment.';
        pollPaymentStatus(mpesaData.checkout_request_id, registrationId, statusIcon, statusTitle, statusMessage);

    } catch (err) {
        console.error(err);
        showError(statusIcon, statusTitle, statusMessage, payBtnArea, 'Network error. Please check your connection and try again.');
    }
}

/** Poll /api/mpesa_callback.php for payment confirmation */
async function pollPaymentStatus(checkoutRequestId, registrationId, icon, title, msg) {
    let attempts = 0;
    const maxAttempts = 20; // poll up to 60s

    const poll = async () => {
        attempts++;
        try {
            const res = await fetch('../api/mpesa.php?action=status&checkout_request_id=' + encodeURIComponent(checkoutRequestId) + '&registration_id=' + registrationId);
            const data = await res.json();

            if (data.status === 'confirmed') {
                // SUCCESS
                icon.textContent = '✅';
                icon.className = 'status-icon status-success';
                title.textContent = 'Payment Confirmed!';
                msg.textContent = 'Your M-Pesa payment of KES ' + (window.selectedPrice || 2500).toLocaleString() + ' was received. Confirming your seat…';
                setTimeout(() => goToStep(4), 2000);
                return;
            } else if (data.status === 'failed') {
                showError(icon, title, msg, document.getElementById('pay-btn-area'), 'M-Pesa payment failed or was cancelled. Please try again.');
                return;
            }

            if (attempts < maxAttempts) {
                setTimeout(poll, 3000);
            } else {
                // Timeout
                icon.textContent = '⏳';
                icon.className = 'status-icon status-pending';
                title.textContent = 'Payment Pending';
                msg.innerHTML = 'We haven\'t received confirmation yet. If you entered your PIN, your payment may still be processing. <br /><br /><strong>Contact us on <a href="https://wa.me/254700000000" style="color:var(--orange);">WhatsApp</a> with your phone number and we\'ll confirm your seat manually.</strong>';
            }
        } catch {
            if (attempts < maxAttempts) setTimeout(poll, 3000);
        }
    };
    setTimeout(poll, 3000);
}

function showError(icon, title, msg, btnArea, message) {
    icon.textContent = '❌';
    icon.className = 'status-icon status-error';
    title.textContent = 'Payment Error';
    msg.textContent = message;
    if (btnArea) {
        btnArea.style.display = 'block';
        btnArea.innerHTML = `
      <div style="display:flex; gap:1rem; margin-top:1.5rem;">
        <button class="btn btn-outline-dark" onclick="goToStep(2)">← Back</button>
        <button class="btn btn-primary btn-lg" onclick="retryPayment()" style="flex:1;">Try Again</button>
      </div>`;
    }
}

function retryPayment() {
    const payBtnArea = document.getElementById('pay-btn-area');
    const statusDiv = document.getElementById('payment-status');
    payBtnArea.innerHTML = `
    <div style="display:flex; gap:1rem;">
      <button class="btn btn-outline-dark" onclick="goToStep(2)"><i class="fa fa-arrow-left"></i> Back</button>
      <button class="btn btn-primary btn-lg" onclick="initiatePayment()" style="flex:1;" id="pay-btn">
        <i class="fa fa-lock"></i> Send Payment Request (KES <span id="pay-amount">2,500</span>)
      </button>
    </div>`;
    statusDiv.classList.remove('show');
    payBtnArea.style.display = 'block';
}
