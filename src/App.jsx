import { useCallback, useEffect, useRef, useState } from "react";
import DashboardCard from "./components/DashboardCard";
import JarvisDisplay from "./components/JarvisDisplay";
import RomanUrduChat from "./components/RomanUrduChat";
import { toRomanUrdu } from "./utils/romanUrdu";
import { generateJarvisAiReply } from "./services/aiService";
import {
  ensureMicrophoneAccess,
  formatRomanForSpeech,
  pickPersonaVoice,
  playJarvisChime,
} from "./utils/jarvisAudio";
import {
  detectPersonaInText,
  getVoiceKey,
  isJarvisWakePhrase,
  PERSONAS,
  stripPersonaDots,
} from "./utils/personas";

const CHAT_STORAGE_KEY = "jarvis_roman_urdu_chat_v1";
const TASKS_STORAGE_KEY = "jarvis_directives_v1";
const MODE_STORAGE_KEY = "jarvis_core_mode_v1";
const PERSONA_STORAGE_KEY = "jarvis_active_persona_v1";
const VALID_MODES = ["Standby", "Listening", "Processing", "Diagnostic"];
const SPEECH_LANGS = ["en-IN", "ur-PK", "hi-IN", "en-US"];

const WELCOME_GREETING = "Sir aap ka welcome hai.";
const JARVIS_WAKE_REPLY = "Aap ke liye hamesha, sir.";
const DEFAULT_TASKS = [
  { id: 1, title: "Sync local HUD telemetry bus", priority: "HIGH", done: false },
  { id: 2, title: "Verify Rahim Yar Khan weather API", priority: "MED", done: true },
];

const DEFAULT_MESSAGES = [
  {
    id: 1,
    sender: "jarvis",
    personaName: "Jarvis",
    text: WELCOME_GREETING,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true }),
    via: "system",
  },
];

function loadSavedMessages() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return DEFAULT_MESSAGES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MESSAGES;
    const savedMessages = parsed.map((m) => ({
      ...m,
      text: stripPersonaDots(m.text),
      personaName: m.personaName ? stripPersonaDots(m.personaName) : "Jarvis",
    }));
    const lastMessage = savedMessages[savedMessages.length - 1];
    if (lastMessage?.sender === "jarvis" && lastMessage.text === WELCOME_GREETING) return savedMessages;
    return [
      ...savedMessages,
      {
        id: Date.now(),
        sender: "jarvis",
        personaName: "Jarvis",
        text: WELCOME_GREETING,
        time: formatMsgTime(),
        via: "system",
      },
    ];
  } catch {
    return DEFAULT_MESSAGES;
  }
}

function loadSavedTasks() {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TASKS;
  } catch {
    return DEFAULT_TASKS;
  }
}

function loadSavedMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    return VALID_MODES.includes(saved) ? saved : "Standby";
  } catch {
    return "Standby";
  }
}

function loadSavedPersona() {
  try {
    const saved = localStorage.getItem(PERSONA_STORAGE_KEY);
    return saved && PERSONAS[saved] ? saved : "jarvis";
  } catch {
    return "jarvis";
  }
}

function formatMsgTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function isPurePersonaWakeCall(text) {
  const cleaned = stripPersonaDots(text || "")
    .toLowerCase()
    .replace(/\b(hey|hi|hello|jarvis|friday|edith|karen|ultron|uth|utho|othu|jao|wake|up|activate|switch|to|mode|please|yaar|dost|bhai|sir)\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
  return cleaned.length === 0;
}

export default function App() {
  const [personaId, setPersonaId] = useState(loadSavedPersona);
  const [mode, setMode] = useState(loadSavedMode);
  const [lastLog, setLastLog] = useState(WELCOME_GREETING);
  const [tasks, setTasks] = useState(loadSavedTasks);
  const [messages, setMessages] = useState(loadSavedMessages);

  const [isListening, setIsListening] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasWelcomedVoice, setHasWelcomedVoice] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [speechLang, setSpeechLang] = useState("en-IN");
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [systemVoices, setSystemVoices] = useState([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [micDeviceLabel, setMicDeviceLabel] = useState("");

  const recognitionRef = useRef(null);
  const recognitionActiveRef = useRef(false);
  const stopReasonRef = useRef(null);
  const messagesRef = useRef(messages);
  const tasksRef = useRef(tasks);
  const modeRef = useRef(mode);
  const personaIdRef = useRef(personaId);
  const liveModeRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const speechLangRef = useRef(speechLang);
  const voiceReplyRef = useRef(voiceReplyEnabled);
  const silentRetriesRef = useRef(0);
  const hasWelcomedRef = useRef(false);
  const speakTimerRef = useRef(null);
  const speakWatchdogRef = useRef(null);
  const relistenTimerRef = useRef(null);
  const startupSpeechAttemptedRef = useRef(false);

  const hudContextRef = useRef({
    metrics: { cpu: 47, memory: 62, neural: 58, latency: 30, throughput: 748 },
    weather: {
      city: "Rahim Yar Khan, PK",
      tempC: 19,
      humidity: 44,
      wind: 11,
      condition: "Clear Night Sky",
    },
    unit: "C",
  });

  useEffect(() => {
    messagesRef.current = messages;
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    tasksRef.current = tasks;
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks]);

  useEffect(() => {
    modeRef.current = mode;
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota errors
    }
  }, [mode]);

  useEffect(() => {
    personaIdRef.current = personaId;
    try {
      localStorage.setItem(PERSONA_STORAGE_KEY, personaId);
    } catch {
      // Ignore storage quota errors
    }
  }, [personaId]);

  useEffect(() => {
    speechLangRef.current = speechLang;
  }, [speechLang]);

  useEffect(() => {
    voiceReplyRef.current = voiceReplyEnabled;
  }, [voiceReplyEnabled]);

  const speechSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;

    const synthesis = window.speechSynthesis;
    const updateVoices = () => {
      const voices = synthesis.getVoices();
      setSystemVoices(voices);
      setSelectedVoiceId((current) =>
        voices.some((voice) => getVoiceKey(voice) === current) ? current : ""
      );
    };

    updateVoices();
    synthesis.addEventListener("voiceschanged", updateVoices);
    return () => synthesis.removeEventListener("voiceschanged", updateVoices);
  }, []);

  useEffect(() => {
    return () => {
      liveModeRef.current = false;
      stopReasonRef.current = "manual";
      clearTimeout(speakTimerRef.current);
      clearTimeout(speakWatchdogRef.current);
      clearTimeout(relistenTimerRef.current);
      recognitionRef.current?.abort?.();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleContextUpdate = useCallback((ctx) => {
    hudContextRef.current = ctx;
  }, []);

  const startRecognitionRef = useRef(null);

  const scheduleRelisten = useCallback((delayMs = 260) => {
    clearTimeout(relistenTimerRef.current);
    if (!liveModeRef.current || isSpeakingRef.current || recognitionActiveRef.current) return;
    relistenTimerRef.current = setTimeout(() => {
      if (liveModeRef.current && !isSpeakingRef.current && !recognitionActiveRef.current) {
        startRecognitionRef.current?.(speechLangRef.current);
      }
    }, delayMs);
  }, []);

  const speakWithPersona = useCallback(
    (romanText, options = {}) => {
      const {
        forceSpeak = false,
        targetPersonaId = personaIdRef.current,
        onFinished,
        onStarted,
      } = options;

      const persona = PERSONAS[targetPersonaId] || PERSONAS.jarvis;
      const cleanRoman = stripPersonaDots(romanText);

      const canSpeak =
        (forceSpeak || voiceReplyRef.current) &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window;

      clearTimeout(speakTimerRef.current);
      clearTimeout(speakWatchdogRef.current);

      if (!canSpeak) {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        onFinished?.();
        scheduleRelisten(240);
        return;
      }

      const synth = window.speechSynthesis;
      if (recognitionActiveRef.current) {
        stopReasonRef.current = "speaking";
        try {
          recognitionRef.current?.stop?.();
        } catch {
          // Ignore stop error
        }
      }

      const hadQueuedSpeech = synth.speaking || synth.pending;
      if (hadQueuedSpeech) {
        synth.cancel();
      }

      speakTimerRef.current = setTimeout(() => {
        try {
          synth.resume();
          const preferredVoice = pickPersonaVoice(persona.id, systemVoices).voice;
          const voice =
            systemVoices.find((candidate) => getVoiceKey(candidate) === selectedVoiceId) ||
            preferredVoice;
          const preserveExactText =
            cleanRoman === WELCOME_GREETING || cleanRoman === JARVIS_WAKE_REPLY;
          const spokenText = preserveExactText ? cleanRoman : formatRomanForSpeech(cleanRoman);

          const utterance = new SpeechSynthesisUtterance(spokenText);
          if (voice) {
            utterance.voice = voice;
          }
          utterance.lang = voice?.lang || "ur-PK";
          utterance.pitch = persona.pitch;
          utterance.rate = persona.rate;

          let settled = false;
          const finishSpeaking = () => {
            if (settled) return;
            settled = true;
            clearTimeout(speakWatchdogRef.current);
            isSpeakingRef.current = false;
            setIsSpeaking(false);
            onFinished?.();
            scheduleRelisten(280);
          };

          isSpeakingRef.current = true;
          setIsSpeaking(true);

          utterance.onstart = () => onStarted?.();
          utterance.onend = finishSpeaking;
          utterance.onerror = finishSpeaking;

          const maxWaitMs = Math.max(4500, Math.min(18000, spokenText.length * 115));
          speakWatchdogRef.current = setTimeout(finishSpeaking, maxWaitMs);

          synth.speak(utterance);
        } catch {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
          onFinished?.();
          scheduleRelisten(280);
        }
      }, hadQueuedSpeech ? 80 : 15);
    },
    [scheduleRelisten, selectedVoiceId, systemVoices]
  );

  // Unlock voices & trigger initial welcome on first click
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    const markGreetingStarted = () => {
      if (hasWelcomedRef.current) return;
      hasWelcomedRef.current = true;
      setHasWelcomedVoice(true);
      playJarvisChime();
    };

    const onFirstPointer = () => {
      if (hasWelcomedRef.current) return;
      markGreetingStarted();
      speakWithPersona(WELCOME_GREETING, {
        targetPersonaId: "jarvis",
        forceSpeak: false,
      });
    };

    window.addEventListener("pointerdown", onFirstPointer, { once: true });
    if (!startupSpeechAttemptedRef.current) {
      startupSpeechAttemptedRef.current = true;
      speakWithPersona(WELCOME_GREETING, {
        targetPersonaId: "jarvis",
        forceSpeak: false,
        onStarted: markGreetingStarted,
      });
    }

    return () => {
      window.removeEventListener("pointerdown", onFirstPointer);
    };
  }, [speakWithPersona]);

  const handleSelectPersona = useCallback(
    (nextPersonaId, announce = true) => {
      const nextPersona = PERSONAS[nextPersonaId];
      if (!nextPersona) return;
      personaIdRef.current = nextPersonaId;
      setPersonaId(nextPersonaId);
      setLastLog(nextPersona.introRoman);

      if (announce) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now(),
            sender: "jarvis",
            personaName: nextPersona.name,
            text: nextPersona.introRoman,
            time: formatMsgTime(),
            via: "system",
            aiSource: "VOICE_SWITCH",
          },
        ]);
        speakWithPersona(nextPersona.introRoman, {
          targetPersonaId: nextPersonaId,
          forceSpeak: true,
        });
      }
    },
    [speakWithPersona]
  );

  const handleAddTaskItem = useCallback((title, priority = "MED") => {
    setTasks((prev) => [{ id: Date.now(), title, priority, done: false }, ...prev]);
    setLastLog(`Naya directive add hua: ${title}`);
  }, []);

  const handleToggleTaskItem = useCallback((id) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  }, []);

  const handleUserTalk = useCallback(
    async (rawText, via = "text") => {
      const romanUserText = stripPersonaDots(toRomanUrdu(rawText));
      if (!romanUserText) return;

      silentRetriesRef.current = 0;

      // Detect persona switching in user voice or text
      const detectedPersona = detectPersonaInText(romanUserText);
      const activePid = detectedPersona || personaIdRef.current;
      const personaChanged = Boolean(detectedPersona && detectedPersona !== personaIdRef.current);

      if (detectedPersona) {
        personaIdRef.current = detectedPersona;
        setPersonaId(detectedPersona);
      }

      if (/\b(ruk jao|band karo|stop listening|mute jarvis)\b/i.test(romanUserText)) {
        liveModeRef.current = false;
        setIsLiveMode(false);
        stopReasonRef.current = "manual";
      }

      const userMsg = {
        id: Date.now(),
        sender: "user",
        text: romanUserText,
        time: formatMsgTime(),
        via,
      };

      const nextHistory = [...messagesRef.current, userMsg];
      setMessages(nextHistory);

      if (isJarvisWakePhrase(romanUserText)) {
        const jarvis = PERSONAS.jarvis;
        if (personaIdRef.current !== jarvis.id) {
          personaIdRef.current = jarvis.id;
          setPersonaId(jarvis.id);
        }
        if (!liveModeRef.current && speechSupported) {
          liveModeRef.current = true;
          setIsLiveMode(true);
        }
        setMode("Listening");
        const wakeMsg = {
          id: Date.now() + 1,
          sender: "jarvis",
          personaName: jarvis.name,
          text: JARVIS_WAKE_REPLY,
          time: formatMsgTime(),
          via: "system",
          aiSource: "WAKE_UP",
        };
        setMessages((prev) => [...prev, wakeMsg]);
        setLastLog(JARVIS_WAKE_REPLY);
        speakWithPersona(JARVIS_WAKE_REPLY, {
          targetPersonaId: jarvis.id,
          forceSpeak: true,
        });
        return;
      }

      // If user called a persona name or wake phrase alone (e.g. "Jarvis utho" / "Friday" / "Ultron")
      if (detectedPersona && isPurePersonaWakeCall(romanUserText)) {
        const p = PERSONAS[detectedPersona];
        if (!liveModeRef.current && speechSupported) {
          liveModeRef.current = true;
          setIsLiveMode(true);
        }
        setMode("Listening");
        const wakeMsg = {
          id: Date.now() + 1,
          sender: "jarvis",
          personaName: p.name,
          text: p.introRoman,
          time: formatMsgTime(),
          via: "system",
          aiSource: personaChanged ? "VOICE_SWITCH" : "WAKE_UP",
        };
        setMessages((prev) => [...prev, wakeMsg]);
        setLastLog(p.introRoman);
        speakWithPersona(p.introRoman, {
          targetPersonaId: detectedPersona,
          forceSpeak: true,
        });
        return;
      }

      const activePersona = PERSONAS[activePid] || PERSONAS.jarvis;
      setIsAiThinking(true);
      setLastLog(`Dost ne kaha: "${romanUserText}"`);

      try {
        const result = await generateJarvisAiReply(romanUserText, nextHistory, {
          ...hudContextRef.current,
          tasks: tasksRef.current,
          mode: modeRef.current,
          personaId: activePid,
          now: new Date(),
        });

        let addedTitle = result.newTaskTitle;
        if (
          via === "directive" &&
          !result.nextMode &&
          !addedTitle &&
          !romanUserText.includes("?") &&
          !/^(assalam|salam|hello|hi|kaise|kya|mausam|waqt|system|shukriya|naam|jarvis|friday|edith|karen|ultron)/i.test(
            romanUserText
          )
        ) {
          addedTitle = romanUserText;
        }

        if (result.nextMode) {
          setMode(result.nextMode);
          if (result.nextMode === "Standby") {
            liveModeRef.current = false;
            setIsLiveMode(false);
          }
        }
        if (addedTitle) {
          setTasks((prev) => [
            { id: Date.now() + 1, title: addedTitle, priority: "HIGH", done: false },
            ...prev,
          ]);
        }

        const cleanReply = stripPersonaDots(result.reply);
        const jarvisMsg = {
          id: Date.now() + 2,
          sender: "jarvis",
          personaName: activePersona.name,
          text: cleanReply,
          time: formatMsgTime(),
          via: "system",
          aiSource: result.aiSource,
        };

        setMessages((prev) => [...prev, jarvisMsg]);
        setLastLog(cleanReply);
        speakWithPersona(cleanReply, {
          targetPersonaId: activePid,
        });
      } finally {
        setIsAiThinking(false);
      }
    },
    [speechSupported, speakWithPersona]
  );

  const handleUserTalkRef = useRef(handleUserTalk);
  useEffect(() => {
    handleUserTalkRef.current = handleUserTalk;
  }, [handleUserTalk]);

  const startRecognitionWithLang = useCallback(
    (initialLang) => {
      const launch = (langToUse) => {
        if (isSpeakingRef.current || recognitionActiveRef.current) return;
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        clearTimeout(relistenTimerRef.current);
        stopReasonRef.current = null;

        const recognition = new SpeechRecognition();
        recognition.lang = langToUse;
        recognition.interimResults = true;
        recognition.continuous = true;

        let latestInterim = "";
        let committedAnyFinal = false;
        let blockedError = false;
        let switchingLang = false;

        recognition.onstart = () => {
          recognitionActiveRef.current = true;
          setIsListening(true);
          setMode("Listening");
          setVoiceError("");
          setInterimTranscript("");
          setLastLog(`${PERSONAS[personaIdRef.current]?.name || "Jarvis"} sun raha hai — bolo...`);
        };

        recognition.onresult = (event) => {
          let interim = "";
          let finalText = "";

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalText += `${transcript} `;
            } else {
              interim += transcript;
            }
          }

          latestInterim = stripPersonaDots(interim.trim());
          setInterimTranscript(latestInterim);

          if (finalText.trim()) {
            committedAnyFinal = true;
            latestInterim = "";
            setInterimTranscript("");
            handleUserTalkRef.current(finalText.trim(), "voice");
            if (!liveModeRef.current) {
              stopReasonRef.current = "answered";
              try {
                recognition.stop();
              } catch {
                // Ignore stop error
              }
            }
          }
        };

        recognition.onerror = (event) => {
          if (event.error === "language-not-supported") {
            const nextIdx = SPEECH_LANGS.indexOf(langToUse) + 1;
            if (nextIdx < SPEECH_LANGS.length) {
              switchingLang = true;
              const fallbackLang = SPEECH_LANGS[nextIdx];
              setSpeechLang(fallbackLang);
              recognitionActiveRef.current = false;
              setTimeout(() => launch(fallbackLang), 120);
              return;
            }
          }

          if (event.error === "not-allowed" || event.error === "service-not-allowed") {
            blockedError = true;
            liveModeRef.current = false;
            setIsLiveMode(false);
            setVoiceError(
              "Browser ne Mic ya Speech service block ki hai — Chrome/Edge mein lock icon se Microphone Allow karein."
            );
          } else if (event.error === "audio-capture") {
            blockedError = true;
            liveModeRef.current = false;
            setIsLiveMode(false);
            setVoiceError("Koi microphone connect nahi mila ya mic busy hai.");
          } else if (event.error === "network") {
            blockedError = true;
            liveModeRef.current = false;
            setIsLiveMode(false);
            setVoiceError(
              "Browser Speech server connect nahi ho raha (network/Brave block). Chrome ya Edge use karein."
            );
          } else if (event.error === "no-speech") {
            if (!liveModeRef.current) {
              setVoiceError("Koi awaaz sunai nahi di — mic check kar ke dobara bolein.");
            }
          } else if (event.error !== "aborted") {
            setVoiceError(`Voice masla: ${event.error}`);
          }
        };

        recognition.onend = () => {
          recognitionActiveRef.current = false;
          setIsListening(false);
          setInterimTranscript("");

          if (switchingLang) return;

          if (!committedAnyFinal && latestInterim) {
            committedAnyFinal = true;
            const fallbackSpeech = latestInterim;
            latestInterim = "";
            handleUserTalkRef.current(fallbackSpeech, "voice");
            return;
          }

          const reason = stopReasonRef.current;
          stopReasonRef.current = null;

          if (
            !blockedError &&
            reason !== "manual" &&
            reason !== "speaking" &&
            reason !== "answered" &&
            liveModeRef.current &&
            !isSpeakingRef.current
          ) {
            if (silentRetriesRef.current < 6) {
              silentRetriesRef.current += 1;
              scheduleRelisten(280);
            } else {
              liveModeRef.current = false;
              setIsLiveMode(false);
              setVoiceError("Khamoshi ki wajah se live mic pause ho gaya — dobara click karein.");
              setLastLog("Live mic pause ho gaya — bolne ke liye dobara click karein.");
            }
            return;
          }

          if (!committedAnyFinal && reason !== "speaking" && !liveModeRef.current) {
            setLastLog("Mic band hai — baat karne ke liye Mic button dabayein.");
          }
        };

        recognitionRef.current = recognition;
        try {
          recognition.start();
        } catch {
          recognitionActiveRef.current = false;
          setIsListening(false);
          setVoiceError("Mic start nahi ho saka — dobara click karein.");
          setLastLog("Mic start nahi ho saka.");
        }
      };

      launch(initialLang);
    },
    [scheduleRelisten]
  );

  useEffect(() => {
    startRecognitionRef.current = startRecognitionWithLang;
  }, [startRecognitionWithLang]);

  const handleToggleListening = useCallback(async () => {
    if (!speechSupported) {
      setVoiceError("Yeh browser voice recognition support nahi karta. Chrome ya Edge use karein.");
      return;
    }

    if (isListening || recognitionActiveRef.current) {
      liveModeRef.current = false;
      setIsLiveMode(false);
      stopReasonRef.current = "manual";
      clearTimeout(relistenTimerRef.current);
      recognitionRef.current?.stop?.();
      setIsListening(false);
      setInterimTranscript("");
      setLastLog("Mic band kar diya gaya.");
      return;
    }

    const micCheck = await ensureMicrophoneAccess();
    if (!micCheck.ok) {
      setVoiceError(micCheck.error);
      setLastLog(micCheck.error);
      return;
    }
    setMicDeviceLabel(micCheck.label);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    clearTimeout(speakTimerRef.current);
    clearTimeout(speakWatchdogRef.current);
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    silentRetriesRef.current = 0;
    startRecognitionWithLang(speechLang);
  }, [isListening, speechLang, speechSupported, startRecognitionWithLang]);

  const handleModeChange = useCallback(
    (nextMode) => {
      setMode(nextMode);
      if (nextMode === "Listening" && speechSupported && !recognitionActiveRef.current) {
        handleToggleListening();
        return;
      }
      if (nextMode === "Standby" && (liveModeRef.current || recognitionActiveRef.current)) {
        liveModeRef.current = false;
        setIsLiveMode(false);
        stopReasonRef.current = "manual";
        clearTimeout(relistenTimerRef.current);
        recognitionRef.current?.stop?.();
      }
      const modeMsgs = {
        Standby: "Core protocol Standby par shift ho gaya.",
        Listening: "Listening mode active — Mic ya chat se baat karein.",
        Processing: "Processing protocol active ho gaya.",
        Diagnostic: "System diagnostic mode chalu ho gaya.",
      };
      setLastLog(modeMsgs[nextMode] || `Core protocol ${nextMode} par hai.`);
    },
    [speechSupported, handleToggleListening]
  );

  const handleToggleLiveMode = useCallback(async () => {
    if (!speechSupported) {
      setVoiceError("Live voice ke liye Chrome ya Edge browser use karein.");
      return;
    }

    if (liveModeRef.current) {
      liveModeRef.current = false;
      setIsLiveMode(false);
      stopReasonRef.current = "manual";
      clearTimeout(relistenTimerRef.current);
      clearTimeout(speakTimerRef.current);
      clearTimeout(speakWatchdogRef.current);
      recognitionRef.current?.stop?.();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      isSpeakingRef.current = false;
      setIsListening(false);
      setIsSpeaking(false);
      setMode("Standby");
      setLastLog("Live baat band kar di gayi hai, mere dost.");
      return;
    }

    const micCheck = await ensureMicrophoneAccess();
    if (!micCheck.ok) {
      setVoiceError(micCheck.error);
      setLastLog(micCheck.error);
      return;
    }
    setMicDeviceLabel(micCheck.label);

    const activePersona = PERSONAS[personaIdRef.current] || PERSONAS.jarvis;
    hasWelcomedRef.current = true;
    setHasWelcomedVoice(true);
    setVoiceReplyEnabled(true);
    voiceReplyRef.current = true;
    liveModeRef.current = true;
    setIsLiveMode(true);
    silentRetriesRef.current = 0;

    playJarvisChime();
    setMode("Listening");
    setLastLog(activePersona.introRoman);
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: "jarvis",
        personaName: activePersona.name,
        text: activePersona.introRoman,
        time: formatMsgTime(),
        via: "system",
        aiSource: "LIVE_START",
      },
    ]);

    speakWithPersona(activePersona.introRoman, {
      targetPersonaId: activePersona.id,
      forceSpeak: true,
    });
  }, [speechSupported, speakWithPersona]);

  const handleWakeUpJarvis = useCallback(() => {
    if (isLiveMode || speechSupported) {
      handleToggleLiveMode();
      return;
    }
    const activePersona = PERSONAS[personaIdRef.current] || PERSONAS.jarvis;
    hasWelcomedRef.current = true;
    setHasWelcomedVoice(true);
    setVoiceReplyEnabled(true);
    playJarvisChime();
    setLastLog(activePersona.introRoman);
    speakWithPersona(activePersona.introRoman, {
      targetPersonaId: activePersona.id,
      forceSpeak: true,
    });
  }, [isLiveMode, speechSupported, handleToggleLiveMode, speakWithPersona]);

  const handleClearMessages = useCallback(() => {
    const activePersona = PERSONAS[personaIdRef.current] || PERSONAS.jarvis;
    const resetMsg = [
      {
        id: Date.now(),
        sender: "jarvis",
        personaName: activePersona.name,
        text: `Purani guftagu saaf kar di gayi hai, mere dost! Main ${activePersona.name} hoon, chalo phir se baat shuru karte hain.`,
        time: formatMsgTime(),
        via: "system",
      },
    ];
    setMessages(resetMsg);
    setLastLog("Saved guftagu saaf kar di gayi.");
  }, []);

  const activePersona = PERSONAS[personaId] || PERSONAS.jarvis;

  const chatPanel = (
    <DashboardCard
      title="Roman Urdu Guftagu"
      badge={
        isSpeaking
          ? `${activePersona.badge} BOL RAHA HAI`
          : isListening
            ? "SUN RAHA HOON"
            : isAiThinking
              ? "SOCH RAHA HAI"
              : isLiveMode
                ? "LIVE ON"
                : "SAVED LOG"
      }
      accent={isListening || isSpeaking ? "amber" : activePersona.accent}
      className="flex h-[460px] flex-col min-h-0 lg:h-full"
    >
      <RomanUrduChat
        messages={messages}
        personaName={activePersona.name}
        onSendMessage={handleUserTalk}
        onClearMessages={handleClearMessages}
        isListening={isListening}
        isLiveMode={isLiveMode}
        isAiThinking={isAiThinking}
        onToggleListening={handleToggleListening}
        onToggleLiveMode={handleToggleLiveMode}
        speechSupported={speechSupported}
        speechLang={speechLang}
        onToggleSpeechLang={() =>
          setSpeechLang((prev) => {
            const idx = SPEECH_LANGS.indexOf(prev);
            return SPEECH_LANGS[(idx + 1) % SPEECH_LANGS.length];
          })
        }
        voiceReplyEnabled={voiceReplyEnabled}
        onToggleVoiceReply={() => setVoiceReplyEnabled((prev) => !prev)}
        voices={systemVoices}
        selectedVoiceId={
          selectedVoiceId ||
          getVoiceKey(pickPersonaVoice(personaId, systemVoices).voice) ||
          ""
        }
        onSelectVoice={setSelectedVoiceId}
        interimTranscript={interimTranscript}
        voiceError={voiceError}
      />
    </DashboardCard>
  );

  return (
    <JarvisDisplay
      mode={mode}
      onModeChange={handleModeChange}
      tasks={tasks}
      onAddTaskItem={handleAddTaskItem}
      onToggleTaskItem={handleToggleTaskItem}
      lastLog={lastLog}
      onUserTalk={handleUserTalk}
      onContextUpdate={handleContextUpdate}
      isListening={isListening}
      isLiveMode={isLiveMode}
      isSpeaking={isSpeaking}
      isAiThinking={isAiThinking}
      personaId={personaId}
      onSelectPersona={(pid) => handleSelectPersona(pid, true)}
      hasWelcomedVoice={hasWelcomedVoice}
      voiceError={voiceError}
      micDeviceLabel={micDeviceLabel}
      onWakeUpJarvis={handleWakeUpJarvis}
      onToggleLiveMode={handleToggleLiveMode}
      onToggleListening={handleToggleListening}
      speechSupported={speechSupported}
      chatPanel={chatPanel}
    />
  );
}
