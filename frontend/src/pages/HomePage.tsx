import { motion } from "framer-motion";
import {
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  FileText,
  FolderOpen,
  ListChecks,
  Loader2,
  MessagesSquare,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CountUp from "@/components/common/CountUp";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useSessions } from "@/hooks/useSessions";
import { fadeInUp, listStagger } from "@/lib/motion";
import { createSession, toApiError } from "@/services/api";
import { fileTypeLabel, formatDate } from "@/lib/utils";

const STAT_CARDS = [
  { key: "documents", label: "Documents", icon: FileText, accent: "text-accent bg-brand-500/15" },
  { key: "ready_documents", label: "Ready", icon: CheckCircle2, accent: "text-emerald-600 dark:text-emerald-300 bg-emerald-500/15" },
  { key: "chat_sessions", label: "Chat Sessions", icon: MessagesSquare, accent: "text-accent bg-brand-500/15" },
  { key: "questions", label: "Questions Asked", icon: FolderOpen, accent: "text-accent bg-brand-500/15" },
] as const;

const EXAMPLES = [
  { label: "Summarize the key points of my document", icon: FileText },
  { label: "What are the main requirements mentioned?", icon: ListChecks },
  { label: "Explain this topic in simple terms", icon: Sparkles },
  { label: "Find important dates and deadlines", icon: CalendarClock },
] as const;

function timeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return "Morning";
  if (h < 18) return "Afternoon";
  return "Evening";
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { documents, stats, addToast, refreshDocuments, refreshStats } = useApp();
  const { sessions } = useSessions();

  const [prompt, setPrompt] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    void refreshDocuments();
    void refreshStats();
  }, [refreshDocuments, refreshStats]);

  const recentDocs = documents.slice(0, 5);
  const recentChats = sessions.slice(0, 5);
  const firstName = (user?.name ?? "there").split(" ")[0];

  const quickStart = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || starting) return;
      const readyIds = documents.filter((d) => d.status === "completed").map((d) => d.id);
      if (readyIds.length === 0) {
        addToast("info", "Upload a document first, then you can chat with it.");
        navigate("/app/documents");
        return;
      }
      setStarting(true);
      try {
        const session = await createSession(readyIds, q.slice(0, 60));
        navigate(`/app/chat/${session.id}`, { state: { initialQuestion: q } });
      } catch (err) {
        addToast("error", toApiError(err).message);
        setStarting(false);
      }
    },
    [documents, starting, addToast, navigate]
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[720px] px-4 py-12 sm:px-6 lg:py-14">
        {/* Greeting + composer */}
        <motion.div variants={fadeInUp} initial="hidden" animate="show">
          <div className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent">
              Private Reading Workspace
            </p>
            <h1 className="mt-3 font-serif text-[clamp(1.875rem,4vw,2.5rem)] font-medium tracking-tight text-content">
              Good {timeOfDay()}, {firstName}
            </h1>
            <p className="mt-2 text-[15px] text-muted">
              Ask a question about your documents, or pick a prompt to begin.
            </p>
          </div>

          {/* Prompt composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void quickStart(prompt);
            }}
            className="mt-8 rounded-2xl border border-line bg-card p-4 shadow-card transition focus-within:border-accent focus-within:shadow-glow"
          >
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void quickStart(prompt);
                }
              }}
              placeholder="Ask your documents a question or make a request..."
              className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-content placeholder:text-subtle focus:outline-none"
            />
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/app/documents")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg px-3 py-1.5 text-xs font-medium text-muted transition hover:border-hairline-strong hover:text-content"
                >
                  <Upload size={14} aria-hidden /> Attach
                </button>
                <span className="text-xs text-muted">
                  {documents.filter((d) => d.status === "completed").length}{" "}
                  {documents.filter((d) => d.status === "completed").length === 1 ? "document" : "documents"} selected
                </span>
              </div>
              <button
                type="submit"
                disabled={starting || !prompt.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send"
              >
                {starting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ArrowUp size={16} aria-hidden />}
              </button>
            </div>
          </form>
        </motion.div>

        {/* Suggested Prompts */}
        <div className="mt-10">
          <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">
            Suggested Prompts
          </p>
          <motion.div
            variants={listStagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {EXAMPLES.map((ex) => (
              <motion.button
                key={ex.label}
                variants={fadeInUp}
                onClick={() => void quickStart(ex.label)}
                disabled={starting}
                className="group flex items-start gap-3 rounded-xl border border-line bg-card p-4 text-left shadow-sm transition hover:border-hairline-strong hover:bg-card2 hover:shadow-card disabled:opacity-60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card2 text-muted transition group-hover:bg-accent/10 group-hover:text-accent">
                  <ex.icon size={16} aria-hidden />
                </span>
                <span className="text-[13.5px] font-medium text-content">{ex.label}</span>
              </motion.button>
            ))}
          </motion.div>
        </div>

        {/* Your Workspace */}
        <div className="mt-10">
          <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">
            Your Workspace
          </p>
          <motion.div
            variants={listStagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {STAT_CARDS.map((card) => (
              <motion.div
                key={card.key}
                variants={fadeInUp}
                className="rounded-xl border border-line bg-card p-4 shadow-sm"
              >
                <div className="mb-2 text-[12px] font-medium text-muted">{card.label}</div>
                <div className="text-[26px] font-semibold tracking-tight tabular-nums text-content">
                  <CountUp value={stats[card.key]} />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Quick actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => navigate("/app/documents")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Upload size={16} aria-hidden /> Upload Document
          </button>
          <button
            onClick={() => navigate("/app/documents")}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-4 py-2.5 text-sm font-semibold text-content transition hover:bg-card2"
          >
            <Plus size={16} aria-hidden /> Start New Chat
          </button>
        </div>

        {/* Recent */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">Recent Documents</p>
              <button
                onClick={() => navigate("/app/documents")}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent transition hover:text-brand-700 dark:hover:text-brand-300"
              >
                View all
              </button>
            </div>
            {recentDocs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-subtle">
                No documents yet.
              </p>
            ) : (
              <div className="space-y-2">
                {recentDocs.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 rounded-xl border border-line bg-card p-3 shadow-sm">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card2 text-muted">
                      <FileText size={16} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-content">{d.filename}</p>
                      <p className="text-[11px] text-subtle">
                        {fileTypeLabel(d.file_type)} · {formatDate(d.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">Recent Chats</p>
            {recentChats.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-subtle">
                No chats yet.
              </p>
            ) : (
              <div className="space-y-2">
                {recentChats.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate(`/app/chat/${s.id}`)}
                    className="flex w-full items-center gap-3 rounded-xl border border-line bg-card p-3 text-left shadow-sm transition hover:border-hairline-strong hover:bg-card2"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card2 text-muted">
                      <MessagesSquare size={16} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-content">{s.title ?? "Untitled chat"}</p>
                      <p className="text-[11px] text-subtle">
                        {s.document_count} doc{s.document_count === 1 ? "" : "s"} · {formatDate(s.updated_at)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
