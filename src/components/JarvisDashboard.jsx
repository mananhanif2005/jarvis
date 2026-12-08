import { useEffect, useState } from "react";
import {
    Activity,
    AudioLines,
    Clock3,
    Cpu,
    Globe2,
    Mic,
    MicOff,
    MessageSquareText,
    Radio,
    Settings,
    Shield,
    SlidersHorizontal,
    Thermometer,
    Volume2,
    VolumeX,
    Wifi,
    Zap,
} from "lucide-react";
import edithAvatar from "../assets/images/edith.jpg";
import fridayAvatar from "../assets/images/friday.jpg";
import jarvisAvatar from "../assets/images/jarvis.jpg";
import kiranAvatar from "../assets/images/kiran.jpg";
import ultronAvatar from "../assets/images/ultron.jpg";
import Sparkline from "./Sparkline";
import UserAvatar from "./UserAvatar";
import { PERSONA_ORDER, PERSONAS } from "../utils/personas";

const MODES = ["Standby", "Listening", "Processing", "Diagnostic"];
const HUD_TICKS = Array.from({ length: 72 }, (_, index) => index);
const HUD_FINE_TICKS = Array.from({ length: 60 }, (_, index) => index);
const HUD_DOTS = Array.from({ length: 24 }, (_, index) => index);
const HUD_BLOCKS = Array.from({ length: 12 }, (_, index) => index);
const SESSION_STARTED_AT = Date.now();
const PERSONA_IMAGES = {
    jarvis: jarvisAvatar,
    friday: fridayAvatar,
    edith: edithAvatar,
    kiran: kiranAvatar,
    ultron: ultronAvatar,
};
const SYSTEM_METRICS = [
    { label: "CPU", value: 34, unit: "%", icon: Cpu, tone: "cyan", chart: [24, 31, 28, 36, 30, 34, 29, 43, 35, 38, 34] },
    { label: "MEMORY", value: 62, unit: "%", icon: Activity, tone: "crimson", chart: [52, 48, 57, 55, 66, 60, 63, 58, 68, 61, 62] },
    { label: "GPU", value: 48, unit: "%", icon: Globe2, tone: "gold", chart: [37, 43, 39, 51, 46, 54, 45, 50, 57, 49, 48] },
    { label: "TEMP", value: 54, unit: "°C", icon: Thermometer, tone: "crimson", chart: [42, 48, 45, 57, 51, 59, 52, 61, 54, 58, 54] },
];
const METRIC_COLORS = {
    cyan: { stroke: "#43d9f5", fill: "rgba(67,217,245,.12)" },
    crimson: { stroke: "#f05c6d", fill: "rgba(240,92,109,.12)" },
    gold: { stroke: "#f7bd4d", fill: "rgba(247,189,77,.12)" },
};

function formatUptime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function DiagnosticMeter({ label, value, unit, icon: Icon, tone, chart }) {
    const colors = METRIC_COLORS[tone];
    return (
        <div className={`telemetry-row ${tone}`}>
            <div className="telemetry-metric">
                <div className="signal-label">
                    <span><Icon size={13} aria-hidden="true" /> {label}</span>
                    <strong>{value}{unit}</strong>
                </div>
                <div
                    className="signal-track"
                    role="meter"
                    aria-label={label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={value}
                >
                    <span style={{ width: `${value}%` }} />
                </div>
            </div>
            <Sparkline values={chart} stroke={colors.stroke} fill={colors.fill} className="telemetry-row-sparkline" />
        </div>
    );
}

export default function JarvisDashboard({
    mode,
    onModeChange,
    lastLog,
    isListening,
    isSpeaking,
    isAiThinking,
    isLiveMode,
    speechLang,
    onToggleSpeechLang,
    personaId = "jarvis",
    username = "Operator",
    onSelectPersona,
    onSpeakDemo,
    onToggleListening,
    onToggleLiveMode,
    speechSupported,
    voiceError,
    voiceReplyEnabled,
    onToggleVoiceReply,
    chatPanel,
}) {
    const [now, setNow] = useState(() => Date.now());
    const [online, setOnline] = useState(() => navigator.onLine);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const activePersona = PERSONAS[personaId] || PERSONAS.jarvis;
    const isCoreActive = isSpeaking || isListening || isAiThinking;

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        const goOnline = () => setOnline(true);
        const goOffline = () => setOnline(false);
        window.addEventListener("online", goOnline);
        window.addEventListener("offline", goOffline);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("online", goOnline);
            window.removeEventListener("offline", goOffline);
        };
    }, []);

    const changeMode = () => {
        const currentIndex = MODES.indexOf(mode);
        onModeChange(MODES[(currentIndex + 1) % MODES.length]);
    };

    return (
        <div className={`jarvis-shell persona-theme-${personaId}${isSpeaking ? " is-speaking" : ""}${isListening ? " is-listening" : ""}`}>
            <header className="topbar">
                <div className="brand-lockup">
                    <span className="brand-mark" aria-hidden="true">A</span>
                    <div className="brand-title">
                        <strong>JARVIS</strong>
                        <span>AI command dashboard</span>
                    </div>
                </div>
                <div className="topbar-meta">
                    <span className={`online-indicator${online ? "" : " offline"}`}>
                        <i /> {online ? "ONLINE" : "OFFLINE"}
                    </span>
                    <span className="neural-indicator"><i /> NEURAL LINK ACTIVE</span>
                    <span className="clock-readout">
                        <time>{new Date(now).toLocaleTimeString([], { hour12: false })}</time>
                        <span>{new Date(now).toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" })}</span>
                    </span>
                    <div className="profile-lockup">
                        <UserAvatar name={username} className="header-avatar" />
                        <div className="profile-copy">
                            <span>AUTHORIZED USER</span>
                            <strong>{username}</strong>
                        </div>
                    </div>
                </div>
            </header>

            <section className="status-strip" aria-label="System status">
                <div className="status-tile">
                    <span className="status-icon"><Zap size={18} /></span>
                    <span className="status-copy"><small>ENERGY</small><strong>87%</strong></span>
                </div>
                <div className="status-tile">
                    <span className="status-icon"><Shield size={18} /></span>
                    <span className="status-copy"><small>THREAT</small><strong className="status-low">LOW</strong></span>
                </div>
                <div className="status-tile">
                    <span className="status-icon"><Clock3 size={18} /></span>
                    <span className="status-copy"><small>UPTIME</small><strong>{formatUptime(now - SESSION_STARTED_AT)}</strong></span>
                </div>
                <div className="status-tile">
                    <span className="status-icon"><Wifi size={18} /></span>
                    <span className="status-copy"><small>NETWORK</small><strong>{online ? "OPERATIONAL" : "OFFLINE"}</strong></span>
                </div>
            </section>

            <main className="dashboard-grid">
                <aside className="left-rail">
                    <section className="dashboard-panel persona-panel">
                        <div className="panel-heading">
                            <span className="heading-icon"><Radio size={16} /></span>
                            <h2>AI personas</h2>
                            <span className="panel-count">{PERSONA_ORDER.length}</span>
                        </div>
                        <div className="persona-list">
                            {PERSONA_ORDER.map((id) => {
                                const persona = PERSONAS[id];
                                const selected = id === personaId;
                                return (
                                    <button
                                        className={`persona-option persona-${id}${selected ? " selected" : ""}`}
                                        key={id}
                                        type="button"
                                        onClick={() => onSelectPersona(id)}
                                        aria-pressed={selected}
                                    >
                                        <span className="persona-avatar" aria-hidden="true">
                                            <img className="persona-portrait" src={PERSONA_IMAGES[id]} alt="" />
                                        </span>
                                        <span className="persona-label">{persona.name}</span>
                                        <span className={`persona-state${selected ? " active" : ""}`}>{selected ? "ACTIVE" : "READY"}</span>
                                        <span className="persona-arrow" aria-hidden="true">›</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section className="dashboard-panel telemetry-panel">
                        <div className="panel-heading">
                            <span className="heading-icon"><Activity size={16} /></span>
                            <h2>System telemetry</h2>
                            <span className="panel-live"><i /> LIVE</span>
                        </div>
                        <div className="telemetry-rows">
                            {SYSTEM_METRICS.map((metric) => (
                                <DiagnosticMeter key={metric.label} {...metric} />
                            ))}
                        </div>
                        <div className="telemetry-footer">
                            <span>BUFFER 04 ms</span>
                            <span>LATENCY 28 ms</span>
                        </div>
                    </section>
                </aside>

                <section className="core-stage" aria-label={`${activePersona.name} assistant controls`}>
                    <div className="core-caption">
                        <span className="eyebrow">ACTIVE AI PERSONA</span>
                        <span className={`core-status${isCoreActive ? " active" : ""}`}>
                            <i /> {isSpeaking ? `${activePersona.name} SPEAKING` : isAiThinking ? "PROCESSING" : isListening ? "MIC ACTIVE" : mode.toUpperCase()}
                        </span>
                    </div>

                    <button
                        type="button"
                        className={`core-orb${isCoreActive ? " core-active" : ""}`}
                        onClick={changeMode}
                        aria-label={`Current mode ${mode}. Click to change mode.`}
                        title="Change assistant mode"
                    >
                        <svg className="orb-hud-svg" viewBox="0 0 400 400" aria-hidden="true">
                            <circle className="orb-hud-ring hud-ring-outer" cx="200" cy="200" r="196" />
                            <circle className="orb-hud-ring hud-ring-segments" cx="200" cy="200" r="179" />
                            <g className="hud-outer-ticks">
                                {HUD_TICKS.map((index) => {
                                    const major = index % 6 === 0;
                                    return (
                                        <line
                                            className={`hud-tick${major ? " hud-tick-major" : ""}`}
                                            key={`outer-tick-${index}`}
                                            x1="200"
                                            y1="10"
                                            x2="200"
                                            y2={major ? "27" : "18"}
                                            transform={`rotate(${index * 5} 200 200)`}
                                        />
                                    );
                                })}
                            </g>
                            <circle className="orb-hud-ring hud-ring-track" cx="200" cy="200" r="154" />
                            <g className="hud-dot-track">
                                {HUD_DOTS.map((index) => (
                                    <circle
                                        className="hud-dot"
                                        key={`dot-${index}`}
                                        cx="200"
                                        cy="34"
                                        r={index % 4 === 0 ? "2.3" : "1.5"}
                                        transform={`rotate(${index * 15} 200 200)`}
                                    />
                                ))}
                            </g>
                            <g className="hud-inner-ticks">
                                {HUD_FINE_TICKS.map((index) => {
                                    const major = index % 5 === 0;
                                    return (
                                        <line
                                            className={`hud-tick${major ? " hud-tick-major" : ""}`}
                                            key={`inner-tick-${index}`}
                                            x1="200"
                                            y1="58"
                                            x2="200"
                                            y2={major ? "74" : "65"}
                                            transform={`rotate(${index * 6} 200 200)`}
                                        />
                                    );
                                })}
                            </g>
                            <circle className="orb-hud-ring hud-ring-segments hud-ring-inner-segments" cx="200" cy="200" r="121" />
                            <g>
                                {HUD_BLOCKS.map((index) => (
                                    <rect
                                        className="hud-block"
                                        key={`block-${index}`}
                                        x="196"
                                        y="74"
                                        width="8"
                                        height="11"
                                        rx="1"
                                        transform={`rotate(${index * 7 - 38} 200 200)`}
                                    />
                                ))}
                            </g>
                            <circle className="orb-hud-ring hud-ring-inner" cx="200" cy="200" r="101" />
                        </svg>
                        <span className="orb-disc">
                            <span className="orb-name">
                                {activePersona.id === "jarvis" ? "J.A.R.V.I.S" : activePersona.badge}
                            </span>
                            {isCoreActive && (
                                <span className={`orb-waveform${isListening ? " listening" : ""}`} aria-hidden="true">
                                    {[7, 13, 18, 11, 16, 8, 14].map((height, index) => (
                                        <i
                                            key={`orb-wave-${index}`}
                                            style={{ "--wave-height": `${height}px`, "--wave-delay": `${index * 65}ms` }}
                                        />
                                    ))}
                                </span>
                            )}
                            {isListening && (
                                <span className="orb-listening-hud">
                                    <strong>LISTENING...</strong>
                                    <small>MIC LEVEL: 100%</small>
                                </span>
                            )}
                        </span>
                    </button>

                    <div className="core-description">
                        <h1>{activePersona.name}</h1>
                        <p>{isSpeaking
                            ? `${activePersona.name} bol raha hai...`
                            : isAiThinking
                                ? `${activePersona.name} soch raha hai...`
                                : isListening
                                    ? "Sun raha hoon — ab bolein."
                                    : "Awaaz ya Roman Urdu hukam ka intezar hai."}
                        </p>
                        <span className="last-log">{lastLog}</span>
                    </div>

                    <div className="control-cluster" aria-label="Assistant controls">
                        <button className="control-button speak-demo" type="button" onClick={onSpeakDemo}>
                            <AudioLines />
                            <span>SPEAK DEMO</span>
                        </button>
                        <button
                            className={`control-button${isListening ? " control-active" : ""}`}
                            type="button"
                            onClick={onToggleListening}
                            disabled={!speechSupported}
                            aria-label={isListening ? "Stop microphone" : "Start microphone"}
                            title={isListening ? "Stop microphone" : "Start microphone"}
                        >
                            {isListening ? <MicOff /> : <Mic />}
                            <span>{isListening ? "MUTE" : "MIC"}</span>
                        </button>
                        <button
                            className={`control-button control-live-chat${isLiveMode ? " control-active" : ""}`}
                            type="button"
                            onClick={onToggleLiveMode}
                            disabled={!speechSupported}
                            aria-pressed={isLiveMode}
                            aria-label={isLiveMode ? "Turn live chat off" : "Turn live chat on"}
                            title={isLiveMode ? "End live chat" : "Start live chat"}
                        >
                            <MessageSquareText />
                            <span>{isLiveMode ? "LIVE CHAT ON" : "LIVE CHAT"}</span>
                        </button>
                        <button
                            className={`control-button${voiceReplyEnabled ? " control-active" : ""}`}
                            type="button"
                            onClick={onToggleVoiceReply}
                            aria-label={voiceReplyEnabled ? "Mute voice replies" : "Enable voice replies"}
                            title={voiceReplyEnabled ? "Mute voice replies" : "Enable voice replies"}
                        >
                            {voiceReplyEnabled ? <Volume2 /> : <VolumeX />}
                            <span>{voiceReplyEnabled ? "AUDIO" : "MUTED"}</span>
                        </button>
                        <button
                            className={`control-button${settingsOpen ? " control-active" : ""}`}
                            type="button"
                            onClick={() => setSettingsOpen((open) => !open)}
                            aria-expanded={settingsOpen}
                            aria-controls="core-settings"
                            aria-label="Toggle voice settings"
                        >
                            <Settings /><span>SETTINGS</span>
                        </button>
                        <button className="control-button" type="button" onClick={changeMode} aria-label={`Change mode from ${mode}`} title={`Mode: ${mode}`}>
                            <SlidersHorizontal /><span>MODES</span>
                        </button>
                    </div>
                    {settingsOpen && (
                        <div className="settings-popover" id="core-settings" role="group" aria-label="Voice settings">
                            <div>
                                <span>MIC LANGUAGE</span>
                                <button type="button" onClick={onToggleSpeechLang}>{speechLang || "en-IN"}</button>
                            </div>
                            <div>
                                <span>VOICE REPLIES</span>
                                <button type="button" onClick={onToggleVoiceReply}>{voiceReplyEnabled ? "ENABLED" : "MUTED"}</button>
                            </div>
                        </div>
                    )}
                    {voiceError && <p className="dashboard-error" role="status">{voiceError}</p>}
                </section>

                <aside className="right-rail">
                    {chatPanel}
                </aside>
            </main>
        </div>
    );
}
