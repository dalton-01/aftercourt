const review = document.querySelector('#review-dialog');
const form = document.querySelector('#review-form');
const result = document.querySelector('#review-result');
document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-review]').forEach(button => button.addEventListener('click', () => {
  form.reset(); form.hidden = false; result.hidden = true; document.querySelector("#form-error").hidden = true; review.showModal();
}));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { if (dialog === review) { form.reset(); result.replaceChildren(); } });
});
document.querySelector('#privacy-button').addEventListener('click', () => document.querySelector('#privacy-dialog').showModal());
document.querySelector('.privacy-inline').addEventListener('click', () => document.querySelector('#privacy-dialog').showModal());
let submitting = false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  const button = form.querySelector('[type="submit"]');
  const error = document.querySelector('#form-error');
  button.disabled = true; button.textContent = 'Sending…'; error.hidden = true;
  const fields = new FormData(form);
  try {
    const response = await fetch('/api/callbacks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fields.get('name'), phone: fields.get('phone'), consent: fields.get('consent') === 'on', website: fields.get('website') }), signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => { throw new Error('Callback requests are temporarily unavailable. Please try again later.'); });
    if (!response.ok || data.received !== true) throw new Error(response.status === 429 ? 'Too many attempts. Please try again in 15 minutes.' : response.status === 400 ? 'Check your name, phone number, and callback consent, then try again.' : 'Callback requests are temporarily unavailable. Please try again later.');
    form.hidden = true; form.reset(); result.hidden = false;
    result.innerHTML = '<h3>Your callback request was received.</h3><p>Your contact details have been saved privately for AfterCourt staff to follow up. No engagement has begun, and no recovery outcome is guaranteed.</p>';
    result.focus();
  } catch (failure) {
    error.textContent = failure.name === 'TimeoutError' || failure instanceof TypeError ? 'We could not confirm receipt. Check your connection and try again later; your request may have reached us.' : failure.message;
    error.hidden = false;
  } finally { submitting = false; button.disabled = false; button.innerHTML = 'Request my callback <span>↗</span>'; }
});
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open', open);
}

toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
function dismissMenu(event) {
  if (nav.classList.contains('open') && !nav.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
}
document.addEventListener('pointerdown', dismissMenu);
document.addEventListener('focusin', dismissMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
window.matchMedia('(max-width: 720px)').addEventListener('change', () => setMenu(false));
