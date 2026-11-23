import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import type { Job } from "@/shared/services/job.service";
import { formatBaht } from "@/util/money";

interface JobWideTableProps {
  jobs: Job[];
  emptyLabel: string;
}

export function JobWideTable({ jobs, emptyLabel }: JobWideTableProps) {
  if (jobs.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
      <table className="w-max min-w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="text-left text-[11px] text-muted-foreground">
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">#</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">ปี · 年</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">วันที่ · 日期</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">รหัส · 编号</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">ชื่อลูกค้า · 客户</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">สาขา · 分行</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">กลุ่ม · 组别</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">รายละเอียด · 详情</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 text-right font-semibold">ยอดคงค้าง</th>
            <th className="sticky top-0 bg-destructive/10 px-2.5 py-2 font-semibold text-destructive">🚩 ปัญหา</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">ผู้ดูแล</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">ฝ่าย</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">QT</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">PO</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">SO/SN</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">IV</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">BI</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">RE</th>
            <th className="sticky top-0 bg-muted px-2.5 py-2 font-semibold">ปิดงาน</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job, index) => (
            <tr key={job.id} className="border-t border-border text-foreground">
              <td className="px-2.5 py-2 text-muted-foreground">{index + 1}</td>
              <td className="px-2.5 py-2">{job.year}</td>
              <td className="whitespace-nowrap px-2.5 py-2">{job.date}</td>
              <td className="px-2.5 py-2 font-semibold">{job.code}</td>
              <td className="px-2.5 py-2">{job.customerName}</td>
              <td className="px-2.5 py-2">{job.branch}</td>
              <td className="px-2.5 py-2">{job.group}</td>
              <td className="max-w-[220px] truncate px-2.5 py-2">{job.description}</td>
              <td className="px-2.5 py-2 text-right font-semibold">{formatBaht(job.amount)}</td>
              <td className="px-2.5 py-2 text-destructive">{job.issue || "—"}</td>
              <td className="px-2.5 py-2">{job.owner}</td>
              <td className="px-2.5 py-2">{job.dept}</td>
              <td className="px-2.5 py-2 font-medium text-info">
                {job.qtNo ? <JobDocLink jobId={job.id}>{job.qtNo}</JobDocLink> : "—"}
              </td>
              <td className="px-2.5 py-2">{job.poNo || "—"}</td>
              <td className="px-2.5 py-2">{job.soNo || "—"}</td>
              <td className="px-2.5 py-2">{job.ivNo || "—"}</td>
              <td className="px-2.5 py-2">{job.biNo || "—"}</td>
              <td className="px-2.5 py-2">{job.reNo || "—"}</td>
              <td className="px-2.5 py-2">{job.closeStatus || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
