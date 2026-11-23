import { useEffect } from "react";
import { useFormContext } from "react-hook-form";

import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { JOB_OWNERS, ORDER_TYPES } from "@/constants/order-types";
import { JobCheckField } from "@/features/jobs/components/job-check-field";
import { JobFileCenter } from "@/features/jobs/components/job-file-center";
import { JobIssueDetail } from "@/features/jobs/components/job-issue-detail";
import { JobMoneyStage } from "@/features/jobs/components/job-money-stage";
import { JobPathToggles } from "@/features/jobs/components/job-path-toggles";
import { JobPriceBreakdown } from "@/features/jobs/components/job-price-breakdown";
import { JobProdPack } from "@/features/jobs/components/job-prod-pack";
import { JobQtApprove } from "@/features/jobs/components/job-qt-approve";
import { JobQtItems } from "@/features/jobs/components/job-qt-items";
import { JobRushInstaller } from "@/features/jobs/components/job-rush-installer";
import { JobSelectField } from "@/features/jobs/components/job-select-field";
import { JobSoFlags } from "@/features/jobs/components/job-so-flags";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import { JobVariations } from "@/features/jobs/components/job-variations";
import { calcVat } from "@/features/jobs/job-form-map";
import type { JobFormValues } from "@/features/jobs/job-form-schema";
import { useOps } from "@/shared/queries/ops.query";
import { formatBaht } from "@/util/money";

interface JobInfoFormProps {
  expanded: boolean;
}

export function JobInfoForm({ expanded }: JobInfoFormProps) {
  const { watch, setValue, register } = useFormContext<JobFormValues>();
  const { data: ops } = useOps();
  const orderType = watch("orderType");
  const siteVisit = watch("siteVisit");
  const installMode = watch("installMode");
  const noVat = watch("noVat");
  const qtGross = watch("qtGross");
  const qtDiscount = watch("qtDiscount");
  const amount = watch("amount");
  const optAi = watch("optAi");
  const optBilling = watch("optBilling");

  useEffect(() => {
    const skipVat = noVat || orderType === "SN" || orderType === "SF" || orderType === "SS";
    const money = calcVat(qtGross, qtDiscount, skipVat);
    setValue("qtVat", money.vat);
    setValue("amount", money.amount);
  }, [noVat, orderType, qtDiscount, qtGross, setValue]);

  function applyCustomer(name: string) {
    const hit = ops?.customers.find((row) => row.name === name);
    if (!hit) return;
    setValue("customerCode", hit.code);
    setValue("branch", hit.branch);
    setValue("group", hit.group);
  }

  return (
    <div className="flex flex-col gap-3">
      <section id="sec-qt" className="rounded-[12px] border border-border bg-card p-3">
        <div className="mb-2 text-[13px] font-extrabold">📋 ข้อมูลงานหลัก · 工作信息</div>
        <div className="mb-2 rounded-lg border border-border bg-muted p-2.5">
          <div className="mb-2 text-[12px] font-bold">📝 ข้อมูลเปิดงาน (QT / ฝ่ายขาย) · 开单资料</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <JobTextField name="qtNo" label="เลขที่ QT · QT 号码" placeholder="เช่น QT6802001" />
            <JobTextField name="qtDate" label="📅 วันที่ QT · QT 日期" type="date" />
            <JobSelectField
              name="owner"
              label="ผู้รับผิดชอบหลัก · 主负责人"
              placeholder="— เลือก · 选 —"
              options={JOB_OWNERS.map((name) => ({ value: name, label: name }))}
            />
          </div>

          <JobCheckField name="siteVisit" className="mt-2 border-info/40 bg-info/10 text-info">
            🔍 ต้องดูหน้างานก่อน · 需先看现场
            <span className="ml-1 font-normal text-[11.5px]">(勾了保存后自动生成看现场单 SS)</span>
          </JobCheckField>
          {siteVisit ? (
            <div className="mb-2 rounded-lg border border-info/40 bg-info/10 p-2.5">
              <JobTextField name="siteVisitDate" label="📅 นัดดูหน้างาน · 看现场预约日期" type="date" />
            </div>
          ) : null}

          <JobCheckField name="wiring" className="border-success/40 bg-success/5 text-success">
            🔌 ต้องร้อยสายไฟก่อนติดตั้ง (เข้าหน้างาน 2 ครั้ง) · 需先留电线(安装两次)
          </JobCheckField>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-1">
              <label htmlFor="customerName" className="text-[12px] font-medium">
                ลูกค้า · 客户
              </label>
              <input
                id="customerName"
                list="job-customers"
                className="h-8 rounded-md border border-input bg-card px-2 text-[12.5px]"
                {...register("customerName", {
                  onChange: (event) => applyCustomer(event.target.value),
                })}
              />
              <datalist id="job-customers">
                {(ops?.customers ?? []).map((row) => (
                  <option key={row.id} value={row.name} />
                ))}
              </datalist>
            </div>
            <JobTextField name="customerCode" label="รหัสลูกค้า · 客户编号" readOnly />
            <JobTextField name="group" label="กลุ่ม · 组别" readOnly />
            <JobTextField name="brand" label="🏷 แบรนด์ · 品牌" />
          </div>

          <div className="mt-2 rounded-lg border border-success/40 bg-success/5 p-2.5">
            <div className="mb-2 text-[12px] font-bold">💰 ราคาเสนอ · 报价金额</div>
            <JobCheckField name="noVat" className="border-warning/50 bg-warning/10 text-warning">
              🧾 ไม่มี VAT (SN) · 本单不含税(SN)
            </JobCheckField>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <JobTextField name="qtGross" label="ยอดก่อน VAT · 税前金额" type="number" />
              <JobTextField name="qtDiscount" label="ส่วนลด · 减价" type="number" />
              <JobTextField name="qtVat" label="VAT 7% · 税7%" type="number" readOnly />
              <JobTextField name="amount" label="ราคารวม VAT · 含税总价" type="number" readOnly />
            </div>
            <div className="mt-1 text-[12px] font-black">{formatBaht(Number(amount) || 0)}</div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <JobTextField name="cmName" label="👷 ชื่อ CM · CM 名字" />
            <JobTextField name="cmPhone" label="📞 เบอร์ CM · CM 电话" />
            <JobTextField name="mapsUrl" label="🔗 ลิงก์ที่อยู่ (Google Maps) · 地址链接" />
            <JobTextField name="designUrl" label="📐 แบบ/ดีไซน์ (PDF) · 设计稿" />
          </div>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          <JobQtItems />
          <JobPriceBreakdown />
        </div>
      </section>

      <section id="sec-install" className="rounded-[12px] border border-info/30 bg-info/5 p-3">
        <div className="mb-2 text-[13px] font-extrabold">🔧 การติดตั้ง · 安装 / 送货</div>
        <div className="flex flex-wrap gap-4 text-[12.5px]">
          {[
            { value: "install", label: "🔧 ติดตั้ง · 安装" },
            { value: "none", label: "✖ ไม่ต้องติดตั้ง · 不安装" },
            { value: "delivery", label: "🚚 ส่งของ · 送货" },
          ].map((item) => (
            <label key={item.value} className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" value={item.value} {...register("installMode")} />
              {item.label}
            </label>
          ))}
        </div>
        {installMode === "install" || installMode === "delivery" || installMode === "none" ? (
          <div className="mt-2 grid max-w-sm gap-2">
            <JobTextField name="installDate" label="📅 วันติดตั้ง/ส่ง · 安装/送货日期" type="date" />
            <div className="grid gap-1">
              <label className="text-[12px]" htmlFor="installTod">
                ⏰ ช่วงเวลา · 时段
              </label>
              <select id="installTod" className={FILTER_SELECT_CLASS} {...register("installTod")}>
                <option value="">— เลือกช่วง·选时段 —</option>
                <option value="เช้า·上午">🌅 เช้า · 上午</option>
                <option value="บ่าย·下午">🌤 บ่าย · 下午</option>
                <option value="เย็น/กลางคืน·晚上">🌙 เย็น/กลางคืน · 晚上</option>
              </select>
            </div>
            <JobTextField name="installTimeNote" label="หมายเหตุเวลา · 时间备注" placeholder="เช่น 22:00" />
          </div>
        ) : null}
      </section>

      <section id="sec-so" className="rounded-[12px] border border-border bg-card p-3">
        <div className="mb-2 text-[13px] font-extrabold">🧾 SO / PO</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <JobSelectField name="orderType" label="ประเภทออเดอร์ · 订单类型" options={[...ORDER_TYPES]} />
          <JobTextField name="soDate" label="📅 วันที่ SO · SO日期" type="date" />
          <JobTextField name="soNo" label="เลขที่เอกสาร (SO) · 文件号 SO" placeholder="เปิดงานใหม่ปล่อยว่างไว้ก่อน" />
          <JobTextField name="poNo" label="🛍 เลขที่ PO ลูกค้า · 客户 PO 号" />
          <JobTextField name="branch" label="สาขา · 分公司" />
          <JobTextField name="description" label="รายละเอียด · 详情" />
        </div>
        <div className="mt-2">
          <JobSoFlags />
        </div>
        {orderType === "SX" ? (
          <div className="mt-2 grid gap-2 rounded-lg border border-doc-sx/40 bg-doc-sx/5 p-2.5 sm:grid-cols-2">
            <JobSelectField
              name="repairType"
              label="ประเภทการซ่อม · 维修类型"
              placeholder="— เลือกประเภท —"
              options={[
                { value: "paid", label: "💰 ซ่อมคิดเงิน · 收费维修" },
                { value: "free", label: "🆓 ซ่อมฟรี · 免费维修" },
              ]}
            />
            <JobSelectField
              name="repairBlame"
              label="สาเหตุจากใคร · 维修责任方"
              placeholder="— เลือกสาเหตุ —"
              options={[
                { value: "production", label: "🏭 ฝ่ายผลิตทำผิด" },
                { value: "installer", label: "🔧 ช่างติดตั้งผิด" },
                { value: "design", label: "🎨 แบบผิด" },
                { value: "sales", label: "🧑‍💼 ฝ่ายขายสั่งผิด" },
                { value: "customer", label: "🙋 ลูกค้าเปลี่ยนใจ" },
                { value: "material", label: "📦 วัสดุ/ซัพพลายเออร์" },
                { value: "other", label: "❓ อื่น ๆ" },
              ]}
            />
          </div>
        ) : null}
        {orderType === "SF" ? <div className="mt-2"><JobTextField name="sfReason" label="📝 สาเหตุ/จุดประสงค์ · 原因/目的" /></div> : null}
        {orderType === "SD" ? (
          <div className="mt-2 grid gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2 text-[13px] font-extrabold text-destructive">🛠 ของเสียทำใหม่ · 损坏重做</div>
            <JobTextField name="dmgSo" label="🔗 SO ที่เกี่ยวข้อง · 关联SO号" />
            <JobTextField name="dmgProduct" label="📦 สินค้า/ประเภทที่เสีย · 损坏产品" />
            <JobSelectField
              name="dmgParty"
              label="⚠ ความผิดของใคร · 责任方"
              placeholder="— เลือก —"
              options={[
                { value: "employee", label: "🧑‍🏭 พนักงาน" },
                { value: "installer", label: "🔧 ช่างติดตั้ง/ผู้รับเหมา" },
              ]}
            />
            <JobTextField name="dmgDeduct" label="💸 ยอดหักเงิน(บาท) · 扣款金额" type="number" />
            <JobTextField name="dmgReason" label="📝 รายละเอียด/สาเหตุ · 损坏原因" className="sm:col-span-2" />
          </div>
        ) : null}
      </section>

      {expanded ? (
        <>
          <JobPathToggles />
          <JobProdPack />
          {optAi ? (
            <JobMoneyStage id="sec-ai" title="AI · ใบแจ้งหนี้มัดจำ · 预收款" noName="aiNo" dateName="aiDate" amountName="aiAmount" paidName="aiPaid" />
          ) : null}
          <JobMoneyStage id="sec-iv" title="IV · ใบกำกับ · 发票" noName="ivNo" dateName="ivDate" amountName="ivAmount" />
          {optBilling ? (
            <JobMoneyStage id="sec-bi" title="BI · ใบวางบิล · 账单" noName="biNo" dateName="biDate" amountName="biAmount" />
          ) : null}
          <JobMoneyStage id="sec-re" title="RE รับเงิน · 收款" noName="reNo" dateName="reDate" amountName="reAmount" paidName="rePaid" />
          <JobRushInstaller />
          <JobQtApprove />
          <JobFileCenter />
          <JobVariations />
          <JobIssueDetail />
        </>
      ) : null}
    </div>
  );
}
