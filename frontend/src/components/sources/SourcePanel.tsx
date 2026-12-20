import { motion } from "framer-motion";
import { BookOpen, X } from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { documentFileUrl } from "@/services/api";
import { fadeInUp, listStagger } from "@/lib/motion";
import type { Source } from "@/types";

function RelevanceChart({ sources }: { sources: Source[] }) {
  const data = sources.map((s, i) => ({
    name: `[${i + 1}]`,
    label: `${s.document_name}${s.page_number ? ` p${s.page_number}` : ""}`,
    value: Math.round(s.similarity_score * 100),
  }));

  return (
    <div className="mb-4 rounded-xl border border-line bg-card p-3 shadow-sm">
      <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-wide text-subtle">
        Relevance by source
      </p>
      <ResponsiveContainer width="100%" height={Math.max(90, data.length * 30)}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis
            type="category"
            dataKey="name"
            width={28}
            tick={{ fill: "#A8A39A", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(194,106,62,0.08)" }}
            contentStyle={{
              background: "#1F2937",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              fontSize: 12,
              color: "#fff",
            }}
            formatter={(value: number, _n, item) => [`${value}%`, (item?.payload as { label: string })?.label]}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={12}>
            {data.map((_, i) => (
              <Cell key={i} fill="#C26A3E" />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function SourcePanel({ sources, onClose }: { sources: Source[]; onClose?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-card2">
      <div className="flex items-start justify-between border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-content">
            <BookOpen size={16} className="text-accent" aria-hidden /> Sources
            {sources.length > 0 && (
              <span className="rounded-[5px] border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[10.5px] text-accent">
                {sources.length}
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">Verified passages from your documents</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition hover:bg-card hover:text-content lg:hidden"
            aria-label="Close sources"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {sources.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-card text-accent">
              <BookOpen size={26} aria-hidden />
            </div>
            <h3 className="font-serif text-lg font-medium text-content">No sources yet</h3>
            <p className="mt-1.5 max-w-xs text-[13px] text-muted">
              Ask a question to see the exact passages used to answer it.
            </p>
          </div>
        ) : (
          <>
            {sources.length >= 2 && <RelevanceChart sources={sources} />}
            <motion.div variants={listStagger} initial="hidden" animate="show" className="space-y-2.5">
              {sources.map((s, i) => {
                const relevance = Math.round(s.similarity_score * 100);
                return (
                  <motion.a
                    key={s.chunk_id}
                    variants={fadeInUp}
                    href={documentFileUrl(s.document_id) + (s.page_number ? `#page=${s.page_number}` : "")}
                    target="_blank"
                    rel="noreferrer"
                    whileHover={{ y: -2 }}
                    className="block rounded-[10px] border border-line bg-card p-3.5 shadow-sm transition hover:border-accent/40"
                    title={`${s.document_name}${s.page_number ? `, page ${s.page_number}` : ""} · ${relevance}% relevance`}
                    aria-label={`Open ${s.document_name}${s.page_number ? `, page ${s.page_number}` : ""} (relevance ${relevance}%)`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="shrink-0 rounded-[5px] border border-accent/30 bg-accent/10 px-[6px] py-0.5 font-mono text-[10.5px] text-accent">
                        [{i + 1}]
                      </span>
                      <p
                        className="min-w-0 flex-1 truncate font-serif text-[14.5px] font-medium text-content"
                        title={s.document_name}
                      >
                        {s.document_name}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-subtle">
                      {s.page_number != null ? <span>Page {s.page_number}</span> : <span>Document</span>}
                      <span aria-hidden>·</span>
                      <span>{relevance}% relevance</span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-card2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${relevance}%` }} />
                    </div>
                  </motion.a>
                );
              })}
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
