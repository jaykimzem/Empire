/**
 * HER EMPIRE BRUNCH - Main JavaScript
 */

/* ── INTRO ANIMATION ── */
(function () {
  const overlay = document.getElementById('intro-overlay');
  if (!overlay) return;
  window.addEventListener('load', () => {
    setTimeout(() => overlay.classList.add('hidden'), 1600);
  });
})();

/* ── NAVBAR: scroll behavior + hamburger ── */
(function () {
  const navbar   = document.querySelector('.navbar');
  const burger   = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');
  if (!navbar) return;

  // Scroll → add/remove "scrolled" class
  const handleScroll = () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
      navbar.classList.remove('dark-bg');
    } else {
      navbar.classList.remove('scrolled');
      if (navbar.dataset.transparent === 'true') {
        navbar.classList.add('dark-bg');
      }
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // Hamburger toggle
  if (burger && mobileNav) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      mobileNav.classList.toggle('open');
    });
    // Close when link clicked
    mobileNav.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        burger.classList.remove('open');
        mobileNav.classList.remove('open');
      })
    );
  }
})();

/* ── SCROLL REVEAL ── */
(function () {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  elements.forEach(el => observer.observe(el));
})();

/* ── ACTIVE NAV LINK ── */
(function () {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === current || href === './' + current) {
      link.style.color = 'var(--orange)';
    }
  });
})();

/* ── NEWSLETTER FORM ── */
(function () {
  const form = document.getElementById('newsletter-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.querySelector('input[type="email"]').value;
    const btn   = form.querySelector('button[type="submit"]');
    btn.textContent = 'Subscribing…';
    btn.disabled = true;
    try {
      const res = await fetch('api/newsletter.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (data.success) {
        form.innerHTML = '<p style="color:#4ade80;font-weight:600;font-size:1rem;">🎉 You\'re subscribed! Welcome to the empire.</p>';
      } else {
        btn.textContent = 'Subscribe';
        btn.disabled = false;
        alert(data.message || 'Something went wrong. Try again.');
      }
    } catch {
      btn.textContent = 'Subscribe';
      btn.disabled = false;
    }
  });
})();

/* ── COUNTER ANIMATION ── */
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  const duration = 1500;
  const start = performance.now();
  const update = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString() + (el.dataset.suffix || '');
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

(function () {
  const counters = document.querySelectorAll('[data-target]');
  if (!counters.length) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => observer.observe(c));
})();

/* ── CONTACT FORM ── */
(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type="submit"]');
    btn.textContent = 'Sending…';
    btn.disabled = true;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const res  = await fetch('api/contact.php', {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        form.innerHTML = '<div class="cta-block" style="margin-top:1rem;"><h3>✅ Message Received!</h3><p>We\'ll get back to you within 24 hours.</p></div>';
      } else {
        btn.textContent = 'Send Message';
        btn.disabled = false;
        alert(data.message || 'Failed to send. Please try again.');
      }
    } catch {
      btn.textContent = 'Send Message';
      btn.disabled = false;
    }
  });
})();
