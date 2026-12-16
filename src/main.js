const review = document.querySelector('#review-dialog');
const form = document.querySelector('#review-form');
const result = document.querySelector('#review-result');
document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-review]').forEach(button => button.addEventListener('click', () => {
  form.reset(); form.hidden = false; result.hidden = true; review.showModal();
}));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { if (dialog === review) { form.reset(); result.replaceChildren(); } });
});
document.querySelector('#privacy-button').addEventListener('click', () => document.querySelector('#privacy-dialog').showModal());
form.addEventListener('submit', event => {
  event.preventDefault();
  const hasJudgment = document.querySelector('#judgment').value === 'yes';
  result.innerHTML = hasJudgment ? '<h3>Your review preparation checklist</h3><p>Have these details ready for a professional review:</p><ul><li>A copy of your entered judgment and case number</li><li>The judgment date, court, and jurisdiction</li><li>The outstanding balance and any payments received</li><li>A record of prior recovery efforts</li></ul><p>Recovery options and deadlines vary. A qualified professional will need to assess your documents before recommending next steps.</p>' : '<h3>First, confirm your judgment status.</h3><p>Judgment recovery typically starts with an entered money judgment. Check your court records or speak with a qualified attorney to understand your position and any relevant deadlines.</p>';
  result.insertAdjacentHTML('beforeend', '<div class="result-notice"><strong>This is a preparation guide, not a submitted inquiry.</strong><p>Online intake is not yet connected. No information has been sent, and no case review or engagement has begun.</p></div>');
  form.hidden = true; result.hidden = false; result.focus();
});
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); nav.classList.toggle('open', open); });
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open navigation'); }));
