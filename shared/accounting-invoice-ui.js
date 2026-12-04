import { ivIssueBlockers } from "./accounting-document-checks.mjs";

export function openInvoicePage(api, project) {
  const so = api.sourceDocument;
  const kind = api.kind;
  const dlg = document.createElement("dialog");
  const esc = api.escape;
  const issues = api.blockers(project);
  if (!so) issues.push("ใบงานนี้ยังไม่มี SO ออนไลน์ที่ยืนยันรายการและยอดเงิน กรุณาตรวจ SO ต้นทางก่อนออกเอกสาร");
  const lines = so?.totals?.lines || [];
  dlg.className = "express-entry";
  dlg.innerHTML = `<form><button type="button" style="float:right" data-close>ปิด</button>
    <h2>${kind === "SOI" ? "ใบแจ้งหนี้" : "ใบกำกับภาษี"} (${kind})</h2>
    <div class="iv-header"><div class="iv-party">
    ${[["รหัสลูกค้า","customerCode"],["ชื่อลูกค้า","customer"],["สาขา","branch"],["ที่อยู่","customerAddress"],["เลขผู้เสียภาษี","customerTaxId"]].map(([label,key]) => `<div><b>${label}</b> ${esc(String((so || project)[key] || "—"))}</div>`).join("")}
    </div><div class="iv-meta">
    <div>อ้างอิง ${kind === "IV" ? "SOI" : "SO"} <strong>${esc(so?.number || (kind === "IV" ? project.soiNumber : project.docNumber) || "—")}</strong></div>
    <label>เลข ${kind} <input required name="number" pattern="${kind}[0-9A-Za-z_-]+" placeholder="${kind}…"></label>
    <label>วันที่ <input type="date" required name="date"></label>
    <label>ครบกำหนด <input type="date" required name="due"></label>
    </div></div>
    <div class="express-lines"><table style="width:100%"><thead><tr><th>ลำดับ</th><th>รหัสสินค้า</th><th>รายละเอียด</th><th>ขนาด</th><th>จำนวน</th><th>หน่วย</th><th>ราคา</th><th>รวม</th></tr></thead><tbody>
    ${lines.map((line,i) => "<tr><td>" + (i+1) + "</td>" + ["code","desc","size","qty","unit","price","amount"].map(k => "<td>" + esc(String(line[k] ?? "")) + "</td>").join("") + "</tr>").join("")}</tbody></table></div>
    <dl class="iv-totals">${[["รวมเป็นเงิน","gross"],["ส่วนลด","discount"],["ภาษีมูลค่าเพิ่ม","vat"],["ยอดสุทธิ (บาท)","total"]].map(([label,key]) => `<div><dt>${label}</dt><dd>${so?.totals?.[key] == null ? "—" : Number(so.totals[key]).toLocaleString("th-TH",{minimumFractionDigits:2,maximumFractionDigits:2})}</dd></div>`).join("")}</dl>
    <p role="status"></p><button type="submit">บันทึก ${kind}</button></form>`;
  document.body.append(dlg);
  dlg.addEventListener("close", () => dlg.remove(), {once:true});
  dlg.querySelector("[data-close]").onclick = () => dlg.close();
  const form = dlg.querySelector("form");
  form.elements.date.value = api.today();
  const status = form.querySelector("[role=status]");
  status.textContent = issues.join(" · ");
  const submit = form.querySelector("[type=submit]");
  submit.disabled = !!issues.length;
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const values = Object.fromEntries(new FormData(form));
      await api.issue(project.id, values, so);
      status.textContent = "บันทึก " + values.number + " แล้ว";
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
    }
  };
  dlg.showModal();
}

export function invoiceBlockers(p, api) {
  const requirements = [
    {met: !p.closeStatus && p.status !== "cancelled", label:"ใบงานปิดหรือยกเลิกแล้ว"},
    {met: !p.stages?.IV?.docNumber, label:"ใบงานมีเลข IV แล้ว"},
    {met: !p.stepNeeded || p.stages?.STEP?.installApproved, label:"รอยืนยันติดตั้งเสร็จ"},
    {met: p.deliveryDone, label:"รอเอกสารส่งมอบ"},
    {met: api.documentsReady(p), label:"ตรวจเอกสาร QT, PO, รูปหน้างาน และใบส่งมอบ"},
    {met: !api.onHold(p) && !["pending","rejected"].includes(p.openGate?.status), label:"รอผ่านเงื่อนไขอนุมัติของงาน"}
  ];
  return ivIssueBlockers({soNumber:p.onlineDocuments?.SO?.number, accepted:api.accepted(p), accountingAllowed:api.allowed(), requirements});
}
