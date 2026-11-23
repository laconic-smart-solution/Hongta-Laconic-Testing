interface JobFoldBarProps {
  open: boolean;
  onToggle: () => void;
}

export function JobFoldBar({ open, onToggle }: JobFoldBarProps) {
  return (
    <div className="mb-2 flex justify-end gap-1.5">
      <button
        type="button"
        className="rounded-md border border-border bg-card px-3 py-1.5 text-[12px] text-muted-foreground"
        onClick={onToggle}
      >
        {open ? "🗂 พับส่วนอื่น · 折叠其它" : "🗂 กางทั้งหมด · 全部展开"}
      </button>
    </div>
  );
}
