function salesDocument(project) {
  const number = String(project.docNumber || project.stages?.SO?.docNumber || project.onlineDocuments?.SO?.number || "").trim();
  const quote = String(project.qtNumber || project.stages?.QT?.docNumber || project.onlineDocuments?.QT?.number || "").trim();
  const prefix = number.toUpperCase().match(/^(STOCK|SO|SN|SX|SS|SF|SD)(?=[0-9_-]|$)/)?.[1];
  return {number, quote, type: prefix || String(project.orderType || "").trim().toUpperCase()};
}

export function renderDepartmentWork(container, navigate, api = {}) {
  const departments = [
    ["ฝ่ายขาย", "业务", [["ทะเบียนลูกค้า","customers"],["ทะเบียนสินค้า","products"],["คำขอใบเสนอราคา","quotereq"],["รายการงาน QT / SO","list"]]],
    ["ฝ่ายผลิต", "生产", [["กระดานงานผลิต / QC","prodboard"],["สินค้าและขั้นตอนผลิต","products"],["เบิกและรับเข้าคลัง","warehouse"]]],
    ["จัดซื้อ / ติดตั้ง", "采购 / 安装", [["ทีมช่างติดตั้ง","installers"],["ผู้รับเหมา / ซัพพลายเออร์","subcontractors"],["เส้นทางงาน","workpath"],["คลังสินค้า","warehouse"]]],
    ["บัญชี", "会计", [["รายการเอกสาร / ใบงาน","list"],["สรุปยอดค้าง","outstanding"],["เงินสดย่อย","petty"]]],
    ["ผู้บริหาร", "管理", [["ภาพรวมงาน","dashboard"],["งานติดตาม","followups"],["ประวัติการทำงาน","activity"]]],
    ["ฝ่ายการเงิน", "财务", [["สรุปยอดค้าง","outstanding"],["เงินสดย่อย","petty"]]],
    ["ฝ่ายออกแบบ", "设计", [["สินค้าและแบบ","products"],["งานติดตาม","followups"]]],
    ["ฝ่ายไอที", "IT", [["คำขอช่วยเหลือ","support"],["ผู้ใช้และสิทธิ์","users"],["ประวัติการทำงาน","activity"]]]
  ];
  const existingEditor = container.querySelector("#modal.department-inline");
  if (existingEditor && !existingEditor.classList.contains("hidden") && !existingEditor.parentElement.hidden) return;
  if (existingEditor) {
    document.body.append(existingEditor);
    existingEditor.classList.remove("department-inline");
    existingEditor.classList.add("hidden");
  }
  container.innerHTML = `<style>
    #tab-qtrriv{width:100%;max-width:none;box-sizing:border-box}
    .department-shell{width:100%;max-width:none;box-sizing:border-box;margin:0;padding:16px;display:grid;grid-template-columns:220px minmax(0,1fr);column-gap:16px;color:#223047}
    .department-shell>h2{grid-column:1/-1;font-size:28px;letter-spacing:-.6px}
    .department-shell>h2 small{font-size:15px;color:#8b96a5;font-weight:400;margin-left:12px}
    .department-shell>p{grid-column:1/-1;margin-bottom:28px}
    .department-shell .department-nav{grid-column:1;grid-row:3/6;display:flex;flex-direction:column;align-self:start;padding:12px;background:#fff;border:1px solid #e5e8ee;border-radius:16px;margin:0;gap:6px;position:sticky;top:24px}
    .department-shell .department-nav button{text-align:left;padding:16px 14px;border:0;font-size:14px;line-height:1.7;color:#617085;border-radius:10px}
    .department-shell .department-nav button[aria-selected=true]{background:#fff0f1;color:#ac1e2c;box-shadow:inset 3px 0 #b51e2c;font-weight:700}
    .department-shell>[data-title]{grid-column:2;margin:0 0 20px;font-size:22px}
    .department-shell .department-links{min-width:0;grid-column:2;align-content:start;gap:18px}
    .department-shell .department-links>button{min-height:134px;position:relative;transition:transform .15s,box-shadow .15s}
    .department-shell .department-links>button:hover{transform:translateY(-3px);box-shadow:0 8px 24px #26324812;border-color:#c59ba1}
    .department-shell .department-links>button:first-child{background:#b51e2c;color:#fff;border-color:#b51e2c}
    .department-shell input,.department-shell select{font:inherit;border:1px solid #dce2e9;border-radius:8px;padding:11px;background:#f8fafc;color:#34435b}
    .department-shell select{margin-left:10px}
    .department-shell .department-links section>button:first-child{border:0;box-shadow:none;padding:8px 0;color:#ac1e2c;font-size:13px;display:block;margin-bottom:16px}
    .department-shell .department-links section>div>button{border-radius:0!important;border-width:0 0 1px!important;box-shadow:none!important;margin:0!important;min-height:68px;background:#fff;font-size:14px}
    .department-shell .department-links section>div>button:hover{background:#fff6f6}
    .department-shell .department-links section>div>button span{font-size:12px}
    @media(max-width:800px){.department-shell{padding:18px;display:block}.department-shell .department-nav{position:static;flex-direction:row;overflow:auto;margin:16px 0}.department-shell .department-nav button{white-space:nowrap}.department-shell select{margin:8px 0}}
    .department-shell h2{margin:0 0 8px}.department-shell p{color:#64748b}
    .department-nav{display:flex;gap:8px;flex-wrap:wrap;margin:24px 0}
    .department-nav button{padding:12px 20px;border:1px solid #d5dae3;border-radius:8px;background:white;cursor:pointer}
    .department-nav button[aria-selected=true]{background:#b51e2c;color:white;border-color:#b51e2c}
    .department-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
    .department-links button{text-align:left;padding:24px;border:1px solid #dce2e9;border-radius:12px;background:white;cursor:pointer;font-size:17px;font-weight:700;box-shadow:0 2px 5px #172a3a08}
    .department-links button span{display:block;font-size:13px;color:#64748b;margin-top:12px;font-weight:400}
    .department-shell .express-sales-menu button[aria-pressed="true"]{background:#b51e2c!important;color:#fff!important;border:1px solid #b51e2c!important;box-shadow:inset 0 -3px 0 #80131d;font-weight:700}
    .express-sales-menu{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:4px;border-bottom:1px solid #929aa4;padding-bottom:8px;margin-bottom:14px}
    .department-shell .express-sales-menu button{flex:0 0 auto;white-space:nowrap;min-height:0;padding:7px 16px;border:1px solid #a6aab0;border-radius:2px;background:#eee;font-size:13px;box-shadow:none}
    .department-links>section{min-width:0}.express-register{overflow:auto;min-height:420px;background:repeating-linear-gradient(#fff 0 31px,#e5e8eb 31px 32px)}
    .express-document-table{width:100%;border-collapse:collapse;background:white;font-size:13px}
    .express-document-table th{background:#eee0c9;text-align:left;font-weight:600}
    .express-document-table th,.express-document-table td{border:1px solid #c3c7cc;padding:7px 10px;white-space:nowrap}
    .express-document-table tbody tr:nth-child(even){background:#f6f8fa}
    .express-document-table tbody tr:hover{background:#fff0c5}
    .department-shell .express-document-table button{min-height:0;padding:4px 10px;font-size:12px;border-radius:2px;box-shadow:none}
  </style><section class="department-shell"><h2>🗂 งานแต่ละฝ่าย <small>部门工作</small></h2>
  <p>เลือกฝ่าย แล้วเปิดส่วนงานที่ต้องการ</p><div class="department-nav" role="tablist" aria-label="เลือกฝ่าย"></div>
  <h3 data-title></h3><div class="department-links"></div></section>`;
  const nav = container.querySelector(".department-nav"), links = container.querySelector(".department-links");
  let selected = api.initialDepartment || 0;
  function select(index) {
    selected=index;
    api.selectDepartment?.(index);
    nav.querySelectorAll("button").forEach((button,i)=>button.setAttribute("aria-selected",String(i===index)));
    container.querySelector("[data-title]").textContent=departments[index][0];
    const mountedEditor = links.querySelector("#modal.department-inline");
    if (mountedEditor) {
      document.body.append(mountedEditor);
      mountedEditor.classList.remove("department-inline");
      mountedEditor.classList.add("hidden");
    }
    links.replaceChildren();
    if (api.jobs) {
      const work = document.createElement("button");
      work.type="button"; work.textContent="เปิดรายการงานของฝ่ายนี้";
      work.onclick=()=>renderJobs(index); links.append(work);
    }
    if (api.jobs) { renderJobs(index); return; }
    departments[index][2].filter(([, target]) => !api.canSee || api.canSee(target)).forEach(([label,target])=>{
      const button=document.createElement("button");
      button.type="button"; button.textContent=label;
      const hint=document.createElement("span"); hint.textContent="เปิดส่วนงาน →";button.append(hint);
      button.onclick=()=>navigate(target);links.append(button);
    });
  }
  function renderJobs(index) {
    links.replaceChildren();
    const wrap=document.createElement("section");
    wrap.style.cssText="grid-column:1/-1;background:white;padding:20px;border-radius:12px";
    let page = 0;
    let mine = index === 0;
    const scope = document.createElement("button");
    scope.type = "button";
    scope.onclick = () => { mine = !mine; resetPage(); };
    const search=document.createElement("input");
    const status=document.createElement("select");
    [["active","งานกำลังดำเนินการ"],["closed","งานปิดแล้ว"],["all","งานทั้งหมด"]].forEach(([value,label])=>{
      const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);
    });
    search.placeholder="ค้นหาเลขเอกสาร / รหัสหรือชื่อลูกค้า / สาขา";
    search.style.cssText="padding:12px;width:min(500px,90%);margin-bottom:16px";
    const documentType=document.createElement("select");
    documentType.setAttribute("aria-label","ประเภทเอกสารขาย");
    [["all","เอกสารขายทั้งหมด"],["QT","ใบเสนอราคา QT"],["SO","ใบสั่งขาย SO"],["SX","SX"],["SS","SS"],["SF","SF"],["SD","SD"],["Stock","งานสต๊อก"]].forEach(([value,label])=>{
      const option=document.createElement("option");option.value=value;option.textContent=label;documentType.append(option);
    });
    const editorHost = document.createElement("section");
    editorHost.id = "department-inline-host";
    editorHost.style.cssText = "grid-column:1/-1;min-width:0";
    let selectedJob = null;
    let selectedSection = "qt";
    const sectionButtons = [];
    const showEditor = () => {
      editorHost.hidden = false;
      result.hidden = true; scope.hidden = true;
      search.hidden = true;
      status.hidden = true;
      documentType.hidden = true;
    };
    const showRegister = () => {
      const chooser = wrap.querySelector('[aria-label="เลือกประเภทใบงานใหม่"]');
      if (chooser) chooser.hidden = true;
      editorHost.hidden = true;
      result.hidden = false; scope.hidden = false;
      search.hidden = false;
      status.hidden = false;
      documentType.hidden = index !== 0;
      sectionButtons.forEach(([,button])=>button.setAttribute("aria-pressed","false"));
    };
    function openWork(id, key, type) {
      if (index !== 0) return api.open(id,index,key,type);
      api.open(id,index,key,type);
      if (editorHost.querySelector("#modal.department-inline:not(.hidden)")) {
        showEditor();
        editorHost.scrollIntoView({block:"start"});
      } else {
        showRegister();
      }
    }
    editorHost.hidden = true;
    const result=document.createElement("div");
    result.className="express-register";
    {
      const menu=document.createElement("div");
      menu.className="express-sales-menu";
      menu.addEventListener("click", event => {
        const active = event.target.closest("button");
        if (!active || !menu.contains(active)) return;
        for (const button of menu.querySelectorAll("button")) {
          button.setAttribute("aria-pressed", String(button === active));
        }
      });
      departments[index][2].filter(([,target])=>!api.canSee || api.canSee(target)).forEach(([label,target])=>{
        const button=document.createElement("button");
        button.type="button";button.textContent=label;button.onclick=()=>{
          if (index === 0 && target === "list") { mine=false; status.value="all"; showRegister(); resetPage(); }
          else navigate(target);
        };menu.append(button);
      });
      if (index === 0 && api.canCreate?.()) {
        const create=document.createElement("button");
        create.type="button";create.textContent="สร้างใบเสนอราคา QT";
        create.dataset.createOrder = "true";
        const createType = documentType.cloneNode(true);
        createType.remove(0);
        createType.setAttribute("aria-label","เลือกประเภทใบงานใหม่");
        createType.hidden = true;
        const openDraft = () => {
          const type = createType.value === "QT" ? "SO" : createType.value;
          selectedJob = null;
          openWork(null,createType.value === "QT" ? "qt" : "so",type);
        };
        createType.onchange = openDraft;
        create.onclick = () => {
          const current = editorHost.querySelector("#modal.department-inline:not(.hidden) #f-order-type");
          createType.hidden = false;
          if (!selectedJob && current) openWork(null,current.value === "SO" ? "qt" : "so");
          else openDraft();
        };
        wrap.append(createType);
        menu.prepend(create);
      }
      if (index === 0 && api.canSeePrices?.() && api.canSee("list")) {
        const history=document.createElement("details");
        const summary=document.createElement("summary");
        summary.textContent="ประวัติราคาตามลูกค้า";
        const selectCustomer=document.createElement("select");
        selectCustomer.setAttribute("aria-label","เลือกลูกค้าเพื่อดูประวัติราคา");
        selectCustomer.add(new Option("เลือกลูกค้า",""));
        const grouped=new Map();
        for (const project of api.jobs(index,"all")) {
          const key=project.customerCode || project.customer;
          if (!key || !project.qtItems?.length) continue;
          if (!grouped.has(key)) {
            grouped.set(key,[]);
            selectCustomer.add(new Option([project.customerCode,project.customer].filter(Boolean).join(" · "),key));
          }
          grouped.get(key).push(project);
        }
        const prices=document.createElement("table");
        prices.className="express-document-table";
        selectCustomer.onchange=()=>{
          prices.replaceChildren();
          const header=prices.createTHead().insertRow();
          for (const label of ["เอกสารอ้างอิง","สาขา","รายการ","จำนวน","ราคาต่อหน่วย"]) {
            const th=document.createElement("th");th.textContent=label;header.append(th);
          }
          const rows=prices.createTBody();
          for (const project of grouped.get(selectCustomer.value) || []) {
            for (const item of project.qtItems) {
              const row=rows.insertRow();
              for (const value of [project.qtNumber || project.docNumber,project.branch,item.desc,item.qty,item.price]) {
                row.insertCell().textContent=value ?? "—";
              }
            }
          }
        };
        history.append(summary,selectCustomer,prices);
        wrap.append(history);
      }
      wrap.append(menu);
      if (index === 0) {
        const sections = menu;
        for (const [key,label] of [["qt","ลูกค้าและใบเสนอราคา"],["so","ใบสั่งขายและส่งต่องาน"],["rush","ขออนุมัติงานด่วน"],["stages","ติดตามเอกสารบัญชี"],["common","ข้อมูลใบงานและเอกสารแนบ"]]) {
          const button = document.createElement("button");
          button.type = "button";button.textContent = label;
          button.setAttribute("aria-pressed","false");
          button.onclick = () => {
            selectedSection = key;
            if (key === "qt") {
              mine=true;status.value="active";showRegister();resetPage();
              return;
            }
            sectionButtons.forEach(([otherKey,other])=>other.setAttribute("aria-pressed",String(otherKey === key)));
            if (selectedJob || api.canCreate?.()) openWork(selectedJob,key);
            else {
              showRegister();
              editorHost.hidden = false;
              editorHost.textContent = "เลือกใบงานจากตารางเพื่อเปิดหัวข้อนี้";
            }
          };
          sectionButtons.push([key,button]);sections.append(button);
        }
        const trailingLabels = new Set(["ทะเบียนลูกค้า", "ทะเบียนสินค้า", "คำขอใบเสนอราคา", "รายการงาน QT / SO"]);
        for (const button of [...menu.children]) {
          if (trailingLabels.has(button.textContent)) menu.append(button);
        }
        const hint = document.createElement("p");
        hint.textContent = "เลือกหัวข้อเพื่อเปิดฟอร์ม หรือเลือกใบงานจากตารางเพื่อทำรายการต่อ";
        wrap.append(hint,editorHost);
        const registerButton = [...menu.children].find(button => button.textContent === "ลูกค้าและใบเสนอราคา");
        registerButton?.setAttribute("aria-pressed", "true");
      }
    }
    if (index === 0) wrap.append(scope);
    wrap.append(search,status);
    if (index === 0) wrap.append(documentType);
    wrap.append(result);links.append(wrap);
    function paint() {
      result.replaceChildren();
      const query=search.value.trim().toLowerCase();
      const jobs = api.jobs(index,status.value).filter(p => {
        if (mine && api.isMine && !api.isMine(p)) return false;
        const {number, quote, type} = salesDocument(p);
        const filter = documentType.value.toUpperCase();
        if (index === 0 && filter !== "ALL") {
          if (filter === "QT" ? !quote : !number || type !== filter) return false;
        }
        return [number, quote, p.customerCode, p.customer, p.branch].join(" ").toLowerCase().includes(query);
      });
      const pageSize = 25;
      page = Math.min(page, Math.max(0, Math.ceil(jobs.length / pageSize) - 1));
      const start = page * pageSize;
      scope.textContent = mine ? "งานของฉัน · ดูทั้งฝ่ายขาย" : "ทั้งฝ่ายขาย · ดูงานของฉัน";
      const count=document.createElement("p");
      count.textContent = jobs.length ? "แสดง " + (start+1) + "–" + Math.min(start+pageSize,jobs.length) + " จากทั้งหมด " + jobs.length + " ใบ" : "0 ใบ";
      result.append(count);
      const table=document.createElement("table");
      table.className="express-document-table";
      const head=table.createTHead().insertRow();
      ["เลขที่เอกสาร","เลข QT","ลูกค้า","สาขา","สถานะ",""].forEach(label=>{
        const th=document.createElement("th");th.textContent=label;head.append(th);
      });
      const tbody=table.createTBody();
      jobs.slice(start,start+pageSize).forEach(p=>{
        const row=tbody.insertRow();
        const {number, quote} = salesDocument(p);
        [number || "—",quote || "—",p.customer || "—",p.branch || "—",api.status?.(p) || p.currentStage || "—"].forEach(value=>{
          row.insertCell().textContent=value;
        });
        const open=document.createElement("button");
        open.type="button";open.textContent="เปิดเอกสาร";open.onclick=()=>{ selectedJob = p.id; openWork(p.id,index === 0 ? selectedSection : undefined); };
        row.insertCell().append(open);
      });
      result.append(table);
      if (jobs.length > pageSize) {
        for (const [label,step,disabled] of [["ก่อนหน้า",-1,page===0],["ถัดไป",1,start+pageSize>=jobs.length]]) {
          const button=document.createElement("button");
          button.type="button";button.textContent=label;button.disabled=disabled;
          button.onclick=()=>{page+=step;paint();};result.append(button);
        }
      }
      if (!jobs.length) { const empty=document.createElement("p");empty.textContent="ไม่พบงานที่ตรงกับตัวกรอง";result.append(empty); }
    }
    function resetPage() { page = 0; paint(); }
    search.oninput=resetPage;status.onchange=resetPage;documentType.onchange=resetPage;
    paint();
  }
  function detail(p,index,back) {
    links.replaceChildren();
    const panel=document.createElement("section");
    panel.style.cssText="grid-column:1/-1;background:white;border-radius:12px;padding:24px";
    const backButton=document.createElement("button");backButton.type="button";backButton.textContent="← รายการงาน";backButton.onclick=back;
    const title=document.createElement("h3");title.textContent=(p.docNumber || p.qtNumber || "ร่าง")+" · "+(p.customer || "");
    const branch=document.createElement("p");branch.textContent="สาขา "+(p.branch || "—")+" · ผู้ดูแล "+(p.primaryOwner || "—");
    panel.append(backButton,title,branch);
    const fields = index===0 ? [["QT",p.qtNumber],["SO",p.docNumber],["สถานะ",api.status?.(p)]]
      : index===1 ? [["รับผลิต",p.productionReceived?"รับแล้ว":"รอรับ"],["ผลิตเสร็จ",p.productionDone?"เสร็จแล้ว":"กำลังดำเนินการ"],["รายละเอียดผลิต",p.prodNote]]
      : index===2 ? [["ช่าง",p.installerName],["ติดตั้ง",p.stages?.STEP?.installApproved?"เสร็จแล้ว":"รอดำเนินการ"],["วันนัด",p.installDate]]
      : index===3 ? [["บัญชีรับเรื่อง",p.billingAccepted?"รับแล้ว":"รอรับเรื่อง"],["IV",p.stages?.IV?.docNumber],["BI",p.stages?.BI?.docNumber],["RE",p.stages?.PAID?.docNumber]]
      : [["สถานะ",api.status?.(p)],["SO",p.docNumber],["IV",p.stages?.IV?.docNumber],["BI",p.stages?.BI?.docNumber],["RE",p.stages?.PAID?.docNumber]];
    fields.forEach(([label,value])=>{const line=document.createElement("p");line.textContent=label+" · "+(value || "—");panel.append(line);});
    if (index===0 || index===1) {
      const table=document.createElement("table");table.style.width="100%";
      const head=document.createElement("tr");
      ["รายการ","ขนาด","จำนวน","หน่วย"].forEach(label=>{const th=document.createElement("th");th.textContent=label;head.append(th);});table.append(head);
      (p.qtItems || []).forEach(item=>{const row=document.createElement("tr");[item.desc,item.size,item.qty,item.unit].forEach(value=>{const cell=document.createElement("td");cell.textContent=String(value ?? "—");row.append(cell);});table.append(row);});
      panel.append(table);
    }
    const edit=document.createElement("button");edit.type="button";edit.textContent="ทำงานในหน้า"+departments[index][0];
    edit.onclick=()=>api.open(p.id,index);panel.append(edit);
    const all=document.createElement("button");all.type="button";all.textContent="เปิดรายละเอียดงานทั้งหมด";
    all.onclick=()=>api.open(p.id,4);panel.append(all);
    links.append(panel);
  }
  departments.forEach(([label,zh],index)=>{
    const button=document.createElement("button");button.type="button";button.setAttribute("role","tab");
    button.textContent=label+" · "+zh;button.onclick=()=>select(index);nav.append(button);
  });
  select(selected);
}
