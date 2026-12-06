import { PERSONAS, stripPersonaDots } from "./personas";

const MALE_HINTS = /male|daniel|george|ryan|david|mark|ravi|asad|guy|andrew|christopher|eric|roger|steffan/i;
const FEMALE_HINTS = /female|libby|sonia|hazel|zira|aria|jenny|samantha|heera|uzma|ana|michelle|emma|ava|neerja/i;

export async function ensureMicrophoneAccess() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        return { ok: true, label: "Browser Default Mic" };
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const track = stream.getAudioTracks()[0];
        const label = track?.label || "Microphone Connected";
        stream.getTracks().forEach((t) => t.stop());
        return { ok: true, label };
    } catch (err) {
        const name = err?.name || "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
            return {
                ok: false,
                error: "Browser ne Mic permission block ki hai — address bar ke lock/mic icon se Allow karein.",
            };
        }
        if (name === "NotFoundError" || name === "DevicesNotFoundError") {
            return {
                ok: false,
                error: "System mein koi microphone device nahi mila.",
            };
        }
        return {
            ok: false,
            error: `Mic open nahi ho saka (${name || "unknown error"}).`,
        };
    }
}

export function playJarvisChime() {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + i * 0.065);
            gain.gain.setValueAtTime(0.0001, now + i * 0.065);
            gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.065 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.065);
            osc.stop(now + i * 0.065 + 0.2);
        });

        setTimeout(() => {
            ctx.close().catch(() => {});
        }, 700);
    } catch {
        // Ignore audio context restrictions
    }
}

export function pickPersonaVoice(personaId = "jarvis") {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return { voice: null, mode: "roman" };
    }

    const persona = PERSONAS[personaId] || PERSONAS.jarvis;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) {
        return { voice: null, mode: "roman" };
    }

    const genderRegex = persona.voiceGender === "female" ? FEMALE_HINTS : MALE_HINTS;

    // 1. Prefer gender-matched Urdu voice if available (e.g. Microsoft Asad for male, Uzma for female)
    const urduGenderMatch = voices.find(
        (v) => (/^ur/i.test(v.lang) || /urdu/i.test(v.name)) && genderRegex.test(v.name)
    );
    if (urduGenderMatch) {
        return { voice: urduGenderMatch, mode: "urdu" };
    }

    // 2. For female personas (Friday, Edith, Karen), prefer a clear female voice over male Urdu so voice changes noticeably
    const genderPreferredVoice =
        voices.find(
            (v) =>
                genderRegex.test(v.name) &&
                persona.voiceLangPref.some((p) => v.lang.toLowerCase().startsWith(p.toLowerCase()))
        ) || voices.find((v) => genderRegex.test(v.name) && /^en/i.test(v.lang));

    if (genderPreferredVoice) {
        return { voice: genderPreferredVoice, mode: "roman" };
    }

    // 3. Any Urdu voice
    const anyUrdu = voices.find((v) => /^ur/i.test(v.lang) || /urdu/i.test(v.name));
    if (anyUrdu) {
        return { voice: anyUrdu, mode: "urdu" };
    }

    // 4. Preferred language fallback
    for (const langPref of persona.voiceLangPref) {
        const match = voices.find((v) => v.lang.toLowerCase().startsWith(langPref.toLowerCase()));
        if (match) {
            return { voice: match, mode: "roman" };
        }
    }

    return { voice: voices[0] || null, mode: "roman" };
}

export function formatRomanForSpeech(romanText) {
    return stripPersonaDots(romanText || "")
        .replace(/\bAssalam o Alaikum\b/gi, "Assalaam o Alaikum")
        .replace(/\bWa Alaikum Assalam\b/gi, "Wa Alaikum Assalaam")
        .replace(/\bhoon\b/gi, "hu")
        .replace(/\bmein\b/gi, "may")
        .replace(/\bhain\b/gi, "hayn")
        .replace(/\bhai\b/gi, "hay")
        .replace(/\bnahi\b/gi, "nahee")
        .replace(/\bkaroon\b/gi, "karu")
        .replace(/\bjao\b/gi, "jaao")
        .replace(/\bbolein\b/gi, "bolay")
        .replace(/\bkarein\b/gi, "karay");
}
