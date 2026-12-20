import { motion } from "framer-motion";
import { ExternalLink, FileText, Trash2 } from "lucide-react";
import { documentFileUrl } from "@/services/api";
import { cn, fileTypeLabel, formatBytes, formatDate } from "@/lib/utils";
import { fadeInUp } from "@/lib/motion";
import type { DocumentItem, DocumentStatus } from "@/types";

const STATUS_STYLES: Record<DocumentStatus, { dot: string; label: string; text: string }> = {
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

interface DocumentCardProps {
  doc: DocumentItem;
  onRequestDelete: (doc: DocumentItem) => void;
  compact?: boolean;
}

export default function DocumentCard({ doc, onRequestDelete, compact = false }: DocumentCardProps) {
  const status = STATUS_STYLES[doc.status];

  return (
    <motion.div
      variants={fadeInUp}
      layout
      whileHover={{ y: -2 }}
      className={cn(
        "group relative rounded-xl border border-line bg-card p-3 shadow-sm transition hover:border-hairline-strong hover:shadow-card",
        !compact && "sm:p-4"
      )}
    >
      <div className="flex items-start gap-3">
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
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                status.text
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} aria-hidden />
              {status.label}
            </span>
            {doc.status === "completed" && doc.total_chunks > 0 && (
              <span className="font-mono text-[11px] text-subtle">{doc.total_chunks} chunks</span>
            )}
            {doc.status === "completed" && doc.page_count ? (
              <span className="font-mono text-[11px] text-subtle">{doc.page_count}p</span>
            ) : null}
          </div>
          {doc.status === "failed" && doc.error_message && (
            <p className="mt-1.5 text-[11px] text-rose-700 dark:text-rose-300">{doc.error_message}</p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-2 flex items-center justify-end gap-1">
        <a
          href={documentFileUrl(doc.id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-card2 hover:text-content focus-visible:bg-card2"
          aria-label={`View ${doc.filename}`}
        >
          <ExternalLink size={13} aria-hidden /> View
        </a>
        <button
          onClick={() => onRequestDelete(doc)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 focus-visible:bg-rose-500/10"
          aria-label={`Delete ${doc.filename}`}
        >
          <Trash2 size={13} aria-hidden /> Delete
        </button>
      </div>
    </motion.div>
  );
}
