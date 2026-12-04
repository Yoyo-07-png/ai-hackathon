"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Plus,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Role = "brief" | "submission" | "supporting";
type FileSet = Record<Role, File[]>;
const ACCEPTED = [".pdf", ".docx", ".pptx", ".xlsx", ".png", ".jpg", ".jpeg", ".zip"];
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_ZIP_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BYTES = 45 * 1024 * 1024;
const MAX_FILES = 12;

const groups: { role: Role; title: string; description: string; required: boolean }[] = [
  {
    role: "brief",
    title: "brief",
    description: "briefDescription",
    required: true,
  },
  {
    role: "submission",
    title: "submission",
    description: "submissionDescription",
    required: true,
  },
  {
    role: "supporting",
    title: "supporting",
    description: "supportingDescription",
    required: false,
  },
];

function iconFor(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "zip") return FileArchive;
  if (["png", "jpg", "jpeg"].includes(extension || "")) return FileImage;
  if (["xlsx"].includes(extension || "")) return FileSpreadsheet;
  return FileText;
}

export function UploadForm({
  revisionOf,
  initialTitle = "",
}: {
  revisionOf?: string;
  initialTitle?: string;
}) {
  const t = useTranslations("upload");
  const apiT = useTranslations("api");
  const router = useRouter();
  const inputRefs = useRef<Record<Role, HTMLInputElement | null>>({
    brief: null,
    submission: null,
    supporting: null,
  });
  const [files, setFiles] = useState<FileSet>({ brief: [], submission: [], supporting: [] });
  const [title, setTitle] = useState(initialTitle);
  const [unitName, setUnitName] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const busy = progress !== null;

  function addFiles(role: Role, selected: FileList | File[]) {
    const incoming = Array.from(selected);
    const next = { ...files, [role]: [...files[role]] };
    let validationError = "";
    for (const file of incoming) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      if (!ACCEPTED.some((item) => item === `.${extension}`)) {
        validationError ||= t("unsupportedFile", { filename: file.name });
        continue;
      }
      if (file.size === 0) {
        validationError ||= t("emptyFile", { filename: file.name });
        continue;
      }
      const limit = extension === "zip" ? MAX_ZIP_BYTES : MAX_FILE_BYTES;
      if (file.size > limit) {
        validationError ||= t("fileSize", { filename: file.name, limit: Math.round(limit / 1024 / 1024) });
        continue;
      }
      if (next[role].some((existing) => existing.name === file.name && existing.size === file.size)) continue;
      next[role].push(file);
    }
    if (Object.values(next).reduce((sum, list) => sum + list.length, 0) > MAX_FILES) {
      setError(t("tooMany", { count: MAX_FILES }));
      return;
    }
    if (Object.values(next).flat().reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES) {
      setError(t("totalTooLarge"));
      return;
    }
    setFiles(next);
    setError(validationError);
  }

  function removeFile(role: Role, index: number) {
    setFiles((current) => ({ ...current, [role]: current[role].filter((_, item) => item !== index) }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (title.trim().length < 2) {
      setError(t("titleRequired"));
      return;
    }
    if (files.brief.length === 0 || files.submission.length === 0) {
      setError(t("filesRequired"));
      return;
    }

    const body = new FormData();
    body.append("title", title.trim());
    if (unitName.trim()) body.append("unitName", unitName.trim());
    if (revisionOf) body.append("revisionOf", revisionOf);
    for (const role of Object.keys(files) as Role[]) {
      files[role].forEach((file) => body.append(role, file));
    }

    setProgress(0);
    setProcessing(false);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/assignments");
    xhr.upload.onprogress = (uploadEvent) => {
      if (uploadEvent.lengthComputable) setProgress(Math.round((uploadEvent.loaded / uploadEvent.total) * 100));
    };
    xhr.upload.onload = () => setProcessing(true);
    xhr.onerror = () => {
      setError(t("uploadFailed"));
      setProgress(null);
      setProcessing(false);
    };
    xhr.onload = () => {
      let result: {
        assignmentId?: string;
        errorCode?: string;
        filename?: string;
        limit?: number;
        count?: number;
      };
      try {
        result = JSON.parse(xhr.responseText || "{}") as { assignmentId?: string; error?: string };
      } catch {
        setError(t("invalidResponse"));
        setProgress(null);
        setProcessing(false);
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300 && result.assignmentId) {
        toast.success(t("uploaded"));
        router.push(`/assignments/${result.assignmentId}`);
        router.refresh();
      } else {
        let serverError = t("saveFailed");
        switch (result.errorCode) {
          case "AUTH_REQUIRED":
            serverError = apiT("authRequired");
            break;
          case "INVALID_UPLOAD":
            serverError = apiT("invalidUpload");
            break;
          case "UNSUPPORTED_FILE":
            serverError = apiT("unsupportedFile", { filename: result.filename || "" });
            break;
          case "FILE_TOO_LARGE":
            serverError = apiT("fileTooLarge", { filename: result.filename || "", limit: result.limit || 0 });
            break;
          case "INVALID_FILE":
            serverError = apiT("invalidFile", { filename: result.filename || "" });
            break;
          case "TOO_MANY_FILES":
            serverError = apiT("tooManyFiles", { count: result.count || MAX_FILES });
            break;
          case "TOTAL_TOO_LARGE":
            serverError = apiT("totalTooLarge");
            break;
          case "BRIEF_REQUIRED":
            serverError = apiT("briefRequired");
            break;
          case "SUBMISSION_REQUIRED":
            serverError = apiT("submissionRequired");
            break;
          case "REVISION_NOT_FOUND":
            serverError = apiT("revisionNotFound");
            break;
        }
        setError(serverError);
        setProgress(null);
        setProcessing(false);
      }
    };
    xhr.send(body);
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      <div className="grid gap-5 border-y py-5 sm:grid-cols-2 sm:py-6">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="title">{t("title")} <span className="text-destructive">*</span></Label>
          <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t("titlePlaceholder")} maxLength={120} required />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="unit">{t("unit")}</Label>
          <Input id="unit" value={unitName} onChange={(event) => setUnitName(event.target.value)} placeholder={t("unitPlaceholder")} maxLength={120} />
        </div>
      </div>

      <div>
        <div className="mb-4">
          <h2 className="font-semibold">{t("addDocuments")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("supported")}</p>
        </div>
        <div className="divide-y border-y">
          {groups.map((group) => (
            <section key={group.role} className="py-4 sm:py-5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    {t(group.title)} {group.required ? <span className="text-destructive">*</span> : <span className="font-normal text-muted-foreground">· {t("optional")}</span>}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{t(group.description)}</p>
                </div>
                <input
                  ref={(element) => { inputRefs.current[group.role] = element; }}
                  type="file"
                  multiple
                  accept={ACCEPTED.join(",")}
                  className="sr-only"
                  aria-label={`${t("selectFiles")} ${t(group.title)}`}
                  onChange={(event) => {
                    if (event.target.files) addFiles(group.role, event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => inputRefs.current[group.role]?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addFiles(group.role, event.dataTransfer.files);
                }}
                className="group flex min-h-[92px] w-full items-center justify-center gap-3 border border-dashed bg-muted/10 px-4 py-5 text-start transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary group-hover:bg-primary/15">
                  <UploadCloud className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{t("dropFiles")} <span className="text-primary">{t("browse")}</span></span>
                  <span className="mt-1 block text-xs text-muted-foreground">{t("fileLimit")}</span>
                </span>
                <Plus className="ms-auto hidden size-4 text-muted-foreground sm:block" />
              </button>
              {files[group.role].length > 0 && (
                <ul className="mt-3 divide-y border-y">
                  {files[group.role].map((file, index) => {
                    const Icon = iconFor(file);
                    return (
                      <li key={`${file.name}-${file.size}-${index}`} className="flex items-center gap-3 py-2.5">
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(file.size)}</span>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("removeFile", { filename: file.name })} onClick={() => removeFile(group.role, index)}>
                          <X className="size-3.5" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-4 text-sm">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <p className="text-muted-foreground">
        {t("extractionNotice")}
        </p>
      </div>

      {error && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="size-4" />{error}</p>}
      {progress !== null && (
        <div aria-live="polite" className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground"><span>{processing ? t("extracting") : t("uploading")}</span><span>{progress}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div>
        </div>
      )}
      <div className="flex flex-col-reverse justify-between gap-3 border-t pt-5 sm:flex-row sm:items-center">
        <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {t("privacy")}</p>
        <Button type="submit" disabled={busy} className="h-10 min-w-44 gap-2">
          {busy ? <><LoaderCircle className="size-4 animate-spin" /> {processing ? t("extractingButton") : t("uploadingButton", { progress })}</> : <>{t("submit")} <Plus className="size-4" /></>}
        </Button>
      </div>
    </form>
  );
}
