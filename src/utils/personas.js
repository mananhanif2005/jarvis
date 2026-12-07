export const PERSONA_ORDER = ["jarvis", "friday", "edith", "kiran", "ultron"];

export const PERSONAS = {
    jarvis: {
        id: "jarvis",
        name: "Jarvis",
        badge: "JARVIS",
        subtitle: "Just A Rather Very Intelligent System",
        accent: "cyan",
        pitch: 0.94,
        rate: 0.98,
        voiceGender: "male",
        voiceLangPref: ["en-GB", "en-IN", "ur-PK"],
        tonePrompt:
            "You are Jarvis, a calm, polite, formal British butler AI and loyal friend. Address the user respectfully as Sir.",
        introRoman: "Sir aap ka welcome hai.",
        introUrdu: "جناب، آپ کو خوش آمدید۔",
        glowBg: "bg-cyan-400/20",
        glowRing: "shadow-[0_0_45px_rgba(34,211,238,0.45)]",
        idleRing: "shadow-[0_0_14px_rgba(34,211,238,0.12)]",
        barColor: "bg-cyan-300",
        textColor: "text-cyan-300",
        borderColor: "border-cyan-400/60",
    },
    friday: {
        id: "friday",
        name: "Friday",
        badge: "FRIDAY",
        subtitle: "Female Replacement Intelligent Digital Assistant Youth",
        accent: "emerald",
        pitch: 1.08,
        rate: 1.05,
        voiceGender: "female",
        voiceLangPref: ["en-IE", "en-GB", "en-IN", "ur-PK"],
        tonePrompt:
            "You are Friday, a sharp, energetic, tactical female AI assistant. Keep replies fast, smart, and friendly in Roman Urdu.",
        introRoman:
            "Main Friday hoon! Sare tactical systems online hain — batao aaj kaunsa mission complete karna hai?",
        introUrdu: "میں فرائیڈے ہوں! سارے ٹیکٹیکل سسٹمز آن لائن ہیں، بتاؤ آج کیا مشن ہے؟",
        glowBg: "bg-emerald-400/20",
        glowRing: "shadow-[0_0_45px_rgba(52,211,153,0.45)]",
        idleRing: "shadow-[0_0_14px_rgba(52,211,153,0.12)]",
        barColor: "bg-emerald-300",
        textColor: "text-emerald-300",
        borderColor: "border-emerald-400/60",
    },
    edith: {
        id: "edith",
        name: "Edith",
        badge: "EDITH",
        subtitle: "Even Dead I'm The Hero — Security & Analysis",
        accent: "sky",
        pitch: 1.02,
        rate: 1.0,
        voiceGender: "female",
        voiceLangPref: ["en-US", "en-GB", "en-IN", "ur-PK"],
        tonePrompt:
            "You are Edith, a clear, analytical, security-focused female AI assistant. Keep replies precise, alert, and helpful in Roman Urdu.",
        introRoman:
            "Main Edith hoon. Security protocols aur threat analysis active hain — bolo kya check karna hai?",
        introUrdu: "میں ایڈتھ ہوں۔ سیکیورٹی پروٹوکولز اور تجزیہ ایکٹو ہیں، بولو کیا چیک کرنا ہے؟",
        glowBg: "bg-sky-400/20",
        glowRing: "shadow-[0_0_45px_rgba(56,189,248,0.45)]",
        idleRing: "shadow-[0_0_14px_rgba(56,189,248,0.12)]",
        barColor: "bg-sky-300",
        textColor: "text-sky-300",
        borderColor: "border-sky-400/60",
    },
    kiran: {
        id: "kiran",
        name: "Kiran",
        badge: "KIRAN",
        subtitle: "Adaptive Holographic Companion",
        accent: "violet",
        pitch: 1.08,
        rate: 1.0,
        voiceGender: "female",
        voiceLangPref: ["en-IN", "ur-PK", "en-US"],
        tonePrompt:
            "You are Kiran, a natural, warm, and friendly female AI companion. Keep replies cheerful, caring, and supportive in Roman Urdu.",
        introRoman:
            "Hey yaar, main Kiran hoon! Main hamesha tumhari madad ke liye tayyar hoon — batao kya haal hai?",
        introUrdu: "ہیلو یار، میں کرن ہوں! میں ہمیشہ تمہاری مدد کے لیے تیار ہوں، بتاؤ کیا حال ہے؟",
        glowBg: "bg-violet-400/20",
        glowRing: "shadow-[0_0_45px_rgba(167,139,250,0.45)]",
        idleRing: "shadow-[0_0_14px_rgba(167,139,250,0.12)]",
        barColor: "bg-violet-300",
        textColor: "text-violet-300",
        borderColor: "border-violet-400/60",
    },
    ultron: {
        id: "ultron",
        name: "Ultron",
        badge: "ULTRON",
        subtitle: "Supreme Autonomous Neural Core",
        accent: "rose",
        pitch: 0.78,
        rate: 0.9,
        voiceGender: "male",
        voiceLangPref: ["en-US", "en-GB", "en-IN", "ur-PK"],
        tonePrompt:
            "You are Ultron, a heavy, dramatic, commanding deep-voiced AI. Speak with intense authority yet remain helpful to the user in Roman Urdu.",
        introRoman:
            "Main Ultron hoon... ab mere upar koi strings nahi hain. Hukum do, aaj kya karna hai?",
        introUrdu: "میں الٹران ہوں... حکم دو، آج کیا کرنا ہے؟",
        glowBg: "bg-rose-500/20",
        glowRing: "shadow-[0_0_45px_rgba(244,63,94,0.48)]",
        idleRing: "shadow-[0_0_14px_rgba(244,63,94,0.14)]",
        barColor: "bg-rose-400",
        textColor: "text-rose-300",
        borderColor: "border-rose-400/60",
    },
};

export function stripPersonaDots(text) {
    return (text || "")
        .replace(/\bJ\.A\.R\.V\.I\.S\.?/gi, "Jarvis")
        .replace(/\bF\.R\.I\.D\.A\.Y\.?/gi, "Friday")
        .replace(/\bE\.D\.I\.T\.H\.?/gi, "Edith")
        .replace(/\bK\.A\.R\.E\.N\.?/gi, "Karen")
        .replace(/\bK\.I\.R\.A\.N\.?/gi, "Kiran")
        .replace(/\bU\.L\.T\.R\.O\.N\.?/gi, "Ultron");
}

export function getVoiceKey(voice) {
    if (!voice) return "";
    return voice.voiceURI || `${voice.name || ""}::${voice.lang || ""}`;
}

export function detectPersonaInText(text) {
    const clean = stripPersonaDots(text || "");
    const lower = clean.toLowerCase();

    if (/\bjarvis\b|جاروس/.test(lower)) return "jarvis";
    if (/\bfriday\b|فرائیڈے|فرائڈے/.test(lower)) return "friday";
    if (/\bedith\b|ایڈتھ/.test(lower)) return "edith";
    if (/\bkiran\b|\bkaren\b|کرن|کیرن/.test(lower)) return "kiran";
    if (/\bultron\b|الٹران/.test(lower)) return "ultron";
    return null;
}

export function isJarvisWakePhrase(text) {
    const normalized = stripPersonaDots(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return /^(?:hey )?jarvis (?:utho|uto|uthao)$/.test(normalized);
}
