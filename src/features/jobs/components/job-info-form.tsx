import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("billing");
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
        <div className="mb-2 text-[13px] font-extrabold">📋 {t("job.form.main")}</div>
        <div className="mb-2 rounded-lg border border-border bg-muted p-2.5">
          <div className="mb-2 text-[12px] font-bold">📝 {t("job.form.open_qt")}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <JobTextField name="qtNo" label={t("job.form.qt_no")} placeholder={t("job.form.qt_no_ph")} />
            <JobTextField name="qtDate" label={`📅 ${t("job.form.qt_date")}`} type="date" />
            <JobSelectField
              name="owner"
              label={t("job.form.owner")}
              placeholder={t("job.form.select")}
              options={JOB_OWNERS.map((name) => ({ value: name, label: name }))}
            />
          </div>

          <JobCheckField name="siteVisit" className="mt-2 border-info/40 bg-info/10 text-info">
            🔍 {t("job.form.site_visit")}
            <span className="ml-1 font-normal text-[11.5px]">{t("job.form.site_visit_hint")}</span>
          </JobCheckField>
          {siteVisit ? (
            <div className="mb-2 rounded-lg border border-info/40 bg-info/10 p-2.5">
              <JobTextField name="siteVisitDate" label={`📅 ${t("job.form.site_visit_date")}`} type="date" />
            </div>
          ) : null}

          <JobCheckField name="wiring" className="border-success/40 bg-success/5 text-success">
            🔌 {t("job.form.wiring")}
          </JobCheckField>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-1">
              <label htmlFor="customerName" className="text-[12px] font-medium">
                {t("job.form.customer")}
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
            <JobTextField name="customerCode" label={t("job.form.customer_code")} readOnly />
            <JobTextField name="group" label={t("job.form.group")} readOnly />
            <JobTextField name="brand" label={`🏷 ${t("job.form.brand")}`} />
          </div>

          <div className="mt-2 rounded-lg border border-success/40 bg-success/5 p-2.5">
            <div className="mb-2 text-[12px] font-bold">💰 {t("job.form.quote_amount")}</div>
            <JobCheckField name="noVat" className="border-warning/50 bg-warning/10 text-warning">
              🧾 {t("job.form.no_vat")}
            </JobCheckField>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <JobTextField name="qtGross" label={t("job.form.qt_gross")} type="number" />
              <JobTextField name="qtDiscount" label={t("job.form.discount")} type="number" />
              <JobTextField name="qtVat" label={t("job.form.vat_7")} type="number" readOnly />
              <JobTextField name="amount" label={t("job.form.amount_with_vat")} type="number" readOnly />
            </div>
            <div className="mt-1 text-[12px] font-black">{formatBaht(Number(amount) || 0)}</div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <JobTextField name="cmName" label={`👷 ${t("job.form.cm_name")}`} />
            <JobTextField name="cmPhone" label={`📞 ${t("job.form.cm_phone")}`} />
            <JobTextField name="mapsUrl" label={`🔗 ${t("job.form.maps_url")}`} />
            <JobTextField name="designUrl" label={`📐 ${t("job.form.design_url")}`} />
          </div>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          <JobQtItems />
          <JobPriceBreakdown />
        </div>
      </section>

      <section id="sec-install" className="rounded-[12px] border border-info/30 bg-info/5 p-3">
        <div className="mb-2 text-[13px] font-extrabold">🔧 {t("job.form.install_sec")}</div>
        <div className="flex flex-wrap gap-4 text-[12.5px]">
          {[
            { value: "install", label: `🔧 ${t("job.form.install_mode_install")}` },
            { value: "none", label: `✖ ${t("job.form.install_mode_none")}` },
            { value: "delivery", label: `🚚 ${t("job.form.install_mode_delivery")}` },
          ].map((item) => (
            <label key={item.value} className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" value={item.value} {...register("installMode")} />
              {item.label}
            </label>
          ))}
        </div>
        {installMode === "install" || installMode === "delivery" || installMode === "none" ? (
          <div className="mt-2 grid max-w-sm gap-2">
            <JobTextField name="installDate" label={`📅 ${t("job.form.install_date")}`} type="date" />
            <div className="grid gap-1">
              <label className="text-[12px]" htmlFor="installTod">
                ⏰ {t("job.form.install_tod")}
              </label>
              <select id="installTod" className={FILTER_SELECT_CLASS} {...register("installTod")}>
                <option value="">{t("job.form.install_tod_ph")}</option>
                <option value="เช้า·上午">🌅 {t("job.form.tod_morning")}</option>
                <option value="บ่าย·下午">🌤 {t("job.form.tod_afternoon")}</option>
                <option value="เย็น/กลางคืน·晚上">🌙 {t("job.form.tod_evening")}</option>
              </select>
            </div>
            <JobTextField name="installTimeNote" label={t("job.form.install_time_note")} placeholder={t("job.form.install_time_ph")} />
          </div>
        ) : null}
      </section>

      <section id="sec-so" className="rounded-[12px] border border-border bg-card p-3">
        <div className="mb-2 text-[13px] font-extrabold">🧾 {t("job.form.so_sec")}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <JobSelectField
            name="orderType"
            label={t("job.form.order_type")}
            options={ORDER_TYPES.map((item) => ({
              value: item.value,
              label: t(`job.form.order_${item.value.toLowerCase()}`),
            }))}
          />
          <JobTextField name="soDate" label={`📅 ${t("job.form.so_date")}`} type="date" />
          <JobTextField name="soNo" label={t("job.form.so_no")} placeholder={t("job.form.so_no_ph")} />
          <JobTextField name="poNo" label={`🛍 ${t("job.form.po_no")}`} />
          <JobTextField name="branch" label={t("job.form.branch")} />
          <JobTextField name="description" label={t("job.form.description")} />
        </div>
        <div className="mt-2">
          <JobSoFlags />
        </div>
        {orderType === "SX" ? (
          <div className="mt-2 grid gap-2 rounded-lg border border-doc-sx/40 bg-doc-sx/5 p-2.5 sm:grid-cols-2">
            <JobSelectField
              name="repairType"
              label={t("job.form.repair_type")}
              placeholder={t("job.form.repair_type_ph")}
              options={[
                { value: "paid", label: `💰 ${t("job.form.repair_paid")}` },
                { value: "free", label: `🆓 ${t("job.form.repair_free")}` },
              ]}
            />
            <JobSelectField
              name="repairBlame"
              label={t("job.form.repair_blame")}
              placeholder={t("job.form.repair_blame_ph")}
              options={[
                { value: "production", label: `🏭 ${t("job.form.blame_production")}` },
                { value: "installer", label: `🔧 ${t("job.form.blame_installer")}` },
                { value: "design", label: `🎨 ${t("job.form.blame_design")}` },
                { value: "sales", label: `🧑‍💼 ${t("job.form.blame_sales")}` },
                { value: "customer", label: `🙋 ${t("job.form.blame_customer")}` },
                { value: "material", label: `📦 ${t("job.form.blame_material")}` },
                { value: "other", label: `❓ ${t("job.form.blame_other")}` },
              ]}
            />
          </div>
        ) : null}
        {orderType === "SF" ? (
          <div className="mt-2">
            <JobTextField name="sfReason" label={`📝 ${t("job.form.sf_reason")}`} />
          </div>
        ) : null}
        {orderType === "SD" ? (
          <div className="mt-2 grid gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2 text-[13px] font-extrabold text-destructive">🛠 {t("job.form.dmg_title")}</div>
            <JobTextField name="dmgSo" label={`🔗 ${t("job.form.dmg_so")}`} />
            <JobTextField name="dmgProduct" label={`📦 ${t("job.form.dmg_product")}`} />
            <JobSelectField
              name="dmgParty"
              label={`⚠ ${t("job.form.dmg_party")}`}
              placeholder={t("job.form.select")}
              options={[
                { value: "employee", label: `🧑‍🏭 ${t("job.form.dmg_party_employee")}` },
                { value: "installer", label: `🔧 ${t("job.form.dmg_party_installer")}` },
              ]}
            />
            <JobTextField name="dmgDeduct" label={`💸 ${t("job.form.dmg_deduct")}`} type="number" />
            <JobTextField name="dmgReason" label={`📝 ${t("job.form.dmg_reason")}`} className="sm:col-span-2" />
          </div>
        ) : null}
      </section>

      {expanded ? (
        <>
          <JobPathToggles />
          <JobProdPack />
          {optAi ? (
            <JobMoneyStage id="sec-ai" title={t("job.form.sec_ai")} noName="aiNo" dateName="aiDate" amountName="aiAmount" paidName="aiPaid" />
          ) : null}
          <JobMoneyStage id="sec-iv" title={t("job.form.sec_iv")} noName="ivNo" dateName="ivDate" amountName="ivAmount" />
          {optBilling ? (
            <JobMoneyStage id="sec-bi" title={t("job.form.sec_bi")} noName="biNo" dateName="biDate" amountName="biAmount" />
          ) : null}
          <JobMoneyStage id="sec-re" title={t("job.form.sec_re")} noName="reNo" dateName="reDate" amountName="reAmount" paidName="rePaid" />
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
