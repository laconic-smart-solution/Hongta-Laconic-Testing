const JUMPS = [
  { id: "sec-qt", kind: "qt", label: "QT" },
  { id: "sec-so", kind: "so", label: "SO" },
  { id: "sec-ai", kind: "ai", label: "AI" },
  { id: "sec-iv", kind: "iv", label: "IV" },
  { id: "sec-bi", kind: "bi", label: "BI" },
  { id: "sec-re", kind: "re", label: "RE" },
  { id: "sec-prod", kind: "qc", label: "🔍 QC" },
  { id: "sec-info", kind: "extra", label: "🧩 เพิ่ม/ลด·增减" },
] as const;

const JUMP_SELECT = [
  { value: "qtNo", label: "เลขที่ QT · QT号码" },
  { value: "qtGross", label: "💰 ราคาเสนอ · 报价金额" },
  { value: "qt-items-wrap", label: "รายการสินค้า(QT) · 项目明细" },
  { value: "price-breakdown-wrap", label: "ยอดเงิน/แยกบิล · 金额/账单拆分" },
  { value: "poNo", label: "เลขที่ PO · PO号" },
  { value: "orderType", label: "ประเภทออเดอร์ · 订单类型" },
  { value: "sec-install", label: "ติดตั้ง/ส่งของ · 安装/送货" },
  { value: "soNo", label: "เลขที่ SO · SO号" },
  { value: "sec-info", label: "🧩 รายการเพิ่ม/ลด · 增减项目" },
  { value: "customerName", label: "ลูกค้า · 客户" },
  { value: "mapsUrl", label: "ลิงก์ที่อยู่ · 地址链接" },
  { value: "owner", label: "ผู้รับผิดชอบ · 主负责人" },
  { value: "designUrl", label: "🎨 ช่องแบบ · 设计图栏" },
  { value: "sec-prod", label: "🔍 QC ตรวจก่อนออก · QC检验" },
  { value: "sec-rush", label: "⚡ งานด่วน · 加急" },
  { value: "sec-installer", label: "🔧 ช่างติดตั้ง · 安装师傅" },
  { value: "sec-qt-approve", label: "✅ อนุมัติ QT · 批准" },
  { value: "sec-files", label: "📁 ศูนย์ไฟล์ · 文件中心" },
  { value: "sec-iv", label: "IV · ใบกำกับ · 发票" },
  { value: "sec-bi", label: "BI · ใบวางบิล · 账单" },
  { value: "sec-re", label: "RE รับเงิน · 收款" },
];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function JobJumpBar() {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-bold text-muted-foreground">⤳ ไปที่ · 跳到:</span>
      {JUMPS.map((jump) => (
        <button
          key={jump.id}
          type="button"
          data-kind={jump.kind}
          className="jd-jump rounded-[7px] border px-3 py-1 text-[12px] font-bold"
          onClick={() => scrollToSection(jump.id)}
        >
          {jump.label}
        </button>
      ))}
      <select
        className="jd-jump max-w-[200px] rounded-[7px] border px-2.5 py-1 text-[12px] font-bold"
        defaultValue=""
        onChange={(event) => {
          const value = event.target.value;
          if (value) scrollToSection(value);
          event.target.value = "";
        }}
      >
        <option value="">⤳ ไปหัวข้ออื่น · 跳到…</option>
        {JUMP_SELECT.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
