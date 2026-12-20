import { motion } from "framer-motion";
import { Check, ExternalLink, FileText, Trash2 } from "lucide-react";
import { documentFileUrl } from "@/services/api";
import { cn, fileTypeLabel, formatBytes, formatDate } from "@/lib/utils";
import { fadeInUp } from "@/lib/motion";
import type { DocumentItem, DocumentStatus } from "@/types";

const STATUS: Record<DocumentStatus, { dot: string; label: string; text: string }> = {
  completed: {
    dot: "bg-[#2F5241] dark:bg-[#7AB397]",
    label: "Ready",
    text: "bg-[#EAF1ED] text-[#2F5241] dark:bg-[#1E2A24] dark:text-[#7AB397]",
  },
  processing: {
    dot: "bg-amber-500 animate-pulse",
    label: "Processing",
    text: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  pending: { dot: "bg-subtle", label: "Pending", text: "bg-card2 text-muted" },
  failed: { dot: "bg-rose-500", label: "Failed", text: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
};

interface Props {
  doc: DocumentItem;
  selected: boolean;
  onToggle: (id: string) => void;
  onRequestDelete: (doc: DocumentItem) => void;
}

export default function SelectableDocumentCard({ doc, selected, onToggle, onRequestDelete }: Props) {
  const status = STATUS[doc.status];
  const selectable = doc.status === "completed";

  return (
    <motion.div
      variants={fadeInUp}
      layout
      className={cn(
        "group relative rounded-xl border p-4 shadow-sm transition",
        selected
          ? "border-accent/60 bg-accent/5 shadow-card"
          : "border-line bg-card hover:border-hairline-strong hover:shadow-card"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={() => selectable && onToggle(doc.id)}
          disabled={!selectable}
          role="checkbox"
          aria-checked={selected}
          aria-label={selectable ? `Select ${doc.filename}` : `${doc.filename} is not ready`}
          className={cn(
            "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] bg-card transition",
            selected
              ? "border-accent bg-accent text-white"
              : selectable
                ? "border-hairline-strong hover:border-accent"
                : "cursor-not-allowed border-hairline-strong opacity-40"
          )}
        >
          {selected && <Check size={13} aria-hidden />}
        </button>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card2 text-muted">
          <FileText size={18} aria-hidden />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[13.5px] font-medium text-content" title={doc.filename}>
            {doc.filename}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-subtle">
            <span className="rounded bg-card2 px-[5px] py-0.5 text-[10px] text-muted">
              {fileTypeLabel(doc.file_type)}
            </span>
            <span>{formatBytes(doc.file_size)}</span>
            <span aria-hidden>·</span>
            <span>{formatDate(doc.created_at)}</span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                status.text
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} aria-hidden />
              {status.label}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-end gap-1">
        <a
          href={documentFileUrl(doc.id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-card2 hover:text-content"
          aria-label={`View ${doc.filename}`}
        >
          <ExternalLink size={13} aria-hidden /> View
        </a>
        <button
          onClick={() => onRequestDelete(doc)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
          aria-label={`Delete ${doc.filename}`}
        >
          <Trash2 size={13} aria-hidden /> Delete
        </button>
      </div>
    </motion.div>
  );
}
