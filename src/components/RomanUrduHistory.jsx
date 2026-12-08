import { useEffect, useRef, useState } from "react";
import { AudioLines, MessageSquareText, Mic, MicOff, Send, Trash2 } from "lucide-react";
import { toRomanUrdu } from "../utils/romanUrdu";
import { getVoiceKey } from "../utils/personas";
import UserAvatar from "./UserAvatar";
import edithAvatar from "../assets/images/edith.jpg";
import fridayAvatar from "../assets/images/friday.jpg";
import jarvisAvatar from "../assets/images/jarvis.jpg";
import kiranAvatar from "../assets/images/kiran.jpg";
import ultronAvatar from "../assets/images/ultron.jpg";

const PERSONA_AVATARS = {
    JARVIS: jarvisAvatar,
    FRIDAY: fridayAvatar,
    EDITH: edithAvatar,
    KIRAN: kiranAvatar,
    ULTRON: ultronAvatar,
};

const LANG_LABEL = {
    "ur-PK": "UR",
    "en-IN": "IN",
    "hi-IN": "HI",
    "en-US": "EN",
};

export default function RomanUrduHistory({
    messages,
    personaName = "Jarvis",
    onSendMessage,
    onClearMessages,
    isListening,
    isLiveMode = false,
    isAiThinking = false,
    isSpeaking = false,
    onToggleListening,
    speechSupported,
    speechLang,
    onToggleSpeechLang,
    voiceReplyEnabled,
    voices = [],
    selectedVoiceId = "",
    onSelectVoice,
    interimTranscript,
    voiceError,
}) {
    const [input, setInput] = useState("");
    const scrollRef = useRef(null);
    const latestMessageId = messages[messages.length - 1]?.id;

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({
                top: scrollRef.current.scrollHeight,
                behavior: isLiveMode ? "smooth" : "auto",
            });
        }
    }, [messages, interimTranscript, isAiThinking, isLiveMode]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const text = input.trim();
        if (!text || isAiThinking) return;
        onSendMessage(text, "text");
        setInput("");
    };

    return (
        <div className="conversation-content">
            <header className="conversation-header">
                <div className="conversation-title">
                    <span className="conversation-icon"><MessageSquareText size={17} /></span>
                    <div>
                        <h2>Roman Urdu dialogue history</h2>
                        <span className="conversation-count">{messages.length} SAVED MESSAGES</span>
                    </div>
                </div>
                <button
                    className="icon-button clear-history"
                    type="button"
                    onClick={onClearMessages}
                    title="Clear saved conversation"
                    aria-label="Clear saved conversation"
                >
                    <Trash2 size={16} />
                </button>
            </header>

            <div className="conversation-toolbar">
                <span className={`conversation-state${isSpeaking || isListening ? " speaking" : ""}`}>
                    <i /> {isSpeaking ? `${personaName} bol raha hai` : isListening ? "MIC ACTIVE — SUN RAHA HOON" : isLiveMode ? "LIVE BAAT ON" : "SAVED LOG"}
                </span>
                <div className="conversation-options">
                    <button className="toolbar-button" type="button" onClick={onToggleSpeechLang} title="Change microphone language">
                        MIC: {LANG_LABEL[speechLang] || "UR"}
                    </button>
                    {onSelectVoice && (
                        <label className="voice-select">
                            <span className="sr-only">Speech voice</span>
                            <select
                                aria-label="Speech voice"
                                value={selectedVoiceId}
                                onChange={(event) => onSelectVoice(event.target.value)}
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
                </div>
            </div>

            <div className="message-history" ref={scrollRef} role="log" aria-live="polite" aria-label="Roman Urdu conversation">
                {messages.map((message) => {
                    const isUser = message.sender === "YOU";
                    const sender = message.sender || "JARVIS";
                    return (
                        <article className={`message-row${isUser ? " message-user" : " message-assistant"}`} key={message.id}>
                            {isUser
                                ? <UserAvatar name="You" className="message-avatar" />
                                : (
                                    <img
                                        className={`message-avatar message-persona-avatar persona-avatar-${sender.toLowerCase()}`}
                                        src={message.avatar || PERSONA_AVATARS[sender] || jarvisAvatar}
                                        alt={`${sender} avatar`}
                                    />
                                )}
                            <div className="message-body">
                                <div className="message-meta">
                                    <strong>{sender}</strong>
                                    <time>{message.time}</time>
                                </div>
                                <p>{message.text}</p>
                                {!isUser && (
                                    <span className={`conversation-wavelet${isSpeaking && message.id === latestMessageId ? " active" : ""}`} aria-hidden="true">
                                        {[8, 15, 10].map((height, index) => (
                                            <i key={index} style={{ "--wave-height": `${height}px`, "--wave-delay": `${index * 70}ms` }} />
                                        ))}
                                    </span>
                                )}
                                {(message.via === "voice" || (message.aiSource && !isUser)) && (
                                    <span className="message-source">
                                        {message.via === "voice" ? "VOICE" : message.aiSource === "LOCAL_FALLBACK" ? "LOCAL" : "AI"}
                                    </span>
                                )}
                            </div>
                        </article>
                    );
                })}

                {interimTranscript && (
                    <article className="message-row message-user message-interim">
                        <UserAvatar name="You" className="message-avatar" />
                        <div className="message-body">
                            <div className="message-meta"><strong>LISTENING...</strong></div>
                            <p>{toRomanUrdu(interimTranscript)}</p>
                        </div>
                    </article>
                )}

                {isAiThinking && (
                    <article className="message-row message-assistant message-thinking">
                        <img
                            className={`message-avatar message-persona-avatar persona-avatar-${personaName.toLowerCase()}`}
                            src={PERSONA_AVATARS[personaName.toUpperCase()] || jarvisAvatar}
                            alt={`${personaName} avatar`}
                        />
                        <div className="message-body">
                            <div className="message-meta"><strong>{personaName}</strong></div>
                            <p>{personaName} soch raha hai...</p>
                        </div>
                    </article>
                )}
            </div>

            {voiceError && <p className="conversation-error" role="status">{voiceError}</p>}

            <form className="message-composer" onSubmit={handleSubmit}>
                <button
                    className={`composer-mic${isListening ? " listening" : ""}`}
                    type="button"
                    onClick={onToggleListening}
                    disabled={!speechSupported}
                    title={isListening ? "Stop microphone" : "Speak to Jarvis"}
                    aria-label={isListening ? "Stop microphone" : "Speak to Jarvis"}
                >
                    {isListening ? <MicOff size={17} /> : <Mic size={17} />}
                </button>
                <div className={`composer-input-wrap${isLiveMode ? " live" : ""}`}>
                    {isLiveMode && (
                        <div className="live-input-status" aria-live="polite">
                            <span className="live-input-badge"><i /> LIVE</span>
                            <span className="live-input-activity">
                                <AudioLines size={12} />
                                {isSpeaking ? "AI SPEAKING" : isListening ? "AUDIO IN" : "TEXT + AUDIO"}
                            </span>
                        </div>
                    )}
                    <input
                        type="text"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Roman Urdu mein baat karein..."
                        aria-label="Message Jarvis"
                    />
                </div>
                <button className="composer-send" type="submit" disabled={isAiThinking || !input.trim()} aria-label="Send message">
                    <Send size={16} />
                </button>
            </form>
            <div className="conversation-footnote">
                <span><AudioLines size={12} /> {voiceReplyEnabled ? "VOICE REPLIES ENABLED" : "VOICE REPLIES MUTED"}</span>
                {isLiveMode && <span className="conversation-live-status"><i /> LIVE CHAT ACTIVE</span>}
            </div>
        </div>
    );
}
