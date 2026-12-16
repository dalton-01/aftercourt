import { followUp } from './follow-up.js';
let key = '';
let generation = 0;
const $ = selector => document.querySelector(selector);
function message(text) { $('#message').textContent = text; }
function lock() { generation++; key = ''; $('#key').value = ''; $('#records').replaceChildren(); $('#inbox').hidden = true; $('#logout').hidden = true; $('#login').hidden = false; message('Inbox locked.'); }
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (response.status === 401) { lock(); throw new Error('Access denied. Check your staff key.'); }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Inbox unavailable. Try again.');
  return data;
}
function el(tag, text, cls) { const node = document.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node; }
async function load() {
  const current = ++generation;
  const data = await api('/api/staff/callbacks' + ($('#filter').value ? '?status=' + $('#filter').value : ''));
  if (current !== generation) return;
  $('#login').hidden = true; $('#inbox').hidden = false; $('#logout').hidden = false; $('#records').replaceChildren();
  if (!data.callbacks.length) $('#records').append(el('div', 'No requests in this view. New callback requests will appear here.', 'empty'));
  for (const item of data.callbacks) {
    const card = el('article', '', 'card'); card.dataset.requestId = item.id; const top = el('div', '', 'card-top');
    const person = el('div'); person.append(el('h2',item.name), el('p',item.phone,'phone')); top.append(person, el('span',item.status,'badge '+item.status)); card.append(top);
    const due = followUp(item); card.append(el('p', due.label, 'follow-up ' + due.kind));
    card.append(el('p','Received '+new Date(item.created_at).toLocaleString(),'meta'));
    card.append(el('p', 'Request ID: ' + item.id, 'request-id'));
    const consent = el('details'); consent.append(el('summary','✓ Callback consent recorded'),el('p',item.consent_text),el('p','Consent version: '+item.consent_version,'meta')); card.append(consent);
    const form = el('form','','actions'); const statusLabel = el('label','Status'); const select = el('select'); select.setAttribute('aria-label','Status for '+item.name);
    for (const value of ['new','contacted','closed']) { const option=el('option',value === 'new' ? 'New / reopened' : value[0].toUpperCase()+value.slice(1)); option.value=value; select.append(option); } select.value=item.status; statusLabel.append(select);
    const dateLabel = el('label','Follow-up due'); const date=el('input'); date.type='date'; date.value=item.follow_up || ''; date.setAttribute('aria-label','Follow-up due for '+item.name); dateLabel.append(date);
    const save=el('button','Save changes ↗','primary'); save.type='submit'; const feedback=el('p','','save-status'); feedback.setAttribute('role','status');
    form.append(statusLabel,dateLabel,save); card.append(form,feedback);
    form.addEventListener('submit',async event=>{ event.preventDefault(); save.disabled=true; feedback.textContent='Saving…'; const current=generation; try { await api('/api/staff/callbacks/'+item.id,{method:'PATCH',body:JSON.stringify({status:select.value,follow_up:date.value || null})}); if(current!==generation)return; await load(); message('Changes saved. No message was sent.'); } catch(error) { feedback.textContent=error.message || 'Could not confirm changes. Refresh before trying again.'; } finally {save.disabled=false;} });
    $('#records').append(card);
  }
}
$('#login-form').addEventListener('submit',async event=>{event.preventDefault(); key=$('#key').value; $('#key').value=''; message('Opening inbox…'); try{await load();message('');}catch(error){key='';message(error.message);}});
$('#logout').addEventListener('click',lock);
for(const [selector,event] of [['#refresh','click'],['#filter','change']]) $(selector).addEventListener(event,()=>load().then(()=>message('')).catch(error=>message(error.message)));
window.addEventListener('pagehide',lock);
