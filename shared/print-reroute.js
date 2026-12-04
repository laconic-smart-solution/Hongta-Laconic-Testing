// Pure transformations: routing corrections never reopen an order or change its prices.
export function printRerouteBlock(item) {
  const o = item?.outsource;
  if (!o?.active) return 'รายการนี้ไม่ได้อยู่เส้นทางผู้รับเหมา';
  if (o.paid || Number(o.paidAmount) > 0 || o.paidAt || o.lastPS || (o.payments || []).length) return 'มีประวัติการจ่ายแล้ว ให้บัญชีตรวจสอบก่อน';
  if (item.feeItem || item.pickStock || item.oldStock?.use) return 'รายการบริการหรือสต๊อกต้องตรวจสอบแยก';
  if (Object.values(item.prodSteps || {}).some(s => s && (s.osOut || s.osSettled || s.osPaid || s.claimedAt || s.doneAt))) return 'มีงานหรือค่าพิมพ์ดำเนินการแล้ว ให้ตรวจรายการเดิมก่อน';
  return '';
}

export function reroutePrintItem(item, { diecut = false, reason, by, at }) {
  const blocked = printRerouteBlock(item);
  if (blocked) throw new Error(blocked);
  if (!String(reason || '').trim()) throw new Error('ต้องระบุเหตุผล');
  return {
    ...item,
    outsource: { ...item.outsource, active: false },
    gfx: { print: true, diecut: !!diecut },
    printReroute: { active: true, reason: reason.trim(), by, at, previousOutsource: { ...item.outsource } },
  };
}

export function pendingPrintReroute(item) {
  if (!item?.printReroute?.active || item.outsource?.active) return false;
  const steps = item.prodSteps || {};
  return !steps.print?.doneAt || (!!item.gfx?.diecut && !steps.diecut?.doneAt);
}

export function hasPendingPrintReroute(project) {
  return project?.status !== 'cancelled' && !project?.cancelPending && (project?.qtItems || []).some(pendingPrintReroute);
}

export function routingStamp(value) {
  return JSON.stringify(value, (_key, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}
