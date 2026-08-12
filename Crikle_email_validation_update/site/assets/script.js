// Crikle hiring site — shared behaviour
//
// Production application flow:
// Browser → Google Apps Script Web App → Google Sheet
//                           ├→ applicant confirmation email
//                           └→ founder notification email
//
// IMPORTANT: set APPLICATION_ENDPOINT below to your deployed Google Apps
// Script Web App URL before publishing the site.

const APPLICATION_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzMT_UJK0yW7JAIRgH38Wd65ezsX0iCWMcHpllXL_t_VBgAyE6hiYCjngWfnsMdCP14/exec'; 

document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', links.classList.contains('open'));
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  const form = document.getElementById('apply-form');
  if (form) initApplyForm(form);
});

function initApplyForm(form) {
  const banner = document.getElementById('form-status');
  const submitButton = form.querySelector('button[type="submit"]');
  const honeypot = form.querySelector('[name="website"]');

  const emailInput = document.getElementById('email');
  const verifyEmailBtn = document.getElementById('verify-email-btn');
  const verificationBox = document.getElementById('email-verification-box');
  const verificationMessage = document.getElementById('email-verification-message');
  const emailVerified = document.getElementById('email_verified');
  const verificationToken = document.getElementById('email_verification_token');

  let verificationEmail = '';

  function setVerificationMessage(msg, isError = false) {
    if (!verificationMessage) return;
    verificationMessage.textContent = msg;
    verificationMessage.style.color = isError ? '#B42318' : 'var(--ink-soft)';
  }

  function validEmailFormat(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function resetEmailVerification() {
    verificationEmail = '';
    if (emailVerified) emailVerified.value = 'false';
    if (verificationToken) verificationToken.value = '';
    if (verificationBox) verificationBox.style.display = 'none';
    if (verifyEmailBtn) {
      verifyEmailBtn.disabled = false;
      verifyEmailBtn.textContent = 'Verify email';
    }
  }

  // If the applicant edits the address after verification, the old verification
  // must no longer be accepted.
  emailInput?.addEventListener('input', () => {
    const current = emailInput.value.trim().toLowerCase();
    if (verificationEmail && current !== verificationEmail) {
      resetEmailVerification();
      setVerificationMessage('Email changed. Please verify the new address.');
    }
  });

  verifyEmailBtn?.addEventListener('click', async () => {
    const email = emailInput.value.trim().toLowerCase();

    if (!validEmailFormat(email)) {
      showBanner('error', 'Please enter a valid email address first.');
      emailInput.focus();
      return;
    }

    verifyEmailBtn.disabled = true;
    verifyEmailBtn.textContent = 'Sending…';
    verificationEmail = email;
    if (verificationBox) verificationBox.style.display = 'block';
    setVerificationMessage('Sending a verification link to your email…');

    try {
      // no-cors is intentional for the Google Apps Script endpoint.
      // The email link itself performs the actual mailbox verification.
      await fetch(APPLICATION_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: new URLSearchParams({
          action: 'send_verification',
          email: email,
          site_url: window.location.origin
        })
      });

      verifyEmailBtn.textContent = 'Link sent ✓';
      setVerificationMessage(
        'Check this inbox and click the verification link from Crikle. You can then return to this form.'
      );
    } catch (error) {
      console.error('Email verification request failed:', error);
      verifyEmailBtn.disabled = false;
      verifyEmailBtn.textContent = 'Verify email';
      setVerificationMessage('Could not send the verification email. Please try again.', true);
    }
  });

  // The verification endpoint redirects back here with these parameters.
  const params = new URLSearchParams(window.location.search);
  const verifiedFromUrl = params.get('email_verified') === '1';
  const verifiedEmailFromUrl = (params.get('email') || '').trim().toLowerCase();
  const tokenFromUrl = params.get('verification_token') || '';

  if (verifiedFromUrl && verifiedEmailFromUrl && tokenFromUrl) {
    emailInput.value = verifiedEmailFromUrl;
    verificationEmail = verifiedEmailFromUrl;
    emailVerified.value = 'true';
    verificationToken.value = tokenFromUrl;
    verificationBox.style.display = 'block';
    verifyEmailBtn.disabled = true;
    verifyEmailBtn.textContent = 'Email verified ✓';
    setVerificationMessage('Email verified successfully. You can submit your application now.');
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (honeypot && honeypot.value.trim()) return;

    if (!APPLICATION_ENDPOINT || APPLICATION_ENDPOINT.includes('PASTE_YOUR_')) {
      showBanner('error', 'The application system is not connected yet. Please contact the Crikle team.');
      return;
    }

    const required = form.querySelectorAll('[required]');
    let firstInvalid = null;
    let valid = true;

    required.forEach((field) => {
      const group = field.closest('.choice-group');
      if (group) {
        const name = field.name;
        const checked = form.querySelector(`input[name="${name}"]:checked`);
        if (!checked) {
          valid = false;
          if (!firstInvalid) firstInvalid = field;
        }
      } else if (!field.value.trim()) {
        valid = false;
        if (!firstInvalid) firstInvalid = field;
      }
    });

    if (!valid) {
      showBanner('error', 'A few required fields are still empty — check the highlighted sections and try again.');
      if (firstInvalid) {
        firstInvalid.closest('.field, .form-section').scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid.focus({ preventScroll: true });
      }
      return;
    }

    if (emailVerified.value !== 'true' || !verificationToken.value) {
      showBanner('error', 'Please verify that your email address belongs to you before submitting.');
      emailInput.focus();
      return;
    }

    const verifiedEmail = emailInput.value.trim().toLowerCase();
    if (!verificationEmail || verifiedEmail !== verificationEmail) {
      showBanner('error', 'Please verify the current email address before submitting.');
      emailInput.focus();
      return;
    }

    const data = new FormData(form);
    const payload = {};

    for (const [key, value] of data.entries()) {
      if (key !== 'website') payload[key] = value.toString().trim();
    }

    payload.source = window.location.href;
    payload.submitted_at_client = new Date().toISOString();

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting…';
    showBanner('ok', 'Submitting your application…');

    try {
      await fetch(APPLICATION_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: new URLSearchParams(payload),
        keepalive: true
      });

      form.reset();
      verificationEmail = '';
      submitButton.textContent = 'Application submitted ✓';
      showBanner(
        'ok',
        'Application submitted successfully. Check your inbox for a confirmation email from Crikle.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Crikle application submission failed:', error);
      submitButton.disabled = false;
      submitButton.textContent = 'Submit application →';
      showBanner(
        'error',
        'We could not submit your application. Please check your connection and try again.'
      );
    }
  });

  function showBanner(type, msg) {
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.remove('error');
    if (type === 'error') banner.classList.add('error');
    banner.classList.add('show');
  }
}
