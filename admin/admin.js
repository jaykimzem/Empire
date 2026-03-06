/**
 * HER EMPIRE BRUNCH - Admin Dashboard JS
 * Uses JWT token stored in localStorage for Vercel deployment.
 */

// ── JWT helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('empire_admin_token') || ''; }
function authHeaders() { return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getToken() }; }

// Check auth on load
(async function () {
    try {
        const res = await fetch('../api/admin/auth.js?check=1', { headers: authHeaders() });
        const data = await res.json();
        if (!data.authenticated) {
            window.location.href = 'login.html';
        } else {
            loadDashboard();
        }
    } catch {
        // Demo mode fallback (no server / Vercel not running)
        loadDemo();
    }
})();

async function loadDashboard() {
    try {
        const res = await fetch('../api/admin/data.php', { headers: authHeaders() });
        const data = await res.json();
        if (!data.success) { loadDemo(); return; }

        // Update stats
        document.getElementById('stat-total').textContent = data.stats.total_registrations;
        document.getElementById('stat-confirmed').textContent = data.stats.confirmed_payments;
        document.getElementById('stat-revenue').textContent = 'KES ' + Number(data.stats.total_revenue).toLocaleString();
        document.getElementById('stat-events').textContent = data.stats.active_events;

        // Populate registrations
        renderRegistrations(data.registrations);
        renderEvents(data.events);
    } catch {
        loadDemo();
    }
}

function loadDemo() {
    // Demo data when PHP is not available
    document.getElementById('stat-total').textContent = '127';
    document.getElementById('stat-confirmed').textContent = '98';
    document.getElementById('stat-revenue').textContent = 'KES 245,000';
    document.getElementById('stat-events').textContent = '3';

    const demoRegs = [
        { id: 1, full_name: 'Grace Njeri', phone: '0712345678', email: 'grace@example.com', city: 'Nairobi', ticket_type: 'Standard Ticket', amount: 2500, payment_status: 'confirmed', created_at: '2026-03-05' },
        { id: 2, full_name: 'Amina Wanjiku', phone: '0723456789', email: 'amina@example.com', city: 'Mombasa', ticket_type: 'VIP Seat', amount: 5000, payment_status: 'confirmed', created_at: '2026-03-04' },
        { id: 3, full_name: 'Joyce Akinyi', phone: '0734567890', email: 'joyce@example.com', city: 'Kisumu', ticket_type: 'Standard Ticket', amount: 2500, payment_status: 'pending', created_at: '2026-03-04' },
        { id: 4, full_name: 'Susan Mwangi', phone: '0745678901', email: 'susan@example.com', city: 'Nairobi', ticket_type: 'Group of 3', amount: 6500, payment_status: 'confirmed', created_at: '2026-03-03' },
        { id: 5, full_name: 'Diana Otieno', phone: '0756789012', email: 'diana@example.com', city: 'Nakuru', ticket_type: 'Standard Ticket', amount: 2500, payment_status: 'failed', created_at: '2026-03-02' },
    ];
    renderRegistrations(demoRegs);

    const demoEvents = [
        { id: 1, name: 'Spring Edition — Nairobi', event_date: '2026-04-26', venue: 'Trademark Hotel, Westlands', city: 'Nairobi', registration_count: 127, status: 'active' },
        { id: 2, name: 'Coastal Edition — Mombasa', event_date: '2026-06-14', venue: 'English Point Marina', city: 'Mombasa', registration_count: 34, status: 'active' },
        { id: 3, name: 'VIP Mastermind Brunch', event_date: '2026-08-09', venue: 'Villa Rosa Kempinski', city: 'Nairobi', registration_count: 12, status: 'active' },
    ];
    renderEvents(demoEvents);
}

let allRows = [];

function renderRegistrations(rows) {
    allRows = rows;
    const tbody = document.getElementById('registrations-tbody');
    if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:2rem;color:var(--grey);">No registrations yet.</td></tr>';
        return;
    }
    tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id}</td>
      <td><strong>${esc(r.full_name)}</strong></td>
      <td>${esc(r.phone)}</td>
      <td>${esc(r.email)}</td>
      <td>${esc(r.city || '—')}</td>
      <td>${esc(r.ticket_type || '—')}</td>
      <td>KES ${Number(r.amount || 0).toLocaleString()}</td>
      <td><span class="status-badge status-${r.payment_status}">${r.payment_status}</span></td>
      <td style="font-size:0.82rem;">${(r.created_at || '').substring(0, 10)}</td>
    </tr>
  `).join('');
}

function renderEvents(events) {
    const tbody = document.getElementById('events-tbody');
    if (!events || !events.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--grey);">No events yet.</td></tr>';
        return;
    }
    tbody.innerHTML = events.map(e => `
    <tr>
      <td>${e.id}</td>
      <td><strong>${esc(e.name)}</strong></td>
      <td>${(e.event_date || '').substring(0, 10)}</td>
      <td>${esc(e.venue || '—')}</td>
      <td><strong>${e.registration_count || 0}</strong></td>
      <td><span class="status-badge ${e.status === 'active' ? 'status-confirmed' : 'status-pending'}">${e.status || 'active'}</span></td>
      <td><button class="btn btn-outline-dark btn-sm" onclick="editEvent(${e.id})"><i class="fa fa-edit"></i></button></td>
    </tr>
  `).join('');
}

function filterTable() {
    const q = document.getElementById('search-input').value.toLowerCase();
    const filtered = allRows.filter(r =>
        (r.full_name || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').includes(q)
    );
    renderRegistrations(filtered);
}

function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function exportCSV() {
    window.open('../api/admin/export.php', '_blank');
}

function openAddEventModal() {
    document.getElementById('event-modal').style.display = 'flex';
}
function closeModal() {
    document.getElementById('event-modal').style.display = 'none';
}
function editEvent(id) {
    alert('Edit event ' + id + ' — feature available with PHP backend running.');
}

document.getElementById('event-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    btn.textContent = 'Saving…'; btn.disabled = true;
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
        const res = await fetch('../api/admin/events.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
            alert('Event added successfully!');
            closeModal();
            loadDashboard();
        } else {
            alert(data.message || 'Failed to save event.');
        }
    } catch {
        alert('Server error — make sure XAMPP is running with PHP support.');
    }
    btn.textContent = 'Save Event'; btn.disabled = false;
});

function logout() {
    fetch('../api/admin/auth.php?logout=1').finally(() => {
        window.location.href = 'login.html';
    });
}
