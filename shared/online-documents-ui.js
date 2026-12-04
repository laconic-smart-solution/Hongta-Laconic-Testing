import { quoteTotals, validateNumberConfig, nextDocumentNumber, projectNumbers, issueDocumentPatch, documentHTML } from "./online-documents.js?v=4";
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = v => (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round2 = v => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
// 公司抬头兜底(未配号时也能显示) — 真实公司资料
const FALLBACK_CO = { name: "บริษัท หงต๋า อินทีเรีย จำกัด", address: "เลขที่ 981/81-82 ถนนบางขุนเทียน-ชายทะเล แขวงแสมดำ เขตบางขุนเทียน กรุงเทพมหานคร 10150 · โทร (02)416 3839", taxId: "0105542063607" };
// 💬 泰文大写金额(ตัวหนังสือบาท) — 预览纸上实时显示
function thaiBahtUI(amount) {
  amount = Math.round((Number(amount) || 0) * 100) / 100;
  const baht = Math.floor(amount), satang = Math.round((amount - baht) * 100);
  const num = ["", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"], unit = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];
  const readGroup = s => { let out = ""; const len = s.length; for (let i = 0; i < len; i++) { const d = +s[i], pos = len - 1 - i; if (d === 0) continue; if (pos === 0 && d === 1 && len > 1) out += "เอ็ด"; else if (pos === 1 && d === 2) out += "ยี่" + unit[1]; else if (pos === 1 && d === 1) out += unit[1]; else out += num[d] + unit[pos]; } return out; };
  const readNum = nStr => { if (nStr === "0" || nStr === "") return "ศูนย์"; const groups = []; let s = nStr; while (s.length > 6) { groups.unshift(s.slice(-6)); s = s.slice(0, -6); } groups.unshift(s); let res = ""; for (let i = 0; i < groups.length; i++) { const g = readGroup(groups[i]); if (g) { res += g; if (i < groups.length - 1) res += "ล้าน"; } else if (res && i < groups.length - 1) res += "ล้าน"; } return res || "ศูนย์"; };
  let t = readNum(String(baht)) + "บาท";
  t += satang === 0 ? "ถ้วน" : (readNum(String(satang)) + "สตางค์");
  return t;
}
// 📄 所见即所得「报价单纸」样式(注入一次)
function ensurePaperStyle() {
  if (document.getElementById("od-paper-css")) return;
  const st = document.createElement("style"); st.id = "od-paper-css";
  st.textContent = `
  #online-doc-modal .od-box{background:#fff;border-radius:14px;max-width:1000px;padding:18px 20px;margin:0 auto;color:#0f172a}
  #online-doc-modal .od-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:4px}
  #online-doc-modal .od-head h2{font-size:18px;margin:0}
  #online-doc-modal .od-sub{font-size:11.5px;color:#64748b;margin:2px 0 0;line-height:1.5}
  #online-doc-modal #od-close{height:34px;padding:0 14px;border:1px solid #cbd5e1;border-radius:7px;background:#f8fafc;cursor:pointer;font-weight:700}
  #online-doc-modal .od-paper{background:#fff;border:1px solid #9aa4ae;box-shadow:0 2px 10px #00000014;padding:20px 22px;margin:8px 0}
  #online-doc-modal .od-ph{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #333;padding-bottom:8px;margin-bottom:10px}
  #online-doc-modal .od-co-name{font-size:18px;font-weight:800;letter-spacing:.3px}
  #online-doc-modal .od-co-sub{font-size:11px;color:#444;line-height:1.5;margin-top:2px}
  #online-doc-modal .od-title{text-align:right;font-size:20px;font-weight:800;white-space:nowrap}
  #online-doc-modal .od-title span{display:block;font-size:12px;font-weight:700;color:#666}
  #online-doc-modal .od-info{display:grid;grid-template-columns:1.45fr 1fr;gap:14px;margin-bottom:10px;font-size:12.5px}
  #online-doc-modal .od-info .lb{display:inline-block;min-width:76px;color:#555;font-weight:700}
  #online-doc-modal .od-info .r{margin:3px 0;line-height:1.5}
  #online-doc-modal .od-meta{border-left:1px solid #cbd5e1;padding-left:14px}
  #online-doc-modal .od-meta input{font:inherit;border:none;border-bottom:1px dashed #9aa4ae;padding:1px 3px;background:#fcfdff;width:130px}
  #online-doc-modal .od-cust input{font:inherit;border:none;border-bottom:1px dashed #9aa4ae;padding:1px 3px;background:#fcfdff;width:150px;max-width:100%}
  #online-doc-modal .od-cust input:disabled,#online-doc-modal .od-meta input:disabled{background:transparent;border-bottom:1px solid transparent;color:#0f172a;font-weight:700}
  #online-doc-modal #od-customer-name{color:#0f172a}
  #online-doc-modal table.od-items{width:100%;border-collapse:collapse;font-size:12.5px;table-layout:fixed}
  #online-doc-modal .od-items th,#online-doc-modal .od-items td{border:1px solid #565656;padding:4px 6px;vertical-align:top;word-wrap:break-word}
  #online-doc-modal .od-items th{background:#f1f5f9;text-align:center;font-size:11px;line-height:1.25}
  #online-doc-modal .od-items th small{color:#64748b;font-weight:600}
  #online-doc-modal .od-items td input,#online-doc-modal .od-items td textarea{font:inherit;border:none;width:100%;background:transparent;padding:1px 2px}
  #online-doc-modal .od-items td input:focus,#online-doc-modal .od-items td textarea:focus{outline:2px solid #5eead4;background:#f0fdfa}
  #online-doc-modal tbody.od-rows{counter-reset:odrow}
  #online-doc-modal tbody.od-rows>tr{counter-increment:odrow}
  #online-doc-modal tbody.od-rows>tr>td.od-no{text-align:center;color:#777}
  #online-doc-modal tbody.od-rows>tr>td.od-no::before{content:counter(odrow)}
  #online-doc-modal .od-size{font-size:11.5px;color:#475569;border-top:1px dotted #e2e8f0!important;margin-top:2px}
  #online-doc-modal .od-note{font-size:11.5px;color:#9a3412;background:#fffdf5;border-top:1px dotted #cbd5e1!important;margin-top:3px;resize:none;overflow:hidden;line-height:1.4;min-height:20px}
  #online-doc-modal .od-note::placeholder{color:#cbd5e1}
  #online-doc-modal td.od-n input{text-align:right}
  #online-doc-modal td.od-amt{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  #online-doc-modal .od-delbtn{border:none;background:#fee2e2;color:#b91c1c;border-radius:5px;cursor:pointer;font-weight:800;padding:2px 7px}
  #online-doc-modal .od-dimg{margin-top:3px;text-align:center}
  #online-doc-modal .od-foot{display:grid;grid-template-columns:1fr 300px;margin-top:0;border:1px solid #565656;border-top:none}
  #online-doc-modal .od-words{padding:8px 10px;font-size:12px;color:#333;border-right:1px solid #565656;display:flex;align-items:flex-end;font-style:italic}
  #online-doc-modal .od-tot .tr{display:flex;justify-content:space-between;gap:8px;padding:4px 10px;border-bottom:1px solid #cbd5e1;font-size:12.5px}
  #online-doc-modal .od-tot .tr:last-child{border-bottom:none}
  #online-doc-modal .od-tot .tr.grand{font-weight:800;background:#f0fdfa;font-size:13.5px}
  #online-doc-modal .od-tot input{font:inherit;width:98px;text-align:right;border:1px solid #cbd5e1;border-radius:5px;padding:1px 4px}
  #online-doc-modal .od-tot .tr span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
  #online-doc-modal .od-terms-row{margin-top:10px;font-size:12px}
  #online-doc-modal .od-terms-row label{display:block;color:#555;font-weight:700;margin-bottom:2px}
  #online-doc-modal .od-terms-row input{width:100%;padding:6px;border:1px solid #cbd5e1;border-radius:5px;font:inherit}
  #online-doc-modal .od-sign{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px;font-size:12px;color:#333;text-align:center;line-height:1.9}
  #online-doc-modal .od-ops{margin-top:14px;padding-top:10px}
  #online-doc-modal .od-ops button{margin:3px 5px 3px 0;padding:8px 12px;border:1px solid #94a3b8;border-radius:7px;background:#f8fafc;cursor:pointer;font:inherit}
  #online-doc-modal .od-ops #od-apply{background:#0f766e;color:#fff;border-color:#0f766e;font-weight:700}
  #online-doc-modal .od-ops #od-issue-qt,#online-doc-modal .od-ops #od-issue-so{background:#1d4ed8;color:#fff;border-color:#1d4ed8;font-weight:700}
  @media screen and (min-width:701px){
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-paper{background:#fff;padding:8px;border:1px solid #9aa4ae;box-shadow:none}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-info{grid-template-columns:1fr 1fr;padding:8px;border:1px solid #cbd5e1}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-info input{background:white;border:1px solid #999;border-radius:0}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-items{background:white}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-items th{background:#f1f5f9}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-items td{border-color:#c3c3c3}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-items::after{content:"";display:table-caption;caption-side:bottom;height:clamp(80px,18vh,170px);background:repeating-linear-gradient(white 0 21px,#ddd 21px 22px);border:1px solid #aaa;border-top:0}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-foot{background:#fff;grid-template-columns:1fr 270px}
    body:has(#modal.department-editor.department-sales) #online-doc-modal .od-sign{display:none}
  }
  @media(max-width:700px){#online-doc-modal .od-info{grid-template-columns:1fr}#online-doc-modal .od-meta{border-left:none;padding-left:0;border-top:1px solid #cbd5e1;padding-top:6px}#online-doc-modal .od-foot{grid-template-columns:1fr}#online-doc-modal .od-words{border-right:none;border-bottom:1px solid #565656}}
  `;
  document.head.appendChild(st);
}

// Dependencies supplied by app.js keep the existing permission/approval logic authoritative.
export function installOnlineDocuments(api) {
  let busy = false, overlay, preview;
  const status = text => { const el = document.getElementById("od-status"); if (el) el.textContent = text; };
  const run = async task => {
    if (busy) return;
    busy = true;
    if (overlay) overlay.querySelectorAll("button").forEach(b => b.disabled = true);
    try { await task(); } catch (e) { status(e.message || "ดำเนินการไม่สำเร็จ"); api.error(e); }
    finally { busy = false; if (overlay) overlay.querySelectorAll("button").forEach(b => b.disabled = false); }
  };
  const close = () => { if (!busy && overlay) overlay.hidden = true; };
  const print = (snapshot, draft) => {
    if (!api.canPrint() || (snapshot.kind === "QT" && !api.canSeeAmount())) throw new Error("ไม่มีสิทธิ์พิมพ์หรือดูราคา");
    if (!preview) {
      preview = document.createElement("div"); preview.id = "online-document-preview";
      preview.setAttribute("role", "dialog"); preview.setAttribute("aria-label", "ตัวอย่างก่อนพิมพ์เอกสาร");
      preview.style.cssText = "position:fixed;inset:0;z-index:16000;padding:12px;background:#0f172a";
      preview.innerHTML = '<button type="button" style="height:36px;margin-bottom:8px">กลับไปใบงาน</button><iframe title="เอกสาร QT / SO สำหรับพิมพ์" sandbox="allow-scripts allow-modals" style="width:100%;height:calc(100% - 48px);border:0;background:white"></iframe>';
      preview.querySelector("button").onclick = () => { preview.hidden = true; };
      document.body.appendChild(preview);
    }
    const frame = preview.querySelector("iframe").cloneNode(false);
    frame.srcdoc = documentHTML(snapshot, draft);
    preview.querySelector("iframe").replaceWith(frame);
    preview.hidden = false;
  };
  const savedProject = () => {
    const p = api.project();
    if (!p?.id) throw new Error("กรอกข้อมูลแล้วกดบันทึกใบงานก่อน จากนั้นเปิดใบเดิมเพื่อออกเลข");
    if (!api.isSaved(p)) throw new Error("มีข้อมูลแก้ไขค้างอยู่ กรุณาปิดหน้าต่างนี้และบันทึกใบงานก่อน");
    if (JSON.stringify(quoteTotals(readItems(), document.getElementById("od-discount").value)) !== JSON.stringify(quoteTotals(p.qtItems, p.qtDiscount || 0))
      || document.getElementById("od-terms").value !== (p.onlineTerms || "") || document.getElementById("od-validity").value !== (p.onlineValidity || "")) throw new Error("รายการในหน้าต่างนี้ยังไม่บันทึก กดนำรายการเข้าฟอร์มแล้วบันทึกใบงานก่อน");
    return p;
  };
  const input = (id, label, value, type = "text") => `<label style="display:block;margin:10px 0">${label}<input id="${id}" type="${type}" value="${esc(value)}" style="display:block;width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:5px" /></label>`;
  const readItems = () => [...overlay.querySelectorAll("[data-od-row]")].map(row => Object.fromEntries([...row.querySelectorAll("input[data-key],textarea[data-key]")].map(el => [el.dataset.key, el.value])));
  // 📄 所见即所得「纸张行」: รหัส+设计图 / 明细(描述→尺寸→备注竖排) / 数量 / 单位 / 单价 / 金额 / 删
  const itemRow = item => `<tr data-od-row>
    <td class="od-no"></td>
    <td><input aria-label="code" data-key="code" value="${esc(item.code)}" placeholder="รหัส·编号" autocomplete="off"><div class="od-dimg"></div></td>
    <td><input aria-label="desc" data-key="desc" value="${esc(item.desc)}" placeholder="รายละเอียด·明细" autocomplete="off"><input aria-label="size" class="od-size" data-key="size" value="${esc(item.size)}" placeholder="ขนาด·尺寸 (ถ้ามี)" autocomplete="off"><textarea aria-label="note" class="od-note" data-key="note" rows="1" placeholder="📝 หมายเหตุ·备注 (ชื่อลูกค้า/รายละเอียด)">${esc(item.note)}</textarea></td>
    <td class="od-n"><input aria-label="qty" data-key="qty" value="${esc(item.qty)}" inputmode="decimal"></td>
    <td><input aria-label="unit" data-key="unit" value="${esc(item.unit)}" style="text-align:center"></td>
    <td class="od-n"><input aria-label="price" data-key="price" value="${esc(item.price)}" inputmode="decimal"></td>
    <td class="od-amt" data-amt>0.00</td>
    <td style="text-align:center"><button type="button" class="od-delbtn" title="ลบ·删行">✕</button></td>
  </tr>`;
  // 📇 产品号自动跳 (A-2 อั้ง→เจสซี่ 2026-11-30): พิมพ์ชื่อ/รหัสสินค้า → ดึงจากคลังสินค้า(api.products) → เลือกแล้วเติม รหัส+ชื่อ ให้อัตโนมัติ
  const prodPop = document.createElement("div");
  prodPop.id = "od-prodpop";
  prodPop.style.cssText = "position:fixed;z-index:17000;display:none;background:#fff;border:1.5px solid #0f766e;border-radius:9px;box-shadow:0 8px 28px rgba(15,23,42,.27);max-height:280px;overflow:auto;font-size:12.5px";
  document.body.appendChild(prodPop);
  let prodPopInput = null;
  const prodNorm = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const prodPopHide = () => { prodPop.style.display = "none"; prodPopInput = null; };
  const prodPopShow = inputEl => {
    if (typeof api.products !== "function") return;
    prodPopInput = inputEl;
    const list = api.products() || [];
    const q = prodNorm(inputEl.value), toks = q.split(" ").filter(Boolean);
    const m = !toks.length ? list.slice(0, 30) : list.filter(x => { const h = prodNorm((x.name || "") + " " + (x.code || "") + " " + (x.thaiName || "")); return toks.every(t => h.includes(t)); }).slice(0, 50);
    prodPop.innerHTML = m.length
      ? m.map(x => { const tid = prodThumbId(x); return `<div class="od-pi" data-c="${esc(x.code || "")}" data-n="${esc(x.thaiName || x.name || "")}" style="display:flex;gap:9px;align-items:center;padding:6px 10px;cursor:pointer;border-bottom:1px solid #f1f5f9">${tid ? `<img src="https://drive.google.com/thumbnail?id=${esc(tid)}&sz=w80" style="width:36px;height:27px;object-fit:cover;border-radius:4px;border:1px solid #e2e8f0;flex:none" onerror="this.style.visibility='hidden'" />` : `<span style="width:36px;flex:none;text-align:center;color:#d1d5db;font-size:13px" title="ยังไม่มีแบบ·无设计图">📐</span>`}<b style="color:#0f766e;font-family:monospace;min-width:84px;white-space:nowrap">${esc(x.code || "—")}</b><span style="flex:1">${esc(x.thaiName || x.name || "")}</span></div>`; }).join("")
      : `<div style="padding:10px;color:#94a3b8">ไม่พบสินค้า · 没找到产品 (พิมพ์ชื่อ/รหัส)</div>`;
    const r = inputEl.getBoundingClientRect(), w = Math.min(460, window.innerWidth - 16);
    prodPop.style.width = w + "px";
    prodPop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + "px";
    prodPop.style.top = (r.bottom + 2) + "px";
    prodPop.style.display = "block";
  };
  prodPop.addEventListener("mousedown", e => {
    const it = e.target.closest(".od-pi"); if (!it || !prodPopInput) return; e.preventDefault();
    const row = prodPopInput.closest("[data-od-row]"); if (!row) return;
    [["code", it.dataset.c], ["desc", it.dataset.n]].forEach(([k, v]) => { const el = row.querySelector(`input[data-key="${k}"]`); if (el) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); } });
    updateRowDesignImg(row);
    prodPopHide();
  });
  const prodLookupTarget = t => t && t.closest && t.closest('[data-od-row] input[data-key="desc"], [data-od-row] input[data-key="code"]');
  // 🖼 设计图 (A-2 ①): 按产品号从产品库找 imageUrl → Drive 缩略图, 显示在明细行「产品号」格下
  const prodByCode = c => { c = String(c || "").trim(); if (!c || typeof api.products !== "function") return null; return (api.products() || []).find(x => String(x.code || "").trim() === c) || null; };
  const prodThumbId = p => p ? (p.imageId || (String(p.imageUrl || "").match(/\/d\/([^/]+)/) || [])[1] || (String(p.imageUrl || "").match(/[?&]id=([^&]+)/) || [])[1] || "") : "";
  const updateRowDesignImg = row => {
    const slot = row && row.querySelector(".od-dimg"); if (!slot) return;
    const p = prodByCode(row.querySelector('input[data-key="code"]') && row.querySelector('input[data-key="code"]').value), id = prodThumbId(p);
    slot.innerHTML = id
      ? `<a href="${esc(p.imageUrl || "")}" target="_blank" rel="noopener" title="แบบสินค้า · 设计图"><img src="https://drive.google.com/thumbnail?id=${esc(id)}&sz=w120" style="max-width:66px;max-height:48px;border-radius:5px;border:1px solid #e2e8f0;display:block;margin:0 auto" onerror="this.onerror=null;this.replaceWith(Object.assign(document.createElement('span'),{textContent:'🖼 แบบ·图',style:'font-size:10px;color:#2563eb'}))" /></a>`
      : (p ? `<span style="font-size:9px;color:#cbd5e1">— ไม่มีแบบ·无 —</span>` : "");
  };
  async function issue(kind) {
    const p = savedProject();
    if (!api.canIssue(kind) || !api.canEdit()) throw new Error("ไม่มีสิทธิ์ออกเอกสารนี้");
    if (kind === "SO") api.checkSo(p);
    if (!document.getElementById("od-confirm-issue")?.checked) throw new Error("ติ๊กยืนยันการใช้เลขจริงก่อนออกเอกสาร");
    const number = (document.getElementById("od-number-" + kind)?.value || "").trim().toUpperCase();   // 📝 #305(aom): ใช้เลขที่ผู้ใช้กรอกเองตาม Express
    if (!new RegExp("^" + kind + "[0-9]+$").test(number)) throw new Error(`กรอกเลขที่ ${kind} ตามเอกสาร เช่น ${kind}6900001`);
    const result = await api.issue(kind, p.id, p, number);
    status(`ออก ${result.number} แล้ว — ใช้เลขเดียวกันใน Express`);
    document.getElementById("od-confirm-issue").checked = false;
    await api.refresh(p.id); // Reload the form so a later save cannot overwrite the issued number.
    const latest = api.project();
    if (kind === "SO" && latest?.onlineDocuments?.SO && api.canPrint()) print(latest.onlineDocuments.SO, false);   // 📝 #305: เปิด SO แล้วพิมพ์ให้เลย
    const numbers = document.getElementById("od-numbers");
    if (numbers && latest) numbers.textContent = `${latest.qtNumber || latest.stages?.QT?.docNumber || "ฉบับร่าง"}`;
  }
  async function settings() {
    if (!api.isAdmin()) throw new Error("เฉพาะผู้ดูแลตั้งเลขเริ่มต้น");
    const cfg = await api.config();
    overlay.querySelector("#od-content").innerHTML = `<h3>ตั้งค่าเลขให้ตรง Express — ยังไม่เปิดใช้จนกดบันทึก</h3><p>ยืนยันเลขล่าสุดจาก Express และ Tracker รวมรายการยกเลิก/จองเลขแล้ว ให้ทุกคนหยุดออกเลขแยกขณะเปลี่ยนระบบ ช่วงใหม่ต้องยืนยันใหม่ ไม่มีการเดารีเซ็ตรายปีหรือเดือน</p>
    ${input("od-company", "ชื่อบริษัท", cfg.company?.name || "")}${input("od-address", "ที่อยู่บริษัท", cfg.company?.address || "")}${input("od-tax", "เลขผู้เสียภาษีบริษัท", cfg.company?.taxId || "")}
    <p style="margin:4px 0 14px"><button type="button" id="od-save-company">บันทึกเฉพาะข้อมูลบริษัท (สำหรับโหมดกรอกเลขเอง) · 只存公司抬头(手填号模式用)</button> <span style="font-size:11.5px;color:#64748b">ไม่ต้องตั้งเลขรันก็ออกเลขเองได้ · 不配号段也能手填出号</span></p>
    ${["QT", "SO"].map(k => `<fieldset><legend>${k}</legend>${input(`od-${k}-prefix`, "คำนำหน้าเต็มตาม Express เช่น QT69 / SO69", cfg[k]?.prefix || "")}${input(`od-${k}-last`, "เลขลำดับล่าสุดที่ใช้แล้ว (5 หลัก ไม่ใช่เลขถัดไป)", cfg[k]?.last ?? "", "number")}${input(`od-${k}-from`, "เริ่มใช้วันที่", cfg[k]?.from || "", "date")}${input(`od-${k}-to`, "สิ้นสุดช่วงเลขวันที่", cfg[k]?.to || "", "date")}</fieldset>`).join("")}
    <label><input type="checkbox" id="od-confirm" /> ยืนยันตรวจเลขจริงและกติกากับผู้รับผิดชอบ Express แล้ว</label><p><button type="button" id="od-save-settings">บันทึกตั้งค่า</button></p>`;
    overlay.querySelector("#od-save-company").onclick = () => run(async () => {   // 📝 #305(aom): 仅存公司抬头, 不配号段
      const val = id => document.getElementById(id).value.trim();
      await api.saveCompany({ name: val("od-company"), address: val("od-address"), taxId: val("od-tax") });
      status("บันทึกข้อมูลบริษัทแล้ว · 公司抬头已存 — ปิดแล้วเปิดใหม่เพื่อกรอกเลขออกเอกสาร");
    });
    overlay.querySelector("#od-save-settings").onclick = () => run(async () => {
      if (!document.getElementById("od-confirm").checked) throw new Error("ต้องยืนยันเลขกับ Express ก่อน");
      const val = id => document.getElementById(id).value.trim();
      const next = { company: { name: val("od-company"), address: val("od-address"), taxId: val("od-tax") } };
      if (!next.company.name || !next.company.address || !/^\d{13}$/.test(next.company.taxId)) throw new Error("กรอกข้อมูลบริษัทและเลขภาษี 13 หลัก");
      for (const kind of ["QT", "SO"]) {
        if (!val(`od-${kind}-last`)) throw new Error("กรอกเลขล่าสุดที่ใช้แล้ว (0 หากยังไม่มี)");
        next[kind] = validateNumberConfig(kind, { prefix: val(`od-${kind}-prefix`), last: Number(val(`od-${kind}-last`)), from: val(`od-${kind}-from`), to: val(`od-${kind}-to`) });
      }
      await api.configure(next); status("บันทึกตั้งค่าแล้ว ปิดแล้วเปิดหน้าต่างนี้ใหม่เพื่อออกเอกสาร");
    });
  }
  window._onlineDocOpen = () => run(async () => {
    if (!api.canSeeAmount() || !api.canEdit()) throw new Error("ต้องมีสิทธิ์ดูราคาและแก้ใบงานนี้");
    const p = api.project() || {};
    ensurePaperStyle();
    const cfg = await api.config().catch(() => ({}));
    const co = (cfg && cfg.company && cfg.company.name) ? cfg.company : FALLBACK_CO;
    const cust = (typeof api.customerOf === "function" ? api.customerOf(p) : null) || {};
    const custName = p.customer || "", custCode = p.customerCode || "", custAddr = cust.address || p.customerAddress || "", custTax = cust.taxId || p.customerTaxId || "", branch = p.branch || "", ref = p.title || "";
    // 📇 #305(aom): 报价单纸上直接选客户 + 手填 QT/SO 号
    const custList = (typeof api.customers === "function" ? api.customers() : []) || [];
    const custOptions = custList.map(c => `<option value="${esc(c.customerCode || c.id)}">${esc(c.name)}</option>`).join("");
    const issued = !!(p.qtApproved || p.onlineDocuments?.QT || p.docNumber || p.stages?.SO?.docNumber);   // 已出号/批准 → 锁客户
    const qtIssued = !!(p.qtNumber || p.onlineDocuments?.QT), soIssued = !!(p.docNumber || p.onlineDocuments?.SO);
    const qtNo = p.qtNumber || p.stages?.QT?.docNumber || "ฉบับร่าง·草稿", soNo = p.docNumber || p.stages?.SO?.docNumber || "ยังไม่เปิด·未开", owner = p.primaryOwner || "";
    const _d = new Date(), dateStr = p.qtDate || `${String(_d.getDate()).padStart(2, "0")}/${String(_d.getMonth() + 1).padStart(2, "0")}/${_d.getFullYear()}`;
    const items = (api.formItems().filter(x => !x.crOnly).length ? api.formItems().filter(x => !x.crOnly) : [{ code: "", desc: "", size: "", qty: 1, unit: "", price: 0, note: "" }]);
    if (!overlay) {
      overlay = document.createElement("div"); overlay.id = "online-doc-modal";
      overlay.style.cssText = "position:fixed;inset:0;z-index:15000;background:#0f172ab3;overflow:auto;padding:24px";
      overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-label", "สร้าง QT และ SO ออนไลน์");
      document.body.appendChild(overlay);
      overlay.addEventListener("input", e => { const el = prodLookupTarget(e.target); if (el) prodPopShow(el); const row = e.target && e.target.closest && e.target.closest("[data-od-row]"); if (row && e.target.dataset && e.target.dataset.key === "code") updateRowDesignImg(row); });
      overlay.addEventListener("focusin", e => { const el = prodLookupTarget(e.target); if (el) prodPopShow(el); });
      overlay.addEventListener("focusout", () => setTimeout(prodPopHide, 180));
      overlay.addEventListener("scroll", prodPopHide, true);
      window.addEventListener("keydown", e => { if (e.key === "Escape") prodPopHide(); });
    }
    overlay.hidden = false;
    overlay.innerHTML = `<div class="od-box">
    <div class="od-head"><div><h2>ใบเสนอราคา / ใบสั่งขาย ออนไลน์ · 网页开单</h2><div class="od-sub">กรอกบนใบ → คำนวณ → ออกเลข → พิมพ์ · เลขเดียวกับ Express (QT→SO→IV→RE อยู่ในระบบ ไม่ต้องอ่านไฟล์ PDF)</div></div><button type="button" id="od-close">ปิด · 关闭</button></div>
    <p id="od-status" role="status" style="color:#b45309;white-space:pre-line;margin:4px 0"></p>
    <div id="od-content">
    <div class="od-paper">
      <div class="od-ph">
        <div><div class="od-co-name">${esc(co.name)}</div><div class="od-co-sub">${esc(co.address)}</div><div class="od-co-sub">เลขประจำตัวผู้เสียภาษี ${esc(co.taxId)}</div></div>
        <div class="od-title">ใบเสนอราคา<span>报价单 · QT</span></div>
      </div>
      <div class="od-info">
        <div class="od-cust">
          <div class="r"><span class="lb">ลูกค้า·客户</span><input id="od-customer" list="od-customers" value="${esc(custCode)}" placeholder="รหัส/พิมพ์ค้นหา·编号" autocomplete="off"${issued ? " disabled" : ""}></div>
          <datalist id="od-customers">${custOptions}</datalist>
          <div class="r"><span class="lb">ชื่อ·名称</span><b id="od-customer-name">${esc(custName || "—")}</b></div>
          <div class="r" id="od-cust-addr-row"${custAddr ? "" : " hidden"}><span class="lb">ที่อยู่·地址</span><span id="od-cust-addr">${esc(custAddr)}</span></div>
          <div class="r" id="od-cust-tax-row"${custTax ? "" : " hidden"}><span class="lb">เลขภาษี·税号</span><span id="od-cust-tax">${esc(custTax)}</span></div>
          <div class="r"><span class="lb">สาขา·分店</span><input id="od-branch" value="${esc(branch)}" placeholder="—"${issued ? " disabled" : ""}></div>
          <div class="r"><span class="lb">อ้างอิง·参考</span>${esc(ref || "—")}</div>
        </div>
        <div class="od-meta">
          <div class="r"><span class="lb">เลขที่ QT·单号</span><input id="od-number-QT" value="${esc(p.qtNumber || p.stages?.QT?.docNumber || "")}" placeholder="QT6900001" autocomplete="off"${qtIssued ? " disabled" : ""}></div>
          <div class="r"><span class="lb">วันที่·日期</span>${esc(dateStr)}</div>
          <div class="r"><span class="lb">ผู้รับผิดชอบ·负责</span>${esc(owner || "—")}</div>
          <div class="r"><span class="lb">ยืนราคา·有效</span><input id="od-validity" value="${esc(p.onlineValidity || "")}" placeholder="เช่น 30 วัน"></div>
          <div class="r"><span class="lb">เลขที่ SO·单号</span><input id="od-number-SO" value="${esc(p.docNumber || p.stages?.SO?.docNumber || "")}" placeholder="SO6900001" autocomplete="off"${soIssued ? " disabled" : ""}></div>
          <div class="r" style="font-size:11px;color:#64748b" id="od-numbers">${esc(qtNo)}</div>
        </div>
      </div>
      <table class="od-items"><thead><tr><th style="width:26px">No.</th><th style="width:92px">รหัส<br><small>编号</small></th><th>รายละเอียด<br><small>明细</small></th><th style="width:56px">จำนวน<br><small>数量</small></th><th style="width:54px">หน่วย<br><small>单位</small></th><th style="width:86px">ราคา/หน่วย<br><small>单价</small></th><th style="width:100px">จำนวนเงิน<br><small>金额</small></th><th style="width:28px"></th></tr></thead><tbody id="od-rows" class="od-rows">${items.map(itemRow).join("")}</tbody></table>
      <div class="od-foot">
        <div class="od-words" id="od-t-words"></div>
        <div class="od-tot">
          <div class="tr"><span>รวมเป็นเงิน·小计</span><span id="od-t-sub">0.00</span></div>
          <div class="tr"><span>หักส่วนลด·减价</span><input id="od-discount" value="${esc(p.qtDiscount || 0)}" inputmode="decimal"></div>
          <div class="tr"><span>ยอดหลังหักส่วนลด·折后</span><span id="od-t-after">0.00</span></div>
          <div class="tr"><span>VAT <span id="od-t-vatrate">7</span>%·增值税</span><span id="od-t-vat">0.00</span></div>
          <div class="tr grand"><span>รวมทั้งสิ้น·总计</span><span id="od-t-total">0.00</span></div>
        </div>
      </div>
      <div class="od-terms-row"><label>เงื่อนไขชำระเงิน / หมายเหตุ · 付款条件/备注</label><input id="od-terms" value="${esc(p.onlineTerms || "")}" placeholder="เช่น ชำระภายใน 30 วัน / มัดจำ 50%"></div>
      <div class="od-sign"><div>______________________<br>ผู้เสนอราคา · 报价人<br>วันที่ ____/____/____</div><div>______________________<br>อนุมัติ / ลูกค้า · 客户确认<br>วันที่ ____/____/____</div></div>
    </div>
    <div class="od-ops">
      <button type="button" id="od-add">+ เพิ่มรายการ · 加一行</button>
      <button type="button" id="od-apply">คำนวณและนำรายการเข้าฟอร์มใบงาน · 计算并带入工单</button>
      <span style="font-size:11.5px;color:#64748b">จากนั้นกดบันทึกใบงานตามปกติ · 之后照常保存工单</span>
      <hr style="margin:10px 0;border:none;border-top:1px dashed #cbd5e1">
      <p style="font-size:11.5px;color:#475569;margin:6px 0">ออกเลข QT หลังบันทึกฉบับร่าง · ส่วน SO ต้องผ่านอนุมัติ QT → ส่งขอเปิด SO → อนุมัติเปิด SO เดิม ไม่ปล่อยผลิตหรือรับเงินอัตโนมัติ</p>
      <p><label style="font-size:12px"><input type="checkbox" id="od-confirm-issue" /> ยืนยันออกเลขจริง จะนำเลขเดียวกันไปลง Express และไม่ใช้เลขซ้ำแม้ยกเลิก</label></p>
      <button type="button" id="od-issue-qt">ออกเลข QT · 出QT号</button>
      <button type="button" id="od-issue-so">เปิด SO จาก QT · 从QT开SO</button>
      <button type="button" id="od-print-qt">พิมพ์ QT · 打印QT</button>
      <button type="button" id="od-print-so">พิมพ์ SO (ไม่มีราคา) · 打印SO</button>
      ${p.docNumber && typeof api.openIV === "function" ? `<button type="button" id="od-iv" style="background:#f0fdf4;border-color:#16a34a;color:#15803d;font-weight:700">${p.stages?.IV?.docNumber ? "ดู IV" : p.soiNumber ? "เปิด IV จาก SOI " + esc(p.soiNumber) : "เปิด SOI จาก SO " + esc(p.docNumber)}</button>` : ""}
      ${api.settlementAllowed?.() ? ["BI","RE","SR","DR"].map(k => `<button type="button" data-settlement="${k}">เปิด ${k}</button>`).join("") : ""}
      ${api.isAdmin() ? '<p><button type="button" id="od-settings">ตั้งค่าเลขเริ่มต้น / บริษัท · 设置起始号/公司</button></p>' : ""}
    </div>
    </div></div>`;
    overlay.querySelector("#od-close").onclick = close;
    // 📇 #305(aom): 在报价单纸上选客户 → 写回工单(需先保存再出号) + 分店就地改 + 去填IV号
    const custInput = overlay.querySelector("#od-customer"), brInput = overlay.querySelector("#od-branch");
    if (custInput) custInput.onchange = () => {
      const rec = ((typeof api.customers === "function" ? api.customers() : []) || []).find(c => String(c.customerCode || c.id) === custInput.value.trim());
      if (!rec) { custInput.value = custCode; status("เลือกรหัสลูกค้าจากรายการ · 请从列表选客户编号"); return; }
      if (typeof api.pickCustomer === "function") api.pickCustomer(rec);
      const hdr = typeof api.customerHeader === "function" ? api.customerHeader() : {};
      const setTxt = (id, v) => { const el = overlay.querySelector(id); if (el) el.textContent = v || ""; };
      setTxt("#od-customer-name", rec.name || hdr.name || "");
      const ad = overlay.querySelector("#od-cust-addr"), adRow = overlay.querySelector("#od-cust-addr-row");
      if (ad) ad.textContent = rec.address || ""; if (adRow) adRow.hidden = !rec.address;
      const tx = overlay.querySelector("#od-cust-tax"), txRow = overlay.querySelector("#od-cust-tax-row");
      if (tx) tx.textContent = rec.taxId || ""; if (txRow) txRow.hidden = !rec.taxId;
      if (brInput) brInput.value = hdr.branch || rec.branch || "";
      status("เลือกลูกค้าแล้ว · 已选客户 — กดปิดและบันทึกใบงานก่อนออกเลข · 请先关闭并保存工单再出号");
    };
    if (brInput) brInput.oninput = () => { if (typeof api.setBranch === "function") api.setBranch(brInput.value); };
    overlay.querySelector("#od-iv")?.addEventListener("click", async () => {
      close();
      try {
        await api.openIV();
      } catch (error) {
        overlay.hidden = false;
        status(error.message || "เปิดเอกสารไม่ได้");
        api.error(error);
      }
    });
    overlay.querySelectorAll("[data-settlement]").forEach(button => {
      button.onclick = () => { close(); api.openSettlement(button.dataset.settlement); };
    });
    const content = overlay.querySelector("#od-content");
    const setT = (sel, txt) => { const el = overlay.querySelector(sel); if (el) el.textContent = txt; };
    const growNote = ta => { if (!ta) return; ta.style.height = "auto"; ta.style.height = (ta.scrollHeight + 2) + "px"; };
    const liveCalc = () => {
      let sub = 0;
      overlay.querySelectorAll("[data-od-row]").forEach(row => {
        const g = k => { const el = row.querySelector(`[data-key="${k}"]`); return el ? el.value : ""; };
        const amt = Math.max(0, (Number(g("qty")) || 0) * (Number(g("price")) || 0));
        const cell = row.querySelector("[data-amt]"); if (cell) cell.textContent = fmt(amt);
        sub += amt;
      });
      const disc = Math.min(sub, Math.max(0, Number(overlay.querySelector("#od-discount")?.value) || 0));
      const after = Math.max(0, sub - disc), noVat = !!p.noVat, vat = noVat ? 0 : round2(after * 0.07), total = round2(after + vat);
      setT("#od-t-sub", fmt(sub)); setT("#od-t-after", fmt(after)); setT("#od-t-vatrate", noVat ? "0" : "7"); setT("#od-t-vat", fmt(vat)); setT("#od-t-total", fmt(total));
      setT("#od-t-words", "(" + thaiBahtUI(total) + ")");
    };
    content.addEventListener("input", e => { if (e.target.classList && e.target.classList.contains("od-note")) growNote(e.target); liveCalc(); });
    content.addEventListener("click", e => { if (e.target.closest(".od-delbtn")) { const r = e.target.closest("[data-od-row]"); if (overlay.querySelectorAll("[data-od-row]").length > 1) r.remove(); else r.querySelectorAll("input,textarea").forEach(i => i.value = ""); liveCalc(); } });
    overlay.querySelector("#od-add").onclick = () => { overlay.querySelector("#od-rows").insertAdjacentHTML("beforeend", itemRow({ code: "", desc: "", size: "", qty: 1, unit: "", price: 0, note: "" })); liveCalc(); };
    overlay.querySelector("#od-apply").onclick = () => run(async () => {
      if (p.qtApproved || p.onlineDocuments?.QT || p.docNumber || p.stages?.SO?.docNumber) throw new Error("เอกสารออกเลข/อนุมัติแล้ว ห้ามแก้ฉบับเดิม ใช้ขั้นตอนแก้ไข QT เดิม");
      const totals = quoteTotals(readItems(), document.getElementById("od-discount").value, false);
      api.apply(totals, document.getElementById("od-terms").value, document.getElementById("od-validity").value);
      status(`รวม ${totals.total.toFixed(2)} บาท นำข้อมูลเข้าฟอร์มแล้ว ปิดหน้านี้และกดบันทึกใบงาน`);
    });
    for (const kind of ["QT", "SO"]) {
      overlay.querySelector(`#od-issue-${kind.toLowerCase()}`).onclick = () => run(() => issue(kind));
      overlay.querySelector(`#od-print-${kind.toLowerCase()}`).onclick = () => {
        try {
          const saved = savedProject(), snapshot = saved.onlineDocuments?.[kind];
          if (!snapshot) throw new Error("ยังไม่มีเอกสารออนไลน์ฉบับนี้ เอกสารเก่าเปิดจากไฟล์แนบตามเดิม");
          print(snapshot, false);
        } catch (e) { status(e.message); }
      };
    }
    overlay.querySelector("#od-settings")?.addEventListener("click", () => run(settings));
    overlay.querySelectorAll("[data-od-row]").forEach(updateRowDesignImg);   // 🖼 初次打开: 已填产品号的行显示设计图
    overlay.querySelectorAll("textarea.od-note").forEach(growNote);          // 📝 撑开已有备注高度
    liveCalc();                                                              // 💰 初次打开即算合计/泰文大写
  });
}

// Firestore operations share one counter doc already protected by existing rules.
// Configure only after Express cutover; legacy/manual writers must stop issuing this series.
export function onlineDocumentStore({ db, doc, getDoc, getDocs, collection, query, where, limit, runTransaction, serverTimestamp, today, actor, canIssue, checkSo, isAdmin, customerOf = () => ({}) }) {
  const cfgRef = () => doc(db, "settings", "onlineDocuments");
  const countRef = () => doc(db, "settings", "counters");
  return {
    async config() { return (await getDoc(cfgRef())).data() || {}; },
    async saveCompany(company) {   // 📝 #305(aom): เก็บเฉพาะข้อมูลบริษัท (โหมดกรอกเลขเอง) ไม่ยุ่งกับการตั้งเลขรัน
      if (!isAdmin()) throw new Error("เฉพาะผู้ดูแลตั้งค่าบริษัท");
      if (!company?.name || !company.address || !/^[0-9]{13}$/.test(company.taxId)) throw new Error("กรอกข้อมูลบริษัทและเลขภาษี 13 หลัก");
      await runTransaction(db, tx => { tx.set(cfgRef(), { company }, { merge: true }); return Promise.resolve(); });
    },
    async configure(next) {
      if (!isAdmin()) throw new Error("ไม่มีสิทธิ์ตั้งค่า");
      const used = (await getDocs(collection(db, "projects"))).docs.flatMap(d => projectNumbers(d.data()));
      for (const kind of ["QT", "SO"]) {
        const cfg = validateNumberConfig(kind, next[kind]);
        const max = used.filter(n => n.startsWith(cfg.prefix) && n.length === cfg.prefix.length + 5).reduce((m, n) => Math.max(m, Number(n.slice(-5))), 0);
        if (cfg.last < max) throw new Error(`${kind} ตั้งต่ำกว่าเลขที่มีใน Tracker (${max}) ไม่ได้`);
      }
      await runTransaction(db, async tx => {
        const snap = await tx.get(countRef()), counts = snap.data() || {};
        for (const kind of ["QT", "SO"]) {
          const key = `online_${next[kind].prefix}`;
          if (next[kind].last < Number(counts[key] || 0)) throw new Error("ตั้งเลขย้อนกลับหรือใช้เลขเดิมซ้ำไม่ได้");
          counts[key] = next[kind].last;
        }
        tx.set(countRef(), counts, { merge: true });
        tx.set(cfgRef(), { ...next, confirmedBy: actor(), confirmedAt: serverTimestamp() });
      });
    },
    async issue(kind, id, expected, manualNumber) {
      const manual = manualNumber !== undefined;   // 📝 #305(aom): 业务手填 Express 单号 → 不配号段也能开(碰发号, owner 已拍板开放)
      if (manual && (!["QT", "SO"].includes(kind) || !new RegExp("^" + kind + "[0-9]+$").test(manualNumber))) throw new Error("เลขเอกสารไม่ถูกต้อง");
      if (!canIssue(kind)) throw new Error("ไม่มีสิทธิ์ออกเลข");
      let floor = 0, priorPrefix = "";
      for (let attempt = 0; attempt < 20; attempt++) {
      const [beforeCfg, beforeCount] = await Promise.all([getDoc(cfgRef()), getDoc(countRef())]);
      const initial = beforeCfg.data(), initialCounts = beforeCount.data() || {};
      if (!manual && !initial?.[kind]) throw new Error("ยังไม่เปิดเลขออนไลน์ ให้ผู้ดูแลยืนยันเลขกับ Express ก่อน");
      if (!manual && priorPrefix !== initial[kind].prefix) { floor = 0; priorPrefix = initial[kind].prefix; }
      const key = manual ? "online_manual_revision" : `online_${initial[kind].prefix}`;
      const next = manual ? { number: manualNumber, sequence: Number(initialCounts[key] || 0) + 1 } : nextDocumentNumber(kind, initial[kind], Math.max(Number(initialCounts[key] || 0), floor), today());
      // Exact indexed reads, including cancelled orders. No full collection scan per document.
      const hits = await Promise.all(["docNumber", "qtNumber", "stages.QT.docNumber", "stages.SO.docNumber"].map(field =>
        getDocs(query(collection(db, "projects"), where(field, "==", next.number), limit(1)))));
      if (hits.some(hit => hit.docs.some(d => !manual || d.id !== id))) { if (manual) throw new Error("เลขเอกสารนี้ถูกใช้แล้ว กรุณาตรวจเลขกับ Express"); floor = next.sequence; continue; }
      try { return await runTransaction(db, async tx => {
        const ref = doc(db, "projects", id);
        const [cfgSnap, counterSnap, projectSnap] = await Promise.all([tx.get(cfgRef()), tx.get(countRef()), tx.get(ref)]);
        if (!projectSnap.exists()) throw new Error("ไม่พบใบงาน");
        const p = { ...projectSnap.data(), id }, cfg = cfgSnap.data();
        const customer = customerOf(p) || {};
        p.customerAddress = customer.address || ""; p.customerTaxId = customer.taxId || "";
        if (!manual && !cfg?.[kind]) throw new Error("ยังไม่เปิดเลขออนไลน์ ให้ผู้ดูแลยืนยันเลขกับ Express ก่อน");
        if (manual && p.onlineDocuments?.[kind] && manualNumber !== p.onlineDocuments[kind].number) throw new Error("ใบนี้ใช้เลขอื่นแล้ว");
        if (p.onlineDocuments?.[kind]) return { number: p.onlineDocuments[kind].number }; // Idempotent double click / lost response.
        if (expected) {
          const view = x => JSON.stringify([x.customer, x.customerCode, x.primaryOwner, x.branch, x.title, x.qtNumber || x.stages?.QT?.docNumber, x.qtAmount, x.qtDiscount, x.noVat, x.onlineTerms, x.onlineValidity, quoteTotals(x.qtItems, x.qtDiscount || 0, x.noVat)]);
          if (view(p) !== view(expected)) throw new Error("มีคนแก้ใบงานระหว่างนี้ กรุณาเปิดใบงานใหม่ตรวจข้อมูลก่อนออกเลข");
        }
        if (kind === "SO") checkSo(p);
        const counts = counterSnap.data() || {};
        // ⚠️ 窄判断: 只看本号段 key(手填模式=online_manual_revision)变没变; settings/counters 是共享文档(还存 payVoucher 等), 不能用整文档 diff 否则会误触发重试
        if (JSON.stringify(cfg) !== JSON.stringify(initial) || Number(counts[key] || 0) !== Number(initialCounts[key] || 0)) {
          const retry = new Error("เลขรันเปลี่ยน กำลังตรวจเลขใหม่"); retry.retryOnlineCounter = true; throw retry;
        }
        const patch = issueDocumentPatch(p, kind, next.number, today(), cfg?.company || FALLBACK_CO, actor());   // 兜底公司抬头: 手填模式没配公司也能打印
        patch.history = [...(p.history || []), { note: `ออก ${kind} ออนไลน์ ${next.number}${kind === "SO" ? " จาก " + patch.onlineDocuments.SO.sourceQt : ""}${manual ? " (กรอกเลขเอง)" : ""} — ใช้เลขเดียวกับ Express`, by: actor(), at: new Date().toISOString() }];
        tx.set(countRef(), { [key]: next.sequence }, { merge: true });
        tx.set(ref, { ...patch, updatedAt: serverTimestamp(), updatedBy: actor() }, { merge: true });
        return { number: next.number };
      }); } catch (e) { if (!e.retryOnlineCounter) throw e; }
      }
      throw new Error("เลขรันเปลี่ยนหลายครั้งหรือชนเลขเดิม กรุณาตรวจเลขล่าสุดแล้วลองใหม่");
    }
  };
}
