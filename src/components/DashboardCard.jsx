import React from "react";
import { motion } from "framer-motion";

export default function DashboardCard({
    title,
    badge,
    rightAction,
    accent = "cyan",
    className = "",
    children,
}) {
    const accentMap = {
        cyan: {
            border: "border-cyan-500/20 hover:border-cyan-400/35",
            corner: "border-cyan-400/50",
            badge: "bg-cyan-500/10 text-cyan-300 border-cyan-400/25",
            dot: "bg-cyan-400",
        },
        amber: {
            border: "border-amber-500/25 hover:border-amber-400/40",
            corner: "border-amber-400/55",
            badge: "bg-amber-500/10 text-amber-300 border-amber-400/25",
            dot: "bg-amber-400",
        },
        emerald: {
            border: "border-emerald-500/20 hover:border-emerald-400/35",
            corner: "border-emerald-400/50",
            badge: "bg-emerald-500/10 text-emerald-300 border-emerald-400/25",
            dot: "bg-emerald-400",
        },
        sky: {
            border: "border-sky-500/25 hover:border-sky-400/40",
            corner: "border-sky-400/55",
            badge: "bg-sky-500/10 text-sky-300 border-sky-400/25",
            dot: "bg-sky-400",
        },
        violet: {
            border: "border-violet-500/25 hover:border-violet-400/40",
            corner: "border-violet-400/55",
            badge: "bg-violet-500/10 text-violet-300 border-violet-400/25",
            dot: "bg-violet-400",
        },
        rose: {
            border: "border-rose-500/25 hover:border-rose-400/40",
            corner: "border-rose-400/55",
            badge: "bg-rose-500/10 text-rose-300 border-rose-400/25",
            dot: "bg-rose-400",
        },
    };

    const s = accentMap[accent] || accentMap.cyan;

    return (
        <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={`relative rounded-xl border bg-[#060d18]/90 backdrop-blur-md ${s.border} p-3.5 shadow-[0_0_30px_rgba(0,0,0,0.45)] ${className}`}
        >
            {/* Subtle HUD Corners */}
            <span className={`pointer-events-none absolute top-1 left-1 h-2 w-2 border-t border-l ${s.corner}`} />
            <span className={`pointer-events-none absolute top-1 right-1 h-2 w-2 border-t border-r ${s.corner}`} />
            <span className={`pointer-events-none absolute bottom-1 left-1 h-2 w-2 border-b border-l ${s.corner}`} />
            <span className={`pointer-events-none absolute bottom-1 right-1 h-2 w-2 border-b border-r ${s.corner}`} />

            {(title || badge || rightAction) && (
                <div className="mb-2.5 shrink-0 flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />
                        <h2 className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">
                            {title}
                        </h2>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {badge && (
                            <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-wider ${s.badge}`}>
                                {badge}
                            </span>
                        )}
                        {rightAction}
                    </div>
                </div>
            )}

            {children}
        </motion.section>
    );
}