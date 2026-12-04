// Online QT/SO: additive UI using the existing project, approvals and capabilities.
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = value => Number(value).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
export function quoteTotals(items, discount = 0, noVat = false) {
  if (!Array.isArray(items) || !items.length) throw new Error("กรุณาเพิ่มรายการสินค้า");
  const lines = items.filter(x => !x.crOnly).map(x => {
    const qty = Number(x.qty), price = Number(x.price);
    if (!String(x.desc || "").trim() || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) throw new Error("ตรวจรายละเอียด จำนวน และราคาของแต่ละรายการ");
    const amount = round(qty * price);
    if (!Number.isFinite(amount) || !Number.isSafeInteger(Math.round(amount * 100))) throw new Error("ยอดรายการสูงเกินขอบเขตที่รองรับ");
    return { code: String(x.code || ""), desc: String(x.desc), size: String(x.size || ""), qty, unit: String(x.unit || ""), price, amount, note: String(x.note || "") };
  });
  if (!lines.length) throw new Error("กรุณาเพิ่มรายการสินค้า");
  const gross = round(lines.reduce((sum, x) => sum + x.amount, 0));
  if (!Number.isSafeInteger(Math.round(gross * 100))) throw new Error("ยอดรวมสูงเกินขอบเขตที่รองรับ");
  discount = Number(discount);
  if (!Number.isFinite(discount) || discount < 0 || discount > gross) throw new Error("ส่วนลดต้องอยู่ระหว่าง 0 ถึงยอดรวม");
  discount = round(discount);
  const net = round(gross - discount), vat = noVat ? 0 : round(net * 0.07);
  return { lines, gross, discount: round(discount), vat, total: round(net + vat), noVat: !!noVat };
}
export function validateNumberConfig(kind, cfg) {
  if (!["QT", "SO"].includes(kind) || !cfg || !new RegExp(`^${kind}[0-9]{2,4}$`).test(cfg.prefix || "")) throw new Error("ระบุคำนำหน้าเต็ม เช่น QT69 หรือ SO69 ตาม Express");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cfg.from || "") || !/^\d{4}-\d{2}-\d{2}$/.test(cfg.to || "") || cfg.from > cfg.to) throw new Error("ระบุช่วงวันที่ใช้เลขให้ถูกต้อง");
  for (const date of [cfg.from, cfg.to]) if (new Date(date).toISOString().slice(0, 10) !== date) throw new Error("วันที่ไม่ถูกต้อง");
  if (!Number.isInteger(cfg.last) || cfg.last < 0 || cfg.last >= 99999) throw new Error("เลขล่าสุดต้องเป็นจำนวนเต็ม 0–99998");
  return cfg;
}
export function nextDocumentNumber(kind, cfg, counter, today) {
  validateNumberConfig(kind, cfg);
  if (today < cfg.from || today > cfg.to) throw new Error("ยังไม่เปิดใช้เลขช่วงนี้ หรือหมดช่วงแล้ว ให้ผู้ดูแลยืนยันเลขกับ Express ใหม่");
  const last = Math.max(cfg.last, Number(counter || 0));
  if (!Number.isInteger(last) || last >= 99999) throw new Error("เลขรันเต็มหรือผิดรูปแบบ ให้ผู้ดูแลตรวจสอบ");
  return { number: cfg.prefix + String(last + 1).padStart(5, "0"), sequence: last + 1 };
}
export function projectNumbers(p) {
  return [p.docNumber, p.qtNumber, p.stages?.QT?.docNumber, p.stages?.SO?.docNumber].filter(Boolean).map(x => String(x).trim().toUpperCase());
}
export function documentSnapshot(p, kind, number, date, company) {
  const totals = quoteTotals(p.qtItems, p.qtDiscount || 0, p.noVat);
  if (!Number.isFinite(Number(p.qtAmount)) || Math.abs(totals.total - Number(p.qtAmount || 0)) > 0.009) throw new Error("ยอด QT ไม่ตรงรายการ กรุณาคำนวณและบันทึกก่อนออกเอกสาร");
  if (!p.customer || !p.primaryOwner || p.primaryOwner === "-") throw new Error("กรอกลูกค้าและผู้รับผิดชอบก่อนออกเอกสาร");
  if (!company?.name || !company?.address || !company?.taxId) throw new Error("ให้ผู้ดูแลตั้งข้อมูลบริษัทสำหรับหน้าพิมพ์ก่อน");
  return { kind, number, date, sourceQt: p.qtNumber || p.stages?.QT?.docNumber || "", customer: p.customer, customerCode: p.customerCode || "", customerAddress: p.customerAddress || "", customerTaxId: p.customerTaxId || "", branch: p.branch || "", title: p.title || "", owner: p.primaryOwner, company: { ...company }, terms: p.onlineTerms || "", validity: p.onlineValidity || "", totals };
}
export function issueDocumentPatch(p, kind, number, date, company, by) {
  if (p.closeStatus || p.status === "cancelled") throw new Error("ใบปิดงานหรือยกเลิกแล้ว ออกเอกสารใหม่ไม่ได้");
  if (p.soReleased || p.stages?.IV?.docNumber || p.stages?.BI?.docNumber || p.stages?.PAID?.docNumber) throw new Error("งานผ่านผลิตหรือออกเอกสารบัญชีแล้ว ให้ผู้ดูแลตรวจย้อนหลังผ่านช่องทางเดิม");
  if (!p.qtItems?.length || !["SO", ""].includes(p.orderType || "")) throw new Error("รุ่นนี้รองรับงาน SO ที่มี VAT เท่านั้น ใช้ช่องทางเดิมสำหรับ SN/งานประเภทอื่น");
  if (p.noVat) throw new Error("งานไม่มี VAT ใช้เลข SN ตามช่องทางเดิม");
  const existing = kind === "QT" ? p.qtNumber || p.stages?.QT?.docNumber : p.docNumber || p.stages?.SO?.docNumber;
  if (existing) throw new Error("ใบนี้มีเลขแล้ว ระบบไม่ออกเลขซ้ำหรือเขียนทับ");
  if (kind === "SO" && (!p.qtApproved || !p.openSoApproved || !p.qtSentToOpenSO || ["pending", "rejected"].includes(p.openGate?.status))) throw new Error("ต้องอนุมัติ QT ส่งขอเปิด SO และอนุมัติเปิด SO ตามขั้นตอนเดิมก่อน");
  if (kind === "SO" && p.qtNumber && p.stages?.QT?.docNumber && p.qtNumber !== p.stages.QT.docNumber) throw new Error("เลข QT ในใบงานไม่ตรงกัน ให้ผู้ดูแลตรวจสอบก่อน");
  const snapshot = documentSnapshot(p, kind, number, date, company);
  if (kind === "SO" && p.onlineDocuments?.QT) {
    const original = p.onlineDocuments.QT;
    if (JSON.stringify(snapshot.totals) !== JSON.stringify(original.totals) || snapshot.customer !== original.customer || snapshot.customerCode !== original.customerCode || snapshot.branch !== original.branch) throw new Error("ข้อมูลต่างจาก QT ที่ออกไว้ กรุณาให้ผู้ดูแลตรวจฉบับแก้ไขก่อนเปิด SO");
  }
  const patch = { onlineDocuments: { ...(p.onlineDocuments || {}), [kind]: { ...snapshot, issuedBy: by } } };
  if (kind === "QT") {
    patch.qtNumber = number; patch.qtDate = date;
    patch.stages = { ...(p.stages || {}), QT: { ...(p.stages?.QT || {}), docNumber: number, startDate: date } };
  } else {
    if (!snapshot.sourceQt) throw new Error("ไม่มีเลข QT ต้นทาง");
    patch.docNumber = number; patch.soDate = date; patch.startDate = date;
    patch.priceGross = snapshot.totals.gross; patch.priceDiscount = snapshot.totals.discount;
    patch.priceVat = snapshot.totals.vat; patch.priceFinal = snapshot.totals.total; patch.value = snapshot.totals.total;
    patch.stages = { ...(p.stages || {}), SO: { ...(p.stages?.SO || {}), docNumber: number, startDate: date, amount: snapshot.totals.total } };
  }
  // Do not touch qtApproved, production flags, receipt/install statuses or other stages.
  return patch;
}
// 💬 泰文大写金额 (ตัวหนังสือบาท) — ให้ QT พิมพ์ออกมาเหมือนเอกสาร Express
function thaiBaht(amount) {
  amount = Math.round((Number(amount) || 0) * 100) / 100;
  const baht = Math.floor(amount), satang = Math.round((amount - baht) * 100);
  const num = ["", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"], unit = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];
  const readGroup = s => { let out = ""; const len = s.length; for (let i = 0; i < len; i++) { const d = +s[i], pos = len - 1 - i; if (d === 0) continue; if (pos === 0 && d === 1 && len > 1) out += "เอ็ด"; else if (pos === 1 && d === 2) out += "ยี่" + unit[1]; else if (pos === 1 && d === 1) out += unit[1]; else out += num[d] + unit[pos]; } return out; };
  const readNum = nStr => { if (nStr === "0" || nStr === "") return "ศูนย์"; const groups = []; let s = nStr; while (s.length > 6) { groups.unshift(s.slice(-6)); s = s.slice(0, -6); } groups.unshift(s); let res = ""; for (let i = 0; i < groups.length; i++) { const g = readGroup(groups[i]); if (g) { res += g; if (i < groups.length - 1) res += "ล้าน"; } else if (res && i < groups.length - 1) res += "ล้าน"; } return res || "ศูนย์"; };
  let t = readNum(String(baht)) + "บาท";
  t += satang === 0 ? "ถ้วน" : (readNum(String(satang)) + "สตางค์");
  return t;
}
export function documentHTML(snapshot, draft = false) {
  const s = snapshot, qt = s.kind === "QT", t = s.totals;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date.split("-").reverse().join("/") : s.date;
  return `<!doctype html><html lang="th"><meta charset="utf-8"><title>${esc(s.number || "ฉบับร่าง")}</title><style>
  *{box-sizing:border-box}body{font:14px Tahoma,sans-serif;color:#111;margin:0;background:#eee}.sheet{background:white;max-width:210mm;margin:20px auto;padding:14mm;min-height:270mm}h1{font-size:23px}h2{font-size:21px;margin:8px 0}.top,.info{display:flex;justify-content:space-between;gap:25px}.info{margin:20px 0;line-height:1.8}.company{white-space:pre-line}table{width:100%;border-collapse:collapse}th,td{border:1px solid #555;padding:9px;vertical-align:top}thead{display:table-header-group}tr{break-inside:avoid}td.desc{white-space:pre-wrap}.right{text-align:right}.totals{margin:16px 0 16px auto;width:52%;line-height:1.9}.total{font-size:18px;font-weight:bold;border-top:2px solid #111}.sign{display:flex;justify-content:space-around;margin-top:55px;text-align:center}.draft{color:#b91c1c;font-weight:bold}.toolbar{text-align:center;padding:15px}.terms{white-space:pre-wrap;line-height:1.7}@page{size:A4;margin:10mm}@media print{body{background:white}.sheet{margin:0;padding:0;max-width:none;min-height:0}.toolbar{display:none}}
  </style><div class="toolbar"><button onclick="window.print()">พิมพ์ / บันทึก PDF</button></div><main class="sheet">
  <div class="top"><div class="company"><img src="/LOGO.jpg" alt="HONGTA" style="width:50px;height:50px;object-fit:contain"><h2>${esc(s.company.name)}</h2>${esc(s.company.address)}<br>เลขประจำตัวผู้เสียภาษี ${esc(s.company.taxId)}</div><h1>${qt ? "ใบเสนอราคา" : "ใบสั่งขาย"}</h1></div>
  ${draft ? '<p class="draft">ฉบับร่าง — ยังไม่ออกเลข / ห้ามใช้แทนเอกสารจริง</p>' : ""}
  <div class="info"><div>ลูกค้า ${esc(s.customer)}<br>รหัส ${esc(s.customerCode)}${s.customerAddress ? "<br>" + esc(s.customerAddress) : ""}${s.customerTaxId ? "<br>เลขภาษี " + esc(s.customerTaxId) : ""}<br>สาขา / สถานที่ ${esc(s.branch)}<br>อ้างอิง ${esc(s.title)}</div><div>เลขที่ ${esc(s.number || "—")}<br>วันที่ ${esc(date)}<br>${!qt ? `อ้างอิง QT ${esc(s.sourceQt)}<br>` : ""}ผู้รับผิดชอบ ${esc(s.owner)}</div></div>
  <table><thead><tr><th>No.</th><th>รหัส</th><th>รายการ / รายละเอียด</th><th>จำนวน</th>${qt ? '<th>หน่วยละ</th><th>จำนวนเงิน</th>' : ""}</tr></thead><tbody>${t.lines.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.code || "")}</td><td class="desc">${esc(x.desc)}${x.size ? "\nขนาด " + esc(x.size) : ""}${x.note ? "\n" + esc(x.note) : ""}</td><td class="right">${esc(x.qty)} ${esc(x.unit)}</td>${qt ? `<td class="right">${money(x.price)}</td><td class="right">${money(x.amount)}</td>` : ""}</tr>`).join("")}</tbody></table>
  ${qt ? `<div class="totals">รวมเป็นเงิน <span style="float:right">${money(t.gross)}</span><br>หักส่วนลด <span style="float:right">${money(t.discount)}</span><br>ยอดหลังส่วนลด <span style="float:right">${money(round(t.gross - t.discount))}</span><br>VAT ${t.noVat ? "0" : "7"}% <span style="float:right">${money(t.vat)}</span><div class="total">รวมทั้งสิ้น <span style="float:right">${money(t.total)}</span></div></div><div style="text-align:center;font-style:italic;margin:2px 0 10px;color:#333">(${thaiBaht(t.total)})</div><div class="terms">ยืนราคา: ${esc(s.validity || "ตามที่ตกลง")}<br>เงื่อนไขชำระเงิน / หมายเหตุ: ${esc(s.terms || "ตามที่ตกลง")}</div>` : ""}
  <div class="sign">${(qt ? ["อนุมัติการสั่งงาน (ลูกค้า)", "ผู้เสนอราคา"] : ["ผู้สั่งงาน", "ฝ่ายผลิต", "กราฟิก"]).map(x => `<div>____________________<br>${x}<br>วันที่ ____/____/____</div>`).join("")}</div></main></html>`;
}
