import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
    Activity,
    CloudDrizzle,
    CloudFog,
    CloudLightning,
    CloudMoon,
    CloudRain,
    CloudSun,
    Cpu,
    MapPin,
    Mic,
    MicOff,
    Plus,
    Radio,
    Send,
    Sun,
    Wind,
    Zap,
} from "lucide-react";
import DashboardCard from "./DashboardCard";
import Sparkline from "./Sparkline";
import { PERSONA_ORDER, PERSONAS } from "../utils/personas";
import { FALLBACK_WEATHER, fetchRahimYarKhanWeather } from "../services/weatherService";
import {
    computeReactiveTelemetry,
    measureLivePingMs,
    probeLocalSystemStats,
    readBrowserHardwareInfo,
} from "../services/telemetryService";

const MODES = ["Standby", "Listening", "Processing", "Diagnostic"];
const UNIT_STORAGE_KEY = "jarvis_temp_unit_v1";
const FILTER_STORAGE_KEY = "jarvis_directives_filter_v1";

function loadStoredValue(key, allowed, fallback) {
    try {
        const val = localStorage.getItem(key);
        return allowed.includes(val) ? val : fallback;
    } catch {
        return fallback;
    }
}

function WeatherSlotIcon({ code, sizeClass = "h-3.5 w-3.5" }) {
    if (code === 0) return <CloudMoon className={`${sizeClass} text-cyan-300`} />;
    if ([1, 2, 3].includes(code)) return <CloudSun className={`${sizeClass} text-amber-300`} />;
    if ([45, 48].includes(code)) return <CloudFog className={`${sizeClass} text-slate-300`} />;
    if ([51, 53, 55, 56, 57].includes(code)) {
        return <CloudDrizzle className={`${sizeClass} text-cyan-300`} />;
    }
    if ([61, 63, 65, 80, 81, 82].includes(code)) {
        return <CloudRain className={`${sizeClass} text-sky-400`} />;
    }
    if ([95, 96, 99].includes(code)) {
        return <CloudLightning className={`${sizeClass} text-amber-400`} />;
    }
    return <Sun className={`${sizeClass} text-amber-300`} />;
}

export default function JarvisDisplay({
    mode: controlledMode,
    onModeChange,
    tasks: controlledTasks,
    onAddTaskItem,
    onToggleTaskItem,
    lastLog: controlledLastLog,
    onUserTalk,
    onContextUpdate,
    isListening = false,
    isLiveMode = false,
    isSpeaking = false,
    isAiThinking = false,
    personaId = "jarvis",
    onSelectPersona,
    hasWelcomedVoice = false,
    voiceError = "",
    micDeviceLabel = "",
    onWakeUpJarvis,
    onToggleLiveMode,
    onToggleListening,
    speechSupported = false,
    chatPanel = null,
}) {
    const activePersona = PERSONAS[personaId] || PERSONAS.jarvis;
    const isCoreActive = isSpeaking || isListening || isAiThinking;
    const [internalMode, setInternalMode] = useState("Standby");
    const mode = controlledMode ?? internalMode;
    const [now, setNow] = useState(() => new Date());
    const [unit, setUnit] = useState(() => loadStoredValue(UNIT_STORAGE_KEY, ["C", "F"], "C"));
    const [filter, setFilter] = useState(() =>
        loadStoredValue(FILTER_STORAGE_KEY, ["ALL", "ACTIVE", "DONE"], "ALL")
    );

    const hwInfo = useMemo(() => readBrowserHardwareInfo(), []);
    const livePingRef = useRef(hwInfo.netRtt);
    const localDaemonAvailableRef = useRef(null);

    const [metrics, setMetrics] = useState(() => ({
        cpu: 45,
        memory: hwInfo.ramGb ? Math.max(35, Math.min(72, 76 - hwInfo.ramGb * 2)) : 58,
        neural: 53,
        latency: hwInfo.netRtt ?? 28,
        throughput: hwInfo.downlinkMbps ? Math.round(hwInfo.downlinkMbps * 100) : 748,
        source: "BROWSER",
    }));

    const [cpuTrace, setCpuTrace] = useState([42, 46, 44, 48, 45, 47, 45]);
    const [neuralTrace, setNeuralTrace] = useState([50, 54, 52, 56, 55, 53, 53]);

    const [weather, setWeather] = useState(FALLBACK_WEATHER);

    const [internalTasks, setInternalTasks] = useState([
        { id: 1, title: "Sync local HUD telemetry bus", priority: "HIGH", done: false },
        { id: 2, title: "Verify Rahim Yar Khan weather API", priority: "MED", done: true },
    ]);
    const tasks = controlledTasks ?? internalTasks;

    const [newTask, setNewTask] = useState("");
    const [newPriority, setNewPriority] = useState("MED");
    const [directiveInput, setDirectiveInput] = useState("");
    const [internalLastLog, setInternalLastLog] = useState("Core protocol Standby par hai.");
    const lastLog = controlledLastLog ?? internalLastLog;

    useEffect(() => {
        try {
            localStorage.setItem(UNIT_STORAGE_KEY, unit);
        } catch {
            // Ignore storage errors
        }
    }, [unit]);

    useEffect(() => {
        try {
            localStorage.setItem(FILTER_STORAGE_KEY, filter);
        } catch {
            // Ignore storage errors
        }
    }, [filter]);

    useEffect(() => {
        if (onContextUpdate) {
            onContextUpdate({ metrics, weather, unit });
        }
    }, [metrics, weather, unit, onContextUpdate]);

    // Live clock
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    // Measure external uplink ping periodically
    useEffect(() => {
        let mounted = true;
        async function checkPing() {
            const ping = await measureLivePingMs();
            if (mounted && ping !== null) {
                livePingRef.current = ping;
            }
        }
        checkPing();
        const pingTimer = setInterval(checkPing, 15000);
        return () => {
            mounted = false;
            clearInterval(pingTimer);
        };
    }, []);

    // Telemetry loop: prefers local stats daemon if reachable, otherwise real browser + reactive telemetry
    useEffect(() => {
        let mounted = true;

        async function tickTelemetry() {
            let localStats = null;
            if (localDaemonAvailableRef.current !== false) {
                localStats = await probeLocalSystemStats();
                localDaemonAvailableRef.current = Boolean(localStats);
            }

            if (!mounted) return;

            setMetrics((prev) => {
                const next =
                    localStats ||
                    computeReactiveTelemetry(prev, mode, hwInfo, livePingRef.current);

                setCpuTrace((hist) => [...hist.slice(-23), next.cpu]);
                setNeuralTrace((hist) => [...hist.slice(-23), next.neural]);
                return next;
            });
        }

        tickTelemetry();
        const interval = setInterval(tickTelemetry, 2400);

        return () => {
            mounted = false;
            clearInterval(interval);
        };
    }, [mode, hwInfo]);

    // Free Open-Meteo API for Rahim Yar Khan (no key required)
    useEffect(() => {
        let mounted = true;

        async function loadWeather() {
            const result = await fetchRahimYarKhanWeather();
            if (!mounted) return;
            if (result) {
                setWeather(result.weather);
                livePingRef.current = result.pingMs;
            } else {
                setWeather((prev) => ({ ...prev, isLive: false }));
            }
        }

        loadWeather();
        const poll = setInterval(loadWeather, 10 * 60 * 1000);
        return () => {
            mounted = false;
            clearInterval(poll);
        };
    }, []);

    const toDisplayTemp = (c) => (unit === "C" ? `${c}°` : `${Math.round((c * 9) / 5 + 32)}°`);

    const handleSetMode = (m) => {
        if (onModeChange) {
            onModeChange(m);
        } else {
            setInternalMode(m);
            setInternalLastLog(`Core protocol ${m} par shift kar diya gaya hai.`);
        }
    };

    const handleSendDirective = (e) => {
        e.preventDefault();
        const cmd = directiveInput.trim();
        if (!cmd) return;

        if (onUserTalk) {
            onUserTalk(cmd, "directive");
        } else {
            const lower = cmd.toLowerCase();
            if (lower.includes("diag")) handleSetMode("Diagnostic");
            else if (lower.includes("listen")) handleSetMode("Listening");
            else if (lower.includes("process")) handleSetMode("Processing");
            else if (lower.includes("standby")) handleSetMode("Standby");
            else {
                setInternalTasks((prev) => [
                    { id: Date.now(), title: cmd, priority: "HIGH", done: false },
                    ...prev,
                ]);
                setInternalLastLog(`Directive save ho gaya: "${cmd}"`);
            }
        }
        setDirectiveInput("");
    };

    const handleAddTask = (e) => {
        e.preventDefault();
        const t = newTask.trim();
        if (!t) return;
        if (onAddTaskItem) {
            onAddTaskItem(t, newPriority);
        } else {
            setInternalTasks((prev) => [
                { id: Date.now(), title: t, priority: newPriority, done: false },
                ...prev,
            ]);
            setInternalLastLog(`Naya directive add hua: ${t}`);
        }
        setNewTask("");
    };

    const toggleTask = (id) => {
        if (onToggleTaskItem) {
            onToggleTaskItem(id);
        } else {
            setInternalTasks((prev) =>
                prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
            );
        }
    };

    const filteredTasks = useMemo(() => {
        if (filter === "ACTIVE") return tasks.filter((t) => !t.done);
        if (filter === "DONE") return tasks.filter((t) => t.done);
        return tasks;
    }, [tasks, filter]);

    const completedCount = tasks.filter((t) => t.done).length;
    const completionPct = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

    const isDiag = mode === "Diagnostic";
    const ringBorder = isDiag ? "border-amber-400/55" : activePersona.borderColor;
    const coreText = isDiag ? "text-amber-300" : activePersona.textColor;

    return (
        <div className="min-h-screen lg:h-screen lg:max-h-screen w-full bg-[#03070e] text-slate-100 p-3 lg:p-4 selection:bg-cyan-400/25 lg:overflow-hidden flex flex-col">
            {/* Subtle Tactical Grid */}
            <div
                className="pointer-events-none fixed inset-0 opacity-25"
                style={{
                    backgroundImage:
                        "linear-gradient(to right, rgba(34,211,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.06) 1px, transparent 1px)",
                    backgroundSize: "32px 32px",
                }}
            />

            <div className="relative z-10 mx-auto w-full max-w-[1600px] flex-1 min-h-0 flex flex-col gap-3">
                {/* Top Compact Header Bar */}
                <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/20 bg-[#060d18]/90 px-4 py-2 backdrop-blur-md">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10">
                            <Radio className="h-3.5 w-3.5 text-cyan-300" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold tracking-[0.2em] text-slate-100">
                                    {activePersona.badge}
                                </span>
                                <span className="rounded border border-cyan-400/25 bg-cyan-500/10 px-1.5 py-0.2 font-mono text-[9px] text-cyan-300">
                                    MK IV HUD
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-tight">
                                {activePersona.subtitle}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {onWakeUpJarvis && (
                            <button
                                type="button"
                                onClick={onWakeUpJarvis}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                                    isLiveMode
                                        ? "border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.28)]"
                                        : hasWelcomedVoice
                                          ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                          : "animate-pulse border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                                }`}
                                title={`${activePersona.name} ko uthayein aur live baat shuru karein`}
                            >
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        isLiveMode
                                            ? "bg-cyan-300 animate-ping"
                                            : hasWelcomedVoice
                                              ? "bg-emerald-400 animate-pulse"
                                              : "bg-amber-300 animate-pulse"
                                    }`}
                                />
                                {isLiveMode
                                    ? "LIVE BAAT ON"
                                    : hasWelcomedVoice
                                      ? "NEURAL LINK ACTIVE"
                                      : `WAKE UP ${activePersona.badge}`}
                            </button>
                        )}

                        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-right font-mono tabular-nums">
                            <div className="text-xs font-semibold text-slate-100 leading-tight">
                                {now.toLocaleTimeString([], { hour12: true })}
                            </div>
                            <div className="text-[10px] text-slate-400 leading-tight">
                                {now.toLocaleDateString([], {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                })}
                            </div>
                        </div>

                        <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
                            <Zap className="h-3 w-3 text-cyan-400" /> {hwInfo.cores}C HUD
                        </span>
                    </div>
                </header>

                {/* Main Responsive 4-Column HUD Grid */}
                <main
                    className={`flex-1 min-h-0 grid grid-cols-1 gap-3 items-stretch ${
                        chatPanel
                            ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.15fr)]"
                            : "lg:grid-cols-12"
                    }`}
                >
                    {/* LEFT: System Diagnostics */}
                    <DashboardCard
                        title="System Diagnostics"
                        badge={metrics.source}
                        accent={isDiag ? "amber" : "cyan"}
                        className={`${chatPanel ? "" : "lg:col-span-3"} flex flex-col justify-between min-h-0 overflow-y-auto`}
                    >
                        <div className="space-y-3 font-mono text-xs tabular-nums">
                            <div>
                                <div className="mb-1 flex justify-between text-[11px]">
                                    <span className="flex items-center gap-1.5 text-slate-300">
                                        <Cpu className="h-3.5 w-3.5 text-cyan-400" /> CPU Core Allocation
                                    </span>
                                    <span className="text-cyan-300 font-semibold">{metrics.cpu}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all duration-500"
                                        style={{ width: `${metrics.cpu}%` }}
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="mb-1 flex justify-between text-[11px]">
                                    <span className="flex items-center gap-1.5 text-slate-300">
                                        <Activity className="h-3.5 w-3.5 text-emerald-400" /> Quantum Memory Buffer
                                    </span>
                                    <span className="text-emerald-300 font-semibold">{metrics.memory}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
                                        style={{ width: `${metrics.memory}%` }}
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="mb-1 flex justify-between text-[11px]">
                                    <span className="flex items-center gap-1.5 text-slate-300">
                                        <Zap className="h-3.5 w-3.5 text-amber-400" /> Neural Matrix Load
                                    </span>
                                    <span className="text-amber-300 font-semibold">{metrics.neural}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500"
                                        style={{ width: `${metrics.neural}%` }}
                                    />
                                </div>
                            </div>

                            {/* Live Animated SVG Sparkline Trace Boxes */}
                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
                                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                                        <span>CPU TRACE</span>
                                        <span className="text-cyan-300">{metrics.cpu}%</span>
                                    </div>
                                    <Sparkline
                                        values={cpuTrace}
                                        stroke="#22d3ee"
                                        fill="rgba(34,211,238,0.16)"
                                    />
                                </div>

                                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
                                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                                        <span>NEURAL TRACE</span>
                                        <span className="text-amber-300">{metrics.neural}%</span>
                                    </div>
                                    <Sparkline
                                        values={neuralTrace}
                                        stroke="#fbbf24"
                                        fill="rgba(251,191,36,0.16)"
                                    />
                                </div>
                            </div>

                            {/* Bottom Stat Pair */}
                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5">
                                    <div className="text-[10px] text-slate-400">Uplink Latency</div>
                                    <div className="mt-0.5 text-sm font-bold text-slate-100">
                                        {metrics.latency} <span className="text-[10px] font-normal text-slate-400">ms</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5">
                                    <div className="text-[10px] text-slate-400">Throughput</div>
                                    <div className="mt-0.5 text-sm font-bold text-slate-100">
                                        {metrics.throughput} <span className="text-[10px] font-normal text-slate-400">Mb/s</span>
                                    </div>
                                </div>
                            </div>

                            {/* Real Browser Hardware Bar */}
                            <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[10px] text-slate-400">
                                <span>HW: {hwInfo.cores} Logical Cores</span>
                                <span>{hwInfo.ramGb ? `${hwInfo.ramGb} GB RAM` : "RAM Guarded"}</span>
                            </div>
                        </div>
                    </DashboardCard>

                    {/* CENTER: Core Synthesis */}
                    <DashboardCard
                        title="Core Synthesis"
                        badge={`${activePersona.badge} • ${mode.toUpperCase()}`}
                        accent={isDiag ? "amber" : activePersona.accent}
                        className={`${chatPanel ? "" : "lg:col-span-6"} flex flex-col justify-between min-h-0 overflow-y-auto`}
                    >
                        <div className="flex flex-1 flex-col items-center justify-center py-2">
                            {/* Animated Ring Core with Reactive Voice/Answer Glow */}
                            <button
                                type="button"
                                onClick={() => {
                                    const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
                                    handleSetMode(next);
                                }}
                                className="group relative flex h-44 w-44 items-center justify-center rounded-full focus:outline-none"
                                title="Click to cycle protocol mode"
                            >
                                {/* Reactive Outer Aura (bright when speaking/answering/listening, calm when idle) */}
                                <motion.div
                                    animate={{
                                        scale: isCoreActive ? [1, 1.14, 1] : 0.96,
                                        opacity: isSpeaking ? [0.6, 0.95, 0.6] : isCoreActive ? [0.35, 0.65, 0.35] : 0.14,
                                    }}
                                    transition={{
                                        repeat: isCoreActive ? Infinity : 0,
                                        duration: isSpeaking ? 0.9 : 1.6,
                                        ease: "easeInOut",
                                    }}
                                    className={`pointer-events-none absolute -inset-3 rounded-full blur-xl ${activePersona.glowBg}`}
                                />

                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: isCoreActive || mode === "Processing" ? 4.5 : 18,
                                        ease: "linear",
                                    }}
                                    className={`absolute inset-0 rounded-full border border-dashed ${ringBorder}`}
                                />
                                <motion.div
                                    animate={{ rotate: -360 }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: isCoreActive || mode === "Listening" ? 5.5 : 12,
                                        ease: "linear",
                                    }}
                                    className={`absolute inset-3.5 rounded-full border-t-2 border-b-2 ${ringBorder}`}
                                />
                                <div
                                    className={`relative flex h-28 w-28 flex-col items-center justify-center rounded-full border border-white/15 bg-[#050c17] transition-shadow duration-300 ${
                                        isCoreActive ? activePersona.glowRing : activePersona.idleRing
                                    }`}
                                >
                                    <span className={`font-mono text-xs font-bold tracking-[0.22em] ${coreText}`}>
                                        {activePersona.badge}
                                    </span>
                                    <span className="mt-0.5 text-[11px] text-slate-400">
                                        {isSpeaking ? "Speaking" : isAiThinking ? "Thinking" : mode}
                                    </span>

                                    {/* Voice & Answer Reactive Equalizer Lights */}
                                    <div className="mt-2 flex h-4 items-center gap-1">
                                        {[0.55, 0.95, 0.7, 1.0, 0.75, 0.9, 0.5].map((scale, idx) => (
                                            <motion.span
                                                key={idx}
                                                animate={
                                                    isCoreActive
                                                        ? {
                                                              height: [
                                                                  "4px",
                                                                  `${Math.round(scale * (isSpeaking ? 15 : 11))}px`,
                                                                  "4px",
                                                              ],
                                                              opacity: [0.55, 1, 0.55],
                                                          }
                                                        : { height: "4px", opacity: 0.25 }
                                                }
                                                transition={{
                                                    repeat: isCoreActive ? Infinity : 0,
                                                    duration: isSpeaking ? 0.52 : 0.85,
                                                    delay: idx * 0.08,
                                                    ease: "easeInOut",
                                                }}
                                                className={`w-1 rounded-full ${activePersona.barColor}`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </button>

                            <p className="mt-3 text-center text-xs text-slate-400">
                                {isSpeaking
                                    ? `${activePersona.name} bol raha hai...`
                                    : isAiThinking
                                      ? `${activePersona.name} soch raha hai...`
                                      : isListening
                                        ? `Mic ON (${micDeviceLabel || "Listening"}) — ab bolein...`
                                        : "Awaaz ya Roman Urdu hukam ka intezar hai"}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-center font-mono text-[11px] text-cyan-300/80">
                                &gt; {lastLog}
                            </p>
                            {voiceError && (
                                <p className="mt-1.5 rounded-md border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-center font-mono text-[10px] text-amber-300">
                                    {voiceError}
                                </p>
                            )}

                            {/* 5-Persona Voice Switcher */}
                            {onSelectPersona && (
                                <div className="mt-2.5 flex flex-wrap justify-center gap-1">
                                    {PERSONA_ORDER.map((pid) => {
                                        const p = PERSONAS[pid];
                                        const selected = pid === personaId;
                                        return (
                                            <button
                                                key={pid}
                                                type="button"
                                                onClick={() => onSelectPersona(pid)}
                                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
                                                    selected
                                                        ? `${p.borderColor} bg-white/10 ${p.textColor} font-semibold`
                                                        : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/25 hover:text-slate-200"
                                                }`}
                                            >
                                                {p.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {onToggleLiveMode && (
                                <button
                                    type="button"
                                    onClick={onToggleLiveMode}
                                    disabled={!speechSupported}
                                    className={`mt-2.5 inline-flex items-center gap-2 rounded-lg border px-4 py-1.5 font-mono text-[11px] transition ${
                                        !speechSupported
                                            ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-slate-500"
                                            : isLiveMode
                                              ? "border-rose-400/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                                              : "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.16)] hover:bg-cyan-500/25"
                                    }`}
                                >
                                    {isLiveMode ? (
                                        <>
                                            <MicOff className="h-3.5 w-3.5" /> Live Baat Band Karein
                                        </>
                                    ) : (
                                        <>
                                            <Mic className="h-3.5 w-3.5" /> {activePersona.name} Uth Jao (Live Baat)
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        <div>
                            {/* 2x2 Mode Buttons */}
                            <div className="mt-2 grid grid-cols-2 gap-2">
                                {MODES.map((m) => {
                                    const active = mode === m;
                                    return (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => handleSetMode(m)}
                                            className={`rounded-lg border px-3 py-2 font-mono text-xs transition ${
                                                active
                                                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 font-semibold"
                                                    : "border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25 hover:bg-white/[0.05]"
                                            }`}
                                        >
                                            {m}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Directive Command Bar */}
                            <form onSubmit={handleSendDirective} className="mt-2.5 flex gap-2">
                                {onToggleListening && (
                                    <button
                                        type="button"
                                        onClick={onToggleListening}
                                        disabled={!speechSupported}
                                        title={
                                            !speechSupported
                                                ? "Voice support available nahi hai"
                                                : isListening
                                                  ? "Mic band karein"
                                                  : "Bol kar baat karein"
                                        }
                                        className={`inline-flex shrink-0 items-center justify-center rounded-lg border px-2.5 py-2 transition ${
                                            !speechSupported
                                                ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-slate-600"
                                                : isListening
                                                  ? "animate-pulse border-rose-400 bg-rose-500/25 text-rose-200"
                                                  : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                                        }`}
                                    >
                                        {isListening ? (
                                            <MicOff className="h-3.5 w-3.5" />
                                        ) : (
                                            <Mic className="h-3.5 w-3.5" />
                                        )}
                                    </button>
                                )}
                                <input
                                    type="text"
                                    value={directiveInput}
                                    onChange={(e) => setDirectiveInput(e.target.value)}
                                    placeholder="Issue directive (e.g. run diagnostic)..."
                                    className="w-full min-w-0 rounded-lg border border-white/10 bg-[#040912] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 font-mono text-xs text-cyan-200 hover:bg-cyan-500/25"
                                >
                                    <Send className="h-3.5 w-3.5" /> Send
                                </button>
                            </form>
                        </div>
                    </DashboardCard>

                    {/* RIGHT-INNER: Weather + Active Directives */}
                    <div className={`${chatPanel ? "" : "lg:col-span-3"} flex flex-col gap-3 min-h-0`}>
                        <DashboardCard
                            accent="emerald"
                            className="shrink-0"
                            rightAction={
                                <button
                                    type="button"
                                    onClick={() => setUnit((u) => (u === "C" ? "F" : "C"))}
                                    className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 hover:border-cyan-400/40 tabular-nums"
                                >
                                    °{unit}
                                </button>
                            }
                        >
                            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
                                <span className="flex items-center gap-1 font-medium">
                                    <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                                    {weather.city}
                                </span>
                                <span
                                    className={`font-mono text-[10px] ${
                                        weather.isLive ? "text-emerald-300" : "text-amber-300"
                                    }`}
                                >
                                    {weather.isLive ? "LIVE" : "CACHED"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                                <div className="flex items-center gap-2.5">
                                    <WeatherSlotIcon
                                        code={weather.slots[0]?.code ?? 0}
                                        sizeClass="h-7 w-7"
                                    />
                                    <div>
                                        <div className="font-mono text-2xl font-bold tabular-nums text-slate-100 leading-none">
                                            {toDisplayTemp(weather.tempC)}
                                        </div>
                                        <div className="mt-1 text-[11px] text-slate-400">{weather.condition}</div>
                                    </div>
                                </div>

                                <div className="text-right font-mono text-[10px] text-slate-400 tabular-nums space-y-0.5">
                                    <div>{weather.humidity}% Hum</div>
                                    <div className="flex items-center justify-end gap-1">
                                        <Wind className="h-3 w-3 text-cyan-400" /> {weather.wind} km/h
                                    </div>
                                </div>
                            </div>

                            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center font-mono text-[10px] tabular-nums">
                                {weather.slots.map((slot) => (
                                    <div
                                        key={slot.time}
                                        className="rounded-md border border-white/[0.06] bg-white/[0.02] py-1.5"
                                    >
                                        <div className="text-slate-400">{slot.time}</div>
                                        <div className="my-1 flex justify-center">
                                            <WeatherSlotIcon code={slot.code} />
                                        </div>
                                        <div className="text-slate-200 font-semibold">
                                            {toDisplayTemp(slot.tempC)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            title="Active Directives"
                            className="flex-1 min-h-0 flex flex-col"
                            rightAction={
                                <div className="flex gap-1 font-mono text-[9px]">
                                    {["ALL", "ACTIVE", "DONE"].map((tab) => (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setFilter(tab)}
                                            className={`rounded px-1.5 py-0.5 ${
                                                filter === tab
                                                    ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                                                    : "text-slate-400 hover:text-slate-200"
                                            }`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            }
                        >
                            <div className="flex flex-1 min-h-0 flex-col">
                                <div className="mb-2 shrink-0 flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                                    <span>
                                        {completedCount}/{tasks.length} completed ({completionPct}%)
                                    </span>
                                </div>

                                <form onSubmit={handleAddTask} className="mb-2 shrink-0 flex gap-1.5">
                                    <input
                                        type="text"
                                        value={newTask}
                                        onChange={(e) => setNewTask(e.target.value)}
                                        placeholder="New directive..."
                                        className="w-full min-w-0 rounded-md border border-white/10 bg-[#040912] px-2.5 py-1.5 text-[11px] text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                                    />
                                    <select
                                        value={newPriority}
                                        onChange={(e) => setNewPriority(e.target.value)}
                                        className="rounded-md border border-white/10 bg-[#040912] px-1.5 font-mono text-[10px] text-slate-300 focus:outline-none"
                                    >
                                        <option value="LOW">LOW</option>
                                        <option value="MED">MED</option>
                                        <option value="HIGH">HIGH</option>
                                    </select>
                                    <button
                                        type="submit"
                                        className="inline-flex shrink-0 items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 text-cyan-200 hover:bg-cyan-500/25"
                                        aria-label="Add directive"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                    </button>
                                </form>

                                {filteredTasks.length === 0 ? (
                                    <div className="py-5 text-center font-mono text-[11px] text-slate-500">
                                        No directives in {filter.toLowerCase()} queue.
                                    </div>
                                ) : (
                                    <ul className="flex-1 min-h-0 space-y-1.5 overflow-y-auto pr-0.5">
                                        {filteredTasks.map((task) => (
                                            <li key={task.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleTask(task.id)}
                                                    className="flex w-full items-center justify-between gap-2 rounded-md border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-left text-[11px] hover:border-white/15"
                                                >
                                                    <span className={task.done ? "line-through text-slate-500" : "text-slate-200"}>
                                                        {task.title}
                                                    </span>
                                                    <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                                                        {task.priority}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </DashboardCard>
                    </div>

                    {/* FAR RIGHT: Roman Urdu Guftagu Panel */}
                    {chatPanel}
                </main>
            </div>
        </div>
    );
}
