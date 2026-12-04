// View-only reminders. No payment dates, order status or stored records change.
const bangkokFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' });
function dayNumber(value) {
  const s = String(value || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s ? ms / 86400000 : null;
}
export function debtBangkokDay(now = new Date()) {
  const parts = bangkokFormatter.formatToParts(now);
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k).value).join('-');
}
function followEvents(orders) {
  const events = new Map();
  for (const p of orders) for (const f of Array.isArray(p.debtFollowUps) ? p.debtFollowUps : []) {
    if (!f || !(f.note || f.result || f.channel || f.reason || f.kind === 'progress')) continue;
    const time = Date.parse(f.at);
    if (!Number.isFinite(time) || f.kind === 'system') continue;
    // A progress + note in one save is one interaction, as are copied company records.
    const key = [f.scope === 'company' ? 'company' : p.id, f.by || '', time].join('|');
    if (events.has(key)) continue;
    events.set(key, { time, day: dayNumber(debtBangkokDay(new Date(time))), company: f.scope === 'company', id: p.id });
  }
  return [...events.values()];
}
export function debtFollowupAlerts(orders, today = debtBangkokDay()) {
  const current = dayNumber(today);
  if (current === null || !Array.isArray(orders)) return [];
  const events = followEvents(orders).filter(f => f.day <= current), buckets = new Map();
  for (const p of orders) {
    const due = dayNumber(p.debtNextDate);
    if (due === null || due - current > 3) continue;
    const scheduled = Date.parse(p.debtNextAt);
    const completed = events.some(f => (f.company || f.id === p.id) && f.day >= due && (!Number.isFinite(scheduled) || f.time >= scheduled));
    if (completed) continue;
    const date = String(p.debtNextDate).slice(0, 10);
    const alert = buckets.get(date) || { date, days: due - current, round: events.length + 1, ids: [] };
    if (!alert.ids.includes(p.id)) alert.ids.push(p.id);
    buckets.set(date, alert);
  }
  return [...buckets.values()].sort((a, b) => a.days - b.days);
}
