import { validateInvoiceSelection, validateAdjustmentSource } from "./accounting-document-checks.mjs";

const titles = { BI:"ใบวางบิล", RE:"ใบเสร็จรับเงิน", SR:"ใบลดหนี้", DR:"ใบเพิ่มหนี้" };
const baht = value => (value / 100).toFixed(2);
function satang(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error("ระบุยอดเงินเป็นบาท ทศนิยมไม่เกินสองตำแหน่ง");
  const n = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(n)) throw new Error("ยอดเงินเกินขอบเขต");
  return n;
}

export async function openSettlement(api, project, kind) {
  if (!Object.hasOwn(titles, kind) || !api.allowed()) throw new Error("ไม่มีสิทธิ์ออกเอกสารบัญชี");
  const adjustment = kind === "SR" || kind === "DR";
  const customer = project.onlineDocuments?.SO?.customerCode || project.customerCode;
  if (!customer) throw new Error("เลือกรหัสลูกค้าก่อนออกเอกสาร");
  const branch = project.onlineDocuments?.SO?.branch ?? project.branch ?? "";
  const docs = await api.list(customer);
  const history = docs.filter(d => d.kind === kind).sort((a,b) => b.date.localeCompare(a.date));
  const invoices = docs.filter(d => d.kind === "IV" && !d.cancelled &&
    (kind !== "BI" || (d.branch === branch && !d.billedBy)) &&
    (adjustment || d.balance > 0));
  const dialog = document.createElement("dialog"), e = api.escape;
  dialog.className = "express-entry";
  dialog.innerHTML = `<form><button type="button" data-close style="float:right">ปิด</button><h2>${titles[kind]} (${kind})</h2>
    <p>${e(customer)} · ${e(project.customer || "")} · ${e(branch)}</p>
    <label>เลขเอกสาร <input name="number" required pattern="${kind}[A-Za-z0-9_-]+"></label>
    <label>วันที่ <input type="date" name="date" required></label>

    <div class="express-lines"><table style="width:100%"><thead><tr><th>เลือก IV</th><th>วันที่</th><th>ครบกำหนด</th><th>ยอดเดิม</th><th>คงเหลือ</th>${kind==="RE"?"<th>รับครั้งนี้</th>":""}</tr></thead><tbody>
    ${invoices.map((d,i)=>`<tr><td><label><input type="${adjustment?"radio":"checkbox"}" name="iv" value="${i}"> ${e(d.number)}</label></td><td>${e(d.date)}</td><td>${e(d.due || "")}</td><td>${e(String(d.totals.total))}</td><td>${baht(d.balance)}</td>${kind==="RE"?`<td><input aria-label="ยอดรับ ${e(d.number)}" name="receive${i}" value="${baht(d.balance)}"></td>`:""}</tr>`).join("")}</tbody></table></div>

    ${adjustment?`<label><input type="radio" name="iv" value="legacy"> งานเก่าที่หา IV ไม่พบ</label><p><label>หมายเหตุอ้างอิงงานเก่า <input name="note"></label></p>
    <label>เหตุผลและรายการที่ปรับ <input name="reason" required></label>
    <label>มูลค่าปรับก่อนภาษี <input name="net" required></label><label>ผลต่าง VAT <input name="vat" value="0" required></label>`:""}
    ${kind==="RE"?["เงินสด","เงินโอน","เช็ค","ภาษีหัก ณ ที่จ่าย","ส่วนลด","ค่าธรรมเนียม"].map((label,i)=>`<label>${label} <input name="pay${i}" value="0"></label>`).join(""):""}
    <p>ยอดรวม <strong data-total>0.00</strong> บาท</p><p><output></output></p><button>บันทึก ${kind}</button>
    <details><summary>ประวัติ ${kind} ของลูกค้ารายนี้</summary>${history.map((d,i)=>`<p><button type="button" data-preview="${i}">${e(d.number)} · ${e(d.date)} · ${baht(d.total)} บาท</button></p>`).join("")}</details></form>`;
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  const form = dialog.querySelector("form"), output = form.querySelector("output");
  form.elements.date.value = api.today();
  function preview(d) {
    const win = window.open("", "_blank");
    if (!win) { output.textContent = "กรุณาอนุญาตหน้าต่างตัวอย่างก่อนพิมพ์"; return; }
    const rows = d.rows.map(row => `<tr><td>${e(row.id)}</td><td>${e(row.date)}</td><td>${e(row.due)}</td><td>${baht(row.balance)}</td><td>${baht(d.allocations[row.id])}</td></tr>`).join("");
    win.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>${e(d.number)}</title><style>body{font:16px sans-serif;margin:12mm}header{text-align:right}table{width:100%;border-collapse:collapse}td,th{border:1px solid;padding:6px}@media print{button{display:none}}</style>
      <header>ต้นฉบับ<h1>${titles[d.kind]}</h1>${e(d.number)} · ${e(d.date)}</header>
      <p>${e(d.customerCode)} ${e(d.customer)} · ${e(d.branch)}</p><table><tr><th>อ้างอิง IV</th><th>วันที่</th><th>ครบกำหนด</th><th>ยอดค้างก่อนออก</th><th>ยอดครั้งนี้</th></tr>${rows}</table>
      <p>${e(d.reason || "")} ${e(d.note || "")}</p><p>รวม ${baht(d.total)} บาท</p>
      ${d.kind==="RE"?["เงินสด","เงินโอน","เช็ค","ภาษีหัก ณ ที่จ่าย","ส่วนลด","ค่าธรรมเนียม"].map((label,i)=>label+" "+baht(d.payment[i])).join(" · "):""}
      <p><button>พิมพ์ / บันทึก PDF</button></p></html>`);
    win.document.close();
    win.document.querySelector("button").onclick = () => win.print();
  }
  form.querySelectorAll("[data-preview]").forEach(b=>b.onclick=()=>preview(history[b.dataset.preview]));
  form.oninput = () => {
    const data = new FormData(form);
    try {
      const sum = adjustment ? satang(data.get("net") || "0")+satang(data.get("vat") || "0")
        : data.getAll("iv").reduce((t,i)=>t+(kind==="BI"?invoices[i].balance:satang(data.get("receive"+i))),0);
      form.querySelector("[data-total]").textContent = baht(sum);
    } catch { form.querySelector("[data-total]").textContent = "ตรวจยอดเงิน"; }
  };
  form.onsubmit = async ev => {
    ev.preventDefault();
    const save = form.querySelector("button:not([type])");
    if (save.disabled) return;
    save.disabled = true;
    try {
      const data = new FormData(form), number = data.get("number").trim().toUpperCase();
      const selected = data.getAll("iv"), legacy = adjustment && selected.includes("legacy");
      const indexes = selected.filter(x=>x!=="legacy");
      const refs = indexes.map(i=>api.ref(invoices[i].number));
      const payment = kind==="RE" ? Array.from({length:6},(_,i)=>satang(data.get("pay"+i))) : [];
      await api.transact(async tx=>{
        const ref = api.ref(number);
        if ((await tx.get(ref)).exists()) throw new Error("เลขเอกสารนี้ถูกใช้แล้ว");
        const rows = [];
        for (const [i, invoiceRef] of refs.entries()) {
          const snap = await tx.get(invoiceRef);
          if (!snap.exists()) throw new Error("ไม่พบ IV ที่เลือก");
          const d = snap.data();
          rows.push({id:d.number, issued:d.kind==="IV", cancelled:!!d.cancelled, customer:d.customerCode, branch:d.branch,
            date:d.date, due:d.due || "", balance:d.balance, billed:!!d.billedBy, billable:d.billable!==false,
            received:kind==="RE"?satang(data.get("receive"+indexes[i])):0});
        }
        let total, net=0, vat=0;
        if (adjustment) {
          validateAdjustmentSource({allowed:api.allowed(),approved:api.adjustmentAllowed(project),reason:data.get("reason"),invoice:rows[0],legacy,note:data.get("note")});
          if (rows.some(r=>r.customer!==customer)) throw new Error("ลูกค้าไม่ตรงกับ IV");
          net=satang(data.get("net")); vat=satang(data.get("vat")); total=net+vat;
          if (!Number.isSafeInteger(total) || total<=0 || (kind==="SR" && rows[0] && total>rows[0].balance)) throw new Error("ตรวจยอดปรับและยอดคงเหลือ");
        } else {
          total=validateInvoiceSelection(kind,rows,customer,branch);
          if (kind==="RE" && payment.reduce((a,b)=>a+b,0)!==total) throw new Error("รายละเอียดรับเงินรวมไม่ตรงกับยอดตัด IV");
        }
        rows.forEach((row,i)=>{
          const change = kind==="BI"?0:kind==="RE"?-row.received:kind==="SR"?-total:total;
          if (!Number.isSafeInteger(row.balance+change)) throw new Error("ยอดค้างเกินขอบเขต");
          tx.update(refs[i],kind==="BI"?{billedBy:number,lastDocument:number}:{balance:row.balance+change,lastDocument:number});
        });
        tx.set(ref,{kind,number,date:data.get("date"),projectId:project.id,customerCode:customer,customer:project.customer || "",branch,
          allocations:Object.fromEntries(rows.map(r=>[r.id,kind==="RE"?r.received:kind==="BI"?r.balance:total])),rows,total,net,vat,payment,legacy,note:data.get("note") || "",reason:data.get("reason") || "",issuedBy:api.actor(),createdAt:api.timestamp()});
      });
      output.textContent = "บันทึก "+number+" แล้ว";
      const print = document.createElement("button");
      print.type = "button";
      print.textContent = "ดูและพิมพ์ " + number;
      print.onclick = async () => {
        try { preview(await api.read(number)); } catch(err) { output.textContent=err.message; }
      };
      output.after(print);
    } catch(err) { output.textContent=err.message; save.disabled=false; }
  };
  dialog.showModal();
}
