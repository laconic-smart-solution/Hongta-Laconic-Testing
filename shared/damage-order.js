// Pure proposal helpers. Not connected to production storage until owner approval.
export const DAMAGE_CAUSES = Object.freeze([
  ['wrong_spec', 'ผลิตผิดสเปก/ผิดแบบ'],
  ['missing_items', 'ผลิตไม่ครบ / จัดของไปไม่ครบ'],
  ['transport', 'เสียหายระหว่างขนส่ง'],
  ['installation', 'ติดตั้งผิด/ทำของเสียหายหน้างาน'],
  ['after_installation', 'ตัวอักษร/อะคริลิคหลุด ไฟดับ ป้ายร่วง หลังติดตั้ง'],
  ['other', 'อื่น ๆ'],
]);
export const DAMAGE_KINDS = Object.freeze([
  ['material', 'ชิ้นงาน / วัสดุเสีย'], ['labor', 'ค่าช่างเพิ่ม'], ['visits', 'เข้างานหลายรอบ'],
]);
export const DAMAGE_CATEGORY_FALLBACKS = Object.freeze([
  'ป้ายซิงค์', 'ป้ายสแตนเลส', 'กล่องไฟ', 'ตัวอักษรไฟ', 'ป้ายอะคริลิค',
  'ป้ายพลาสวูด', 'ป้ายงานไม้', 'กัดกรด', 'สติกเกอร์ (พิมพ์/ไดคัท)',
  'ไวนิล', 'งานพิมพ์ส่งนอก', 'นีออนเฟล็ก', 'ไฟ LED', 'หม้อแปลง',
  'โครงเหล็ก', 'ขาซัพพอร์ต', 'อุปกรณ์สำเร็จ (ตู้ไฟสลิม กรอบรูป ธง)',
]);
export function damageCategories(products = []) {
  return [...new Set([...products.map(p => String(p.category || '').trim()).filter(Boolean), ...DAMAGE_CATEGORY_FALLBACKS])];
}
export function damageYear(now = new Date()) {
  const year = Number(new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Bangkok',year:'numeric'}).format(now));
  if (!Number.isInteger(year)) throw new Error('วันที่ไม่ถูกต้อง');
  return String(year + 543).slice(-2);
}
export function damageNumber(type, year, sequence) {
  if (!['A','B'].includes(type) || !/^\d{2}$/.test(String(year)) || !Number.isSafeInteger(sequence) || sequence < 1) throw new Error('เลขใบงานเสียไม่ถูกต้อง');
  return `${type}${year}-${String(sequence).padStart(3, '0')}`;
}
const text = value => String(value || '').trim();
export function validateDamageDraft(input, {products = [], employees = [], installers = [], source, roundIds = []} = {}) {
  const type = input.type;
  if (!['A','B'].includes(type)) throw new Error('เลือกประเภท A หรือ B');
  if (!source || !['SO','SX'].includes(source.orderType) || !source.id) throw new Error('เลือก SO/SX ต้นทาง');
  const personId = text(input.personId), personName = text(input.personName), installerId = text(input.installerId);
  if (type === 'A' && !(personName || employees.some(e => e.id === personId))) throw new Error('ระบุพนักงานที่รับผิดชอบ');
  if (type === 'B' && !installers.some(i => i.id === installerId)) throw new Error('เลือกช่างจากรายชื่อจัดซื้อ');
  if (!Array.isArray(input.items) || !input.items.length) throw new Error('ระบุรายการที่เสีย');
  const categories = damageCategories(products);
  const items = input.items.map(item => {
    const product = products.find(p => p.id === item.productId);
    const category = product?.category || text(item.category), description = text(item.description);
    if (!(product || categories.includes(category) || (category === 'other' && description))) throw new Error('เลือกหมวดหรืออธิบายรายการอื่น');
    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('จำนวนต้องมากกว่า 0');
    return {productId:product?.id || '', category, description:description || product?.name || category, quantity};
  });
  const cause = text(input.cause), causeNote = text(input.causeNote);
  if (!DAMAGE_CAUSES.some(([id]) => id === cause) || (cause === 'other' && !causeNote)) throw new Error('ระบุสาเหตุ');
  const kinds = [...new Set(Array.isArray(input.kinds) ? input.kinds : [])];
  if (!kinds.length || kinds.some(k => !DAMAGE_KINDS.some(([id]) => id === k))) throw new Error('เลือกประเภทความเสียหาย');
  const visits = kinds.includes('visits') ? (input.visits || []).map(v => {
    if (!roundIds.includes(v.roundId) || !/^\d{4}-\d{2}-\d{2}$/.test(text(v.date))) throw new Error('เลือกรอบเข้างานจริงและวันที่');
    return {roundId:v.roundId, date:v.date};
  }) : [];
  if (kinds.includes('visits') && (!visits.length || new Set(visits.map(v => v.roundId)).size !== visits.length)) throw new Error('ระบุรอบเข้างาน ไม่เลือกรอบซ้ำ');
  if (type === 'B' && !text(input.assignmentId)) throw new Error('ผูกกับรายการจ่ายค่าช่างต้นทาง');
  if (type === 'B' && !(source.installAssignments || []).some(a => a.id === text(input.assignmentId) && a.installerId === installerId)) throw new Error('รายการจ่ายไม่ตรงกับช่างและใบต้นทาง');
  // Whitelist only: never spread user input, amounts or approval flags into public data.
  return {type, sourceId:source.id, sourceDocNumber:source.docNumber, personId:type==='A'?personId:'', personName:type==='A'?(personName || employees.find(e=>e.id===personId)?.name || ''):'', installerId:type==='B'?installerId:'', assignmentId:type==='B'?text(input.assignmentId):'', items, cause, causeNote, kinds, visits};
}
export function damageWarning(order) {
  return order.type === 'B' && order.status !== 'cancelled' && order.deductionStatus !== 'completed';
}
export function deductionPlan({approvedCents, appliedCents = 0, assignment, applicationExists = false}) {
  if (![approvedCents, appliedCents].every(n => Number.isSafeInteger(n) && n >= 0) || appliedCents > approvedCents) throw new Error('มูลค่าไม่ถูกต้อง');
  if (applicationExists) return {applyCents:0, remainingCents:approvedCents-appliedCents};
  if (!assignment || assignment.paid || assignment.settled || Number(assignment.paidAmount) > 0) throw new Error('รายการจ่ายถูกล็อกแล้ว ต้องให้บัญชีจัดการ');
  if (!Number.isSafeInteger(assignment.availableCents) || assignment.availableCents < 0) throw new Error('ยอดค่าช่างไม่ถูกต้อง');
  const applyCents = Math.min(approvedCents-appliedCents, assignment.availableCents);
  return {applyCents, remainingCents:approvedCents-appliedCents-applyCents};
}

export function validateSdDeduction(sd, source, rows, assignmentId) {
  const number = String(source.docNumber || '').trim().toUpperCase();
  if (sd.orderType !== 'SD' || sd.dmgParty !== 'installer' || !sd.dmgApproved || sd.dmgDeductDone ||
      sd.status === 'cancelled' || source.status === 'cancelled' || !/^(SO|SX)/.test(number) ||
      String(sd.dmgSo || '').trim().toUpperCase() !== number) throw new Error('ตรวจสอบใบ SD และ SO/SX ต้นทาง');
  const matches = rows.filter(row => row.id && row.id === assignmentId);
  if (matches.length !== 1 || !sd.dmgInstaller || matches[0].installerId !== sd.dmgInstaller || matches[0].free)
    throw new Error('รายการค่าช่างไม่ตรงกับใบ SD');
  return matches[0];
}
