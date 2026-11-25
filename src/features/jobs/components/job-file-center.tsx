import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import { NEW_JOB_ID } from "@/features/jobs/job-form-map";
import type { JobFormValues } from "@/features/jobs/job-form-schema";
import { addDocFile, listDocFiles, removeDocFile } from "@/shared/services/doc-file.service";
import { useUiStore } from "@/shared/stores/ui-store";

export function JobFileCenter() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { watch } = useFormContext<JobFormValues>();
  const jobId = useUiStore((state) => state.openJobId);
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const files = [
    { label: t("job.file_design"), url: watch("designUrl") },
    { label: t("job.file_maps"), url: watch("mapsUrl") },
    { label: t("job.file_photo"), url: watch("photoUrl") },
    { label: t("job.file_delivery"), url: watch("deliveryUrl") },
    { label: t("job.file_invoice"), url: watch("invoiceUrl") },
    { label: t("job.file_other"), url: watch("otherDocUrl") },
  ].filter((item) => item.url);

  const sourceId = jobId && jobId !== NEW_JOB_ID ? jobId : "";
  const remote = useQuery({
    queryKey: ["doc-files", "PROJECT", sourceId],
    queryFn: () => listDocFiles("PROJECT", sourceId),
    enabled: Boolean(sourceId),
  });
  const add = useMutation({
    mutationFn: () => addDocFile("PROJECT", sourceId, url),
    onSuccess: () => {
      setUrl("");
      void queryClient.invalidateQueries({ queryKey: ["doc-files", "PROJECT", sourceId] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => removeDocFile(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["doc-files", "PROJECT", sourceId] });
    },
  });

  return (
    <section id="sec-files" className="rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">{t("job.files")}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <JobTextField name="otherDocUrl" label={t("job.file_ph")} />
      </div>
      {sourceId ? (
        <form
          className="mt-2 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!url) return;
            void add.mutateAsync().catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder={t("job.file_ph")} className="h-8 max-w-md" />
          <Button type="submit" size="sm" disabled={add.isPending}>{t("job.add_file")}</Button>
        </form>
      ) : (
        <p className="mt-2 text-[12px] text-muted-foreground">{t("job.save_first")}</p>
      )}
      <ul className="mt-2 space-y-1 text-[12.5px]">
        {(remote.data ?? []).map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-2">
            <a href={item.url} target="_blank" rel="noreferrer" className="text-primary underline">
              {item.name || item.url}
            </a>
            <Button type="button" size="sm" variant="outline" onClick={() => remove.mutate(item.id)}>
              {t("job.remove_file")}
            </Button>
          </li>
        ))}
        {files.length === 0 && (remote.data ?? []).length === 0 ? (
          <li className="text-muted-foreground">{t("job.no_files")}</li>
        ) : (
          files.map((item) => (
            <li key={item.label} className="flex flex-wrap gap-2">
              <span className="text-muted-foreground">{item.label}</span>
              <a href={item.url} target="_blank" rel="noreferrer" className="text-primary underline">
                {item.url}
              </a>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
