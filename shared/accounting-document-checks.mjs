const clean = value => String(value ?? "").trim();

export function ivIssueBlockers({ soNumber, accountingAllowed, accepted, requirements }) {
  const missing = [];
  if (!clean(soNumber)) missing.push("ไม่พบเลข SO ต้นทาง");
  if (!accountingAllowed) missing.push("ต้องมีสิทธิ์ออก IV");
  if (!accepted) missing.push("รอบัญชีรับเรื่อง");
  for (const requirement of requirements) {
    if (!requirement.met) missing.push(requirement.label);
  }
  return missing;
}

// Monetary values passed into settlement checks are integer satang.
export function validateInvoiceSelection(kind, rows, customer, branch) {
  if (!["BI", "RE"].includes(kind)) throw new Error("ชนิดเอกสารไม่ถูกต้อง");
  if (!clean(customer) || !rows.length) throw new Error("เลือกลูกค้าและ IV ก่อนบันทึก");
  const ids = new Set();
  let total = 0;
  for (const row of rows) {
    if (!row.issued || row.cancelled || !clean(row.id) || ids.has(row.id))
      throw new Error("IV ยังไม่ออก ถูกยกเลิก หรือเลือกซ้ำ");
    ids.add(row.id);
    if (row.customer !== customer || (kind === "BI" && row.branch !== branch))
      throw new Error("ลูกค้าหรือสาขาของ IV ไม่ตรงกับเอกสาร");
    if (!Number.isSafeInteger(row.balance) || row.balance <= 0)
      throw new Error("ตรวจสอบยอดค้างของ IV");
    if (kind === "BI" && (!row.billable || row.billed))
      throw new Error("IV ยังวางบิลไม่ได้หรือวางบิลไปแล้ว");
    const amount = kind === "BI" ? row.balance : row.received;
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > row.balance)
      throw new Error("ยอดรับชำระต้องมากกว่าศูนย์และไม่เกินยอดค้าง");
    total += amount;
    if (!Number.isSafeInteger(total)) throw new Error("ยอดรวมเกินขอบเขตที่รองรับ");
  }
  return total;
}

export function validateAdjustmentSource({ allowed, approved, reason, invoice, legacy, note }) {
  if (!allowed || !approved) throw new Error("รอสิทธิ์หรือการอนุมัติปรับยอด");
  if (!clean(reason)) throw new Error("กรอกเหตุผลการปรับยอด");
  if (legacy && !invoice && clean(note)) return;
  if (legacy || !clean(invoice?.id) || !invoice.issued || invoice.cancelled)
    throw new Error("เลือก IV ที่ใช้ได้ หรือระบุหมายเหตุอ้างอิงสำหรับงานเก่า");
}
