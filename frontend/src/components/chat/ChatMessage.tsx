import { motion } from "framer-motion";
import { AlertCircle, FileText, Sparkles } from "lucide-react";
import { documentFileUrl } from "@/services/api";
import { isRefusal } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ChatMessage as ChatMessageT, Source } from "@/types";
import MarkdownContent from "./MarkdownContent";

const SUGGESTIONS = [
  "topics covered in your documents",
  "specific requirements",
  "policies",
  "procedures",
  "data mentioned in the documents",
];

function SourcePills({ sources }: { sources: Source[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {sources.map((s) => (
        <a
          key={s.chunk_id}
          href={documentFileUrl(s.document_id) + (s.page_number ? `#page=${s.page_number}` : "")}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-[5px] border border-accent/30 bg-accent/10 px-[6px] py-[3px] font-mono text-[10.5px] text-accent transition hover:bg-accent hover:text-white"
          title={`${s.document_name}${s.page_number ? `, page ${s.page_number}` : ""} · ${Math.round(
            s.similarity_score * 100
          )}% relevance`}
        >
          <FileText size={10} aria-hidden />
          <span className="max-w-[140px] truncate">{s.document_name}</span>
          {s.page_number != null && <span className="opacity-80">p{s.page_number}</span>}
        </a>
      ))}
    </div>
  );
}

function NoAnswer() {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 dark:border-amber-400/25 dark:bg-amber-400/10">
      <p className="text-[14px] text-content">
        I couldn't find this information in the provided documents.
      </p>
      <p className="mt-3 text-xs font-medium text-muted">Try asking about:</p>
      <ul className="mt-1.5 space-y-1">
        {SUGGESTIONS.map((s) => (
          <li key={s} className="flex items-center gap-2 text-xs text-muted">
            <span className="h-1 w-1 rounded-full bg-amber-500 dark:bg-amber-400" aria-hidden />
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ChatMessage({ message }: { message: ChatMessageT }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col items-end"
      >
        <div className="max-w-[80%] self-end rounded-[14px_14px_4px_14px] border border-line bg-card2 px-4 py-[11px] text-[14px] leading-relaxed text-content">
          {message.content}
        </div>
        {message.corrected_query && (
          <p
            className="mt-1 px-1 text-[11px] text-muted"
            title={`Original: ${message.original_query ?? message.content}`}
          >
            <Sparkles size={10} className="mr-1 inline" aria-hidden /> Searched as “{message.corrected_query}”
          </p>
        )}
      </motion.div>
    );
  }

  const refused = isRefusal(message.content);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="flex items-start gap-3"
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
          message.error ? "bg-rose-500/15 text-rose-600 dark:text-rose-300" : "bg-brand-600 text-white"
        )}
      >
        {message.error ? <AlertCircle size={15} aria-hidden /> : <Sparkles size={15} aria-hidden />}
      </span>

      <div className="min-w-0 max-w-[85%] sm:max-w-[80%]">
        {refused ? (
          <NoAnswer />
        ) : message.error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[14px] leading-relaxed text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-100">
            <MarkdownContent content={message.content} />
          </div>
        ) : (
          <div className="text-[14.5px] leading-[1.68] text-content">
            <MarkdownContent content={message.content} />
          </div>
        )}

        {!refused && message.sources && message.sources.length > 0 && (
          <SourcePills sources={message.sources} />
        )}
      </div>
    </motion.div>
  );
}
