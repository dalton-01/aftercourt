const review = document.querySelector('#review-dialog');
const form = document.querySelector('#review-form');
const result = document.querySelector('#review-result');
const submitButton = form.querySelector('[type="submit"]');
const submitLabel = submitButton.innerHTML;
let reviewSession = 0;

function setSubmitting(active) {
  submitButton.disabled = active;
  submitButton.innerHTML = active ? 'Sending…' : submitLabel;
}

document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-review]').forEach(button => button.addEventListener('click', () => {
  reviewSession++;
  setSubmitting(false);
  form.reset(); form.hidden = false; result.hidden = true; document.querySelector("#form-error").hidden = true; review.showModal();
}));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { if (dialog === review && !review.open) { form.reset(); result.replaceChildren(); } });
});
document.querySelector('#privacy-button').addEventListener('click', () => document.querySelector('#privacy-dialog').showModal());
document.querySelector('.privacy-inline').addEventListener('click', () => document.querySelector('#privacy-dialog').showModal());
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  // A delayed response must not overwrite a reopened form.
  const session = reviewSession;
  const error = document.querySelector('#form-error');
  setSubmitting(true); error.hidden = true;
  const fields = new FormData(form);
  try {
    const response = await fetch('/api/callbacks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fields.get('name'), phone: fields.get('phone'), consent: fields.get('consent') === 'on', website: fields.get('website') }), signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => { throw new Error('Callback requests are temporarily unavailable. Please try again later.'); });
    if (session !== reviewSession || !review.open) return;
    if (!response.ok || data.received !== true) throw new Error(response.status === 429 ? 'Too many attempts. Please try again in 15 minutes.' : response.status === 400 ? 'Check your name, phone number, and callback consent, then try again.' : 'Callback requests are temporarily unavailable. Please try again later.');
    form.hidden = true; form.reset(); result.hidden = false;
    result.innerHTML = '<h3>Your callback request was received.</h3><p>Your contact details have been saved privately for AfterCourt staff to follow up. No engagement has begun, and no recovery outcome is guaranteed.</p>';
    result.focus();
  } catch (failure) {
    if (session !== reviewSession || !review.open) return;
    error.textContent = failure.name === 'TimeoutError' || failure instanceof TypeError ? 'We could not confirm receipt. Check your connection and try again later; your request may have reached us.' : failure.message;
    error.hidden = false;
  } finally {
    if (session === reviewSession) setSubmitting(false);
  }
});
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); nav.classList.toggle('open', open); });
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open navigation'); }));
