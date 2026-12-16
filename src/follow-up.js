export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
export function followUp(item, today = localDate()) {
  if (item.status === 'closed') return { kind: 'closed', label: 'Closed · no follow-up pending' };
  if (!item.follow_up) return { kind: 'unscheduled', label: 'No follow-up scheduled' };
  if (item.follow_up < today) return { kind: 'overdue', label: `Overdue · ${item.follow_up}` };
  if (item.follow_up === today) return { kind: 'today', label: 'Due today' };
  return { kind: 'upcoming', label: `Upcoming · ${item.follow_up}` };
}
