export function openDepartmentEditor(modal, sections) {
  const body = modal.querySelector(".modal-body");
  const nav = document.createElement("nav");
  nav.className = "department-sections";
  nav.setAttribute("aria-label", "ส่วนงานของใบนี้");
  body.before(nav);
  modal.classList.toggle("department-sales", modal.querySelector("#modal-title").textContent.includes("ฝ่ายขาย"));

  function show(key) {
    const roots = [...body.querySelectorAll("[data-fold]")].filter(el => el.dataset.fold === key);
    function filter(parent) {
      for (const child of parent.children) {
        const group = child.dataset.fold;
        const selected = roots.includes(child);
        const contains = roots.some(root => child.contains(root));
        const common = key === "common";
        child.classList.toggle("department-filtered", common ? !!group : !selected && !contains);
        if (child.children.length && !selected && (common || contains)) filter(child);
      }
    }
    body.querySelectorAll(".department-filtered").forEach(el => el.classList.remove("department-filtered"));
    filter(body);
    for (const button of nav.children) button.setAttribute("aria-pressed", String(button.dataset.key === key));
    modal.querySelector(".modal-content").scrollTop = 0;
  }

  const available = sections.filter(s => body.querySelector('[data-fold="' + s.key + '"]'));
  available.push({ key:"common", th:"ข้อมูลใบงานและเอกสารแนบ" });
  for (const section of available) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.key = section.key;
    const labels = {qt:"ลูกค้าและใบเสนอราคา",so:"ใบสั่งขายและส่งต่องาน",rush:"ขออนุมัติงานด่วน",stages:"ติดตามเอกสารบัญชี"};
    button.textContent = modal.classList.contains("department-sales") ? labels[section.key] || section.th : section.th;
    button.onclick = () => show(section.key);
    nav.append(button);
  }
  modal._departmentTypeController?.abort();
  const controller = new AbortController();
  modal._departmentTypeController = controller;
  const type = modal.querySelector("#f-order-type");
  type?.addEventListener("change", () => {
    const key = ["SX","SS","SF","SD","Stock"].includes(type.value) ? "so" : "qt";
    if (available.some(section => section.key === key)) {
      show(key);
      const buttons = document.querySelectorAll("#department-inline-host").length
        ? document.querySelectorAll(".express-sales-menu button") : [];
      for (const button of buttons) {
        button.setAttribute("aria-pressed", String(button.textContent === (key === "so" ? "ใบสั่งขายและส่งต่องาน" : "ลูกค้าและใบเสนอราคา")));
      }
    }
  }, { signal: controller.signal });
  show(available[0].key);
}
