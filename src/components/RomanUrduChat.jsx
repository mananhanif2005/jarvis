import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Trash2, Volume2, VolumeX } from "lucide-react";
import { toRomanUrdu } from "../utils/romanUrdu";
import { getVoiceKey } from "../utils/personas";

const LANG_LABEL = {
    "ur-PK": "MIC: UR",
    "en-IN": "MIC: IN",
    "hi-IN": "MIC: HI",
    "en-US": "MIC: EN",
};

export default function RomanUrduChat({
    messages,
    personaName = "Jarvis",
    onSendMessage,
    onClearMessages,
    isListening,
    isLiveMode = false,
    isAiThinking = false,
    onToggleListening,
    onToggleLiveMode,
    speechSupported,
    speechLang,
    onToggleSpeechLang,
    voiceReplyEnabled,
    onToggleVoiceReply,
    voices = [],
    selectedVoiceId = "",
    onSelectVoice,
    interimTranscript,
    voiceError,
}) {
    const [input, setInput] = useState("");
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, interimTranscript, isAiThinking]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed) return;
        onSendMessage(trimmed, "text");
        setInput("");
    };

    return (
        <div className="flex h-full min-h-0 flex-col justify-between gap-2.5">
            {/* Top Controls Row */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-white/[0.06] pb-2 font-mono text-[10px] tabular-nums">
                <span className="text-slate-400">
                    Saved: <span className="text-cyan-300 font-semibold">{messages.length}</span> msgs
                </span>

                <div className="flex items-center gap-1.5">
                    {onToggleLiveMode && (
                        <button
                            type="button"
                            onClick={onToggleLiveMode}
                            disabled={!speechSupported}
                            className={`rounded border px-1.5 py-0.5 transition ${
                                !speechSupported
                                    ? "cursor-not-allowed border-white/10 text-slate-600"
                                    : isLiveMode
                                      ? "border-cyan-400 bg-cyan-500/25 text-cyan-200 animate-pulse"
                                      : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-cyan-400/40"
                            }`}
                            title="Continuous live voice baat on/off karein"
                        >
                            {isLiveMode ? "LIVE: ON" : "LIVE"}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onToggleSpeechLang}
                        className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-slate-300 hover:border-cyan-400/40"
                        title="Microphone zubaan tabdeel karein (UR / HI / EN)"
                    >
                        {LANG_LABEL[speechLang] || "MIC: UR"}
                    </button>

                    <button
                        type="button"
                        onClick={onToggleVoiceReply}
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 transition ${
                            voiceReplyEnabled
                                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                                : "border-white/15 bg-white/[0.04] text-slate-400"
                        }`}
                        title="JARVIS ki awaaz on/off karein"
                    >
                        {voiceReplyEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                        <span>{voiceReplyEnabled ? "BOLAY" : "MUTE"}</span>
                    </button>

                    {onSelectVoice && (
                        <label className="flex items-center gap-1 text-slate-400" title="Speech voice">
                            <span className="sr-only">System voice</span>
                            <select
                                value={selectedVoiceId}
                                onChange={(event) => onSelectVoice(event.target.value)}
                                className="max-w-28 rounded border border-white/15 bg-[#040912] px-1.5 py-0.5 text-[10px] text-slate-300 focus:border-cyan-400/40 focus:outline-none"
                                aria-label="Speech voice"
                            >
                                {voices.length === 0 && <option value="">Loading voice...</option>}
                                {voices.map((voice) => (
                                    <option key={getVoiceKey(voice)} value={getVoiceKey(voice)}>
                                        {voice.name} ({voice.lang})
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}

                    <button
                        type="button"
                        onClick={onClearMessages}
                        className="inline-flex items-center gap-1 rounded border border-rose-400/25 bg-rose-500/10 px-1.5 py-0.5 text-rose-300 hover:bg-rose-500/20"
                        title="Saved guftagu saaf karein"
                    >
                        <Trash2 className="h-3 w-3" />
                    </button>
                </div>
            </div>

            {/* Saved Conversation Transcript */}
            <div ref={scrollRef} className="flex-1 min-h-0 space-y-2 overflow-y-auto pr-1">
                {messages.map((msg) => {
                    const isUser = msg.sender === "user";
                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                        >
                            <div
                                className={`max-w-[92%] rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed ${
                                    isUser
                                        ? "border-cyan-400/35 bg-cyan-500/15 text-cyan-50"
                                        : "border-emerald-400/25 bg-white/[0.04] text-slate-200"
                                }`}
                            >
                                <div className="mb-0.5 flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-wider tabular-nums">
                                    <span className={isUser ? "text-cyan-300" : "text-emerald-300"}>
                                        {isUser ? "Aap (User)" : msg.personaName || personaName}
                                        {msg.via === "voice" ? " • Mic" : ""}
                                        {msg.aiSource && msg.aiSource !== "LOCAL_FALLBACK" && msg.sender === "jarvis"
                                            ? " • AI"
                                            : ""}
                                    </span>
                                    <span className="text-slate-500">{msg.time}</span>
                                </div>
                                <p className="break-words">{msg.text}</p>
                            </div>
                        </div>
                    );
                })}

                {interimTranscript && (
                    <div className="flex flex-col items-end">
                        <div className="max-w-[92%] rounded-lg border border-dashed border-cyan-400/50 bg-cyan-500/10 px-2.5 py-1.5 text-xs text-cyan-200">
                            <span className="block font-mono text-[9px] uppercase text-cyan-300">
                                Sun raha hoon...
                            </span>
                            <p>{toRomanUrdu(interimTranscript)}</p>
                        </div>
                    </div>
                )}

                {isAiThinking && (
                    <div className="flex flex-col items-start">
                        <div className="rounded-lg border border-emerald-400/25 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300">
                            {personaName} soch raha hai...
                        </div>
                    </div>
                )}
            </div>

            {/* Voice Error / Status */}
            {voiceError && (
                <div className="shrink-0 rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-300">
                    {voiceError}
                </div>
            )}

            {/* Input + Voice Talk Bar */}
            <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-1.5 pt-1">
                <button
                    type="button"
                    onClick={onToggleListening}
                    disabled={!speechSupported}
                    title={
                        !speechSupported
                            ? "Browser voice recognition support nahi karta"
                            : isListening
                              ? "Listening band karein"
                              : "Bol kar baat karein (Mic)"
                    }
                    className={`inline-flex shrink-0 items-center justify-center rounded-lg border p-2 transition ${
                        !speechSupported
                            ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-slate-600"
                            : isListening
                              ? "animate-pulse border-rose-400 bg-rose-500/25 text-rose-200"
                              : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                    }`}
                >
                    {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>

                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Roman Urdu mein baat karein..."
                    className="w-full min-w-0 rounded-lg border border-white/10 bg-[#040912] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />

                <button
                    type="submit"
                    disabled={isAiThinking}
                    className="inline-flex shrink-0 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 font-mono text-xs text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                    aria-label="Send message"
                >
                    <Send className="h-3.5 w-3.5" />
                </button>
            </form>
        </div>
    );
}
