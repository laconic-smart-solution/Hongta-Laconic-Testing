import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAddKnowledge, useOps } from "@/shared/queries/ops.query";

export function KnowledgePage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const add = useAddKnowledge();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [body, setBody] = useState("");

  const items = useMemo(() => {
    const list = data?.knowledge ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => `${item.title} ${item.tags} ${item.body}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <Link to="/assistant" className="mb-2.5 inline-flex rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-bold">
        ← {t("as.back")}
      </Link>
      <PageHead crumb={t("kb.crumb")} title={t("kb.title")} subtitle={t("kb.sub")} />
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("kb.search")} className="mb-3 h-auto rounded-[10px] border-[1.5px] border-info/50 px-3.5 py-2.5" />
      <Button type="button" className="mb-3" onClick={() => setOpen((value) => !value)}>+ {t("kb.add")}</Button>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void add.mutateAsync({ title, tags, body }).then(() => {
              toast.success(t("oi.saved"));
              setTitle("");
              setTags("");
              setBody("");
              setOpen(false);
            });
          }}
        >
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="หัวข้อ · 标题" required />
          <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="แท็ก · 标签" />
          <textarea className="min-h-20 rounded-md border border-input px-2 py-1.5 text-[12.5px] sm:col-span-2" value={body} onChange={(event) => setBody(event.target.value)} placeholder="เนื้อหา · 内容" />
          <Button type="submit" size="sm" disabled={add.isPending}>{t("oi.send")}</Button>
        </form>
      ) : null}
      {items.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-card px-4 py-6 text-center text-[13px] text-muted-foreground">
          {t("kb.empty")}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-[10px] border border-border bg-card px-3.5 py-3">
              <h3 className="text-[14px] font-extrabold">{item.title}</h3>
              <p className="text-[11px] text-muted-foreground">{item.tags}</p>
              <p className="mt-1 text-[13px]">{item.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
