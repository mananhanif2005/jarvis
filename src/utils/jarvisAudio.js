import { PERSONAS, stripPersonaDots } from "./personas";

const MALE_HINTS = /\bmale\b|daniel|george|ryan|david|mark|ravi|asad|guy|andrew|christopher|eric|roger|steffan|hemant|madhur/i;
const FEMALE_HINTS = /\bfemale\b|libby|sonia|hazel|zira|aria|jenny|samantha|heera|uzma|ana|michelle|emma|ava|neerja|kalpana|swara/i;

export async function ensureMicrophoneAccess() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        return {
            ok: false,
            error: "Mic access denied or blocked. Please allow mic in browser settings.",
        };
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
                error: "Mic access denied or blocked. Please allow mic in browser settings.",
            };
        }
        if (name === "NotFoundError" || name === "DevicesNotFoundError") {
            return {
                ok: false,
                error: "No microphone was found. Connect a microphone and try again.",
            };
        }
        return {
            ok: false,
            error: `Microphone could not be opened (${name || "unknown error"}).`,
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

export function pickPersonaVoice(personaId = "jarvis", availableVoices) {
    const persona = PERSONAS[personaId] || PERSONAS.jarvis;
    const voices =
        availableVoices ||
        (typeof window !== "undefined" && "speechSynthesis" in window
            ? window.speechSynthesis.getVoices()
            : []);
    if (!voices.length) {
        return { voice: null, mode: "roman" };
    }

    const genderRegex = persona.voiceGender === "female" ? FEMALE_HINTS : MALE_HINTS;
    const preferredLanguages = persona.voiceLangPref || [];
    const languageMatches = preferredLanguages.flatMap((language) =>
        voices.filter((voice) => (voice.lang || "").toLowerCase().startsWith(language.toLowerCase()))
    );
    const preferredVoice =
        languageMatches.find((voice) => genderRegex.test(voice.name || "")) ||
        languageMatches[0] ||
        voices.find((voice) => genderRegex.test(voice.name || "")) ||
        voices[0];

    return { voice: preferredVoice, mode: "roman" };
}

export function formatRomanForSpeech(romanText) {
    const cleanedText = stripPersonaDots(romanText || "")
        .replace(/[`*_#>]/g, " ")
        .replace(/[^\p{L}\p{N}\s.,!?;:'"-]/gu, " ")
        .replace(/\r?\n+/g, ", ")
        .replace(/\s+([,.!?;:])/g, "$1")
        .replace(/([,.!?;:])(?=\S)/g, "$1 ")
        .replace(/\s{2,}/g, " ")
        .replace(/\bAssalam o Alaikum\b/gi, "Assalaam o Alaikum")
        .replace(/\bWa Alaikum Assalam\b/gi, "Wa Alaikum Assalaam")
        .replace(/\bmein\b/gi, "may")
        .replace(/\bhain\b/gi, "hayn")
        .replace(/\bhai\b/gi, "hay")
        .replace(/\bnahi\b/gi, "nahee")
        .replace(/\bkaroon\b/gi, "karu")
        .replace(/\bjao\b/gi, "jaao")
        .replace(/\bbolein\b/gi, "bolay")
        .replace(/\bkarein\b/gi, "karay")
        .replace(/\bJarvis\b/gi, "Jarvis")
        .trim();

    const sentences = cleanedText.match(/[^.!?]+[.!?]?/g) || [];
    return sentences
        .map((sentence) => {
            let remaining = sentence.trim();
            const chunks = [];
            while (remaining.length > 140) {
                const pauseAt = remaining.lastIndexOf(" ", 130);
                const splitAt = pauseAt > 80 ? pauseAt : remaining.indexOf(" ", 140);
                if (splitAt < 0) break;
                chunks.push(`${remaining.slice(0, splitAt).trim()},`);
                remaining = remaining.slice(splitAt + 1).trim();
            }
            if (remaining) chunks.push(remaining);
            return chunks.join(" ");
        })
        .filter(Boolean)
        .join(" ");
}
