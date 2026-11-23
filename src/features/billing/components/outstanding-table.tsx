import type { OutstandingRow } from "@/shared/services/outstanding.service";
import { formatBaht } from "@/util/money";

interface OutstandingTableProps {
  rows: OutstandingRow[];
  empty: string;
  onOpenRow?: (row: OutstandingRow) => void;
}

export function OutstandingTable({ rows, empty, onOpenRow }: OutstandingTableProps) {
  const totals = rows.reduce(
    (acc, row) => ({
      count: acc.count + row.count,
      so: acc.so + row.so,
      iv: acc.iv + row.iv,
      bi: acc.bi + row.bi,
      other: acc.other + row.other,
      total: acc.total + row.total,
    }),
    { count: 0, so: 0, iv: 0, bi: 0, other: 0, total: 0 },
  );

  if (rows.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">{empty}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="text-left text-[11px] text-muted-foreground">
            <th className="px-2.5 py-2">ปี / ลูกค้า</th>
            <th className="px-2.5 py-2 text-right">งาน</th>
            <th className="px-2.5 py-2 text-right">SO ค้าง</th>
            <th className="px-2.5 py-2 text-right">IV ค้าง</th>
            <th className="px-2.5 py-2 text-right">BI ค้าง</th>
            <th className="px-2.5 py-2 text-right">ขั้นอื่นๆ</th>
            <th className="px-2.5 py-2 text-right">รวมยอดค้าง</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.key}
              className="cursor-pointer border-t border-border hover:bg-muted/60"
              onClick={() => onOpenRow?.(row)}
            >
              <td className="px-2.5 py-2">
                <div className="font-semibold">{row.label}</div>
                {row.sub ? <div className="text-[11px] text-muted-foreground">{row.sub}</div> : null}
              </td>
              <td className="px-2.5 py-2 text-right">{row.count}</td>
              <td className="px-2.5 py-2 text-right">{formatBaht(row.so)}</td>
              <td className="px-2.5 py-2 text-right">{formatBaht(row.iv)}</td>
              <td className="px-2.5 py-2 text-right">{formatBaht(row.bi)}</td>
              <td className="px-2.5 py-2 text-right">{formatBaht(row.other)}</td>
              <td className="px-2.5 py-2 text-right font-bold">{formatBaht(row.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-border font-bold">
            <td className="px-2.5 py-2">รวม · 合计</td>
            <td className="px-2.5 py-2 text-right">{totals.count}</td>
            <td className="px-2.5 py-2 text-right">{formatBaht(totals.so)}</td>
            <td className="px-2.5 py-2 text-right">{formatBaht(totals.iv)}</td>
            <td className="px-2.5 py-2 text-right">{formatBaht(totals.bi)}</td>
            <td className="px-2.5 py-2 text-right">{formatBaht(totals.other)}</td>
            <td className="px-2.5 py-2 text-right">{formatBaht(totals.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
