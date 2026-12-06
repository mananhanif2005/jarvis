import { createJarvisRomanUrduReply, toRomanUrdu } from "../utils/romanUrdu";
import { PERSONAS, stripPersonaDots } from "../utils/personas";

const FREE_A0_ENDPOINT = "https://api.a0.dev/ai/llm";

function buildSystemPrompt(ctx) {
    const { metrics, weather, unit, tasks, mode, now, personaId = "jarvis" } = ctx;
    const persona = PERSONAS[personaId] || PERSONAS.jarvis;
    const tempDisplay =
        unit === "C" ? `${weather.tempC}°C` : `${Math.round((weather.tempC * 9) / 5 + 32)}°F`;
    const pendingCount = tasks.filter((t) => !t.done).length;
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });

    return [
        persona.tonePrompt,
        `IMPORTANT: Always write your plain name as ${persona.name} with no dots or periods between letters.`,
        "Talk warmly like a loyal friend and ALWAYS answer the user's question directly, helpfully, and naturally in 1-3 short sentences.",
        "Return ONLY valid JSON with two keys: {\"roman\": \"...\", \"urdu\": \"...\"}.",
        `- 'roman': natural Roman Urdu (Latin script ONLY, using plain name ${persona.name}). NEVER put Arabic/Urdu script in 'roman'.`,
        "- 'urdu': exact same sentence written in clean Urdu script (اردو) so Urdu speech synthesis can pronounce it cleanly.",
        `Live HUD context: ActiveAI=${persona.name}, Mode=${mode}, Time=${timeStr}, City=${weather.city}, Temp=${tempDisplay}, Weather=${weather.condition}, Humidity=${weather.humidity}%, Wind=${weather.wind} km/h, CPU=${metrics.cpu}%, Memory=${metrics.memory}%, Neural=${metrics.neural}%, Ping=${metrics.latency}ms, PendingTasks=${pendingCount}/${tasks.length}.`,
    ].join(" ");
}

function parseDualReply(rawText) {
    const trimmed = stripPersonaDots((rawText || "").trim());
    if (!trimmed) return null;

    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
        try {
            const parsed = JSON.parse(jsonMatch[0]);
            const roman = stripPersonaDots(toRomanUrdu(parsed.roman || parsed.text || ""));
            const urdu = typeof parsed.urdu === "string" ? stripPersonaDots(parsed.urdu.trim()) : "";
            if (roman) {
                return { roman, urdu };
            }
        } catch {
            // Fall through to plain text handling
        }
    }

    const roman = stripPersonaDots(toRomanUrdu(trimmed.replace(/```json|```/g, "").trim()));
    return roman
        ? { roman, urdu: /[\u0600-\u06FF]/.test(trimmed) ? stripPersonaDots(trimmed) : "" }
        : null;
}

function detectLocalHudActions(romanText, ctx) {
    const local = createJarvisRomanUrduReply(romanText, ctx);
    return {
        nextMode: local.nextMode,
        newTaskTitle: local.newTaskTitle,
        fallbackReply: stripPersonaDots(local.reply),
        fallbackUrdu: stripPersonaDots(local.urdu || ""),
    };
}

export async function generateJarvisAiReply(userText, historyMessages, ctx) {
    const romanInput = toRomanUrdu(userText);
    const { nextMode, newTaskTitle, fallbackReply, fallbackUrdu } = detectLocalHudActions(
        romanInput,
        ctx
    );

    const customUrl = import.meta.env.VITE_FREE_AI_API_URL?.trim();
    const customKey = import.meta.env.VITE_FREE_AI_API_KEY?.trim();
    const customModel = import.meta.env.VITE_FREE_AI_MODEL?.trim();

    const recentHistory = historyMessages
        .slice(-8)
        .filter((m) => m.via !== "system" || m.sender === "jarvis")
        .map((m) => ({
            role: m.sender === "user" ? "user" : "assistant",
            content: stripPersonaDots(m.text),
        }));

    const payloadMessages = [
        { role: "system", content: buildSystemPrompt(ctx) },
        ...recentHistory,
        { role: "user", content: romanInput },
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
        if (customUrl) {
            const headers = { "Content-Type": "application/json" };
            if (customKey) {
                headers.Authorization = `Bearer ${customKey}`;
            }

            const res = await fetch(customUrl, {
                method: "POST",
                headers,
                signal: controller.signal,
                body: JSON.stringify({
                    model: customModel || "openai",
                    messages: payloadMessages,
                    temperature: 0.7,
                    max_tokens: 240,
                }),
            });

            if (res.ok) {
                const contentType = res.headers.get("content-type") || "";
                const raw = contentType.includes("application/json")
                    ? await res.json()
                    : await res.text();
                const textOut =
                    typeof raw === "string"
                        ? raw
                        : raw?.completion || raw?.choices?.[0]?.message?.content || raw?.text || "";
                const parsed = parseDualReply(textOut);
                if (parsed) {
                    return {
                        reply: parsed.roman,
                        urduReply: parsed.urdu,
                        nextMode,
                        newTaskTitle,
                        aiSource: "CUSTOM_AI",
                    };
                }
            }
        }

        const res = await fetch(FREE_A0_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({ messages: payloadMessages }),
        });

        if (!res.ok) {
            throw new Error(`Free AI HTTP ${res.status}`);
        }

        const data = await res.json();
        const parsed = parseDualReply(data?.completion || data?.text || "");
        if (!parsed) {
            throw new Error("Empty AI completion");
        }

        return {
            reply: parsed.roman,
            urduReply: parsed.urdu,
            nextMode,
            newTaskTitle,
            aiSource: "AI",
        };
    } catch {
        return {
            reply: fallbackReply,
            urduReply: fallbackUrdu,
            nextMode,
            newTaskTitle,
            aiSource: "LOCAL_FALLBACK",
        };
    } finally {
        clearTimeout(timeoutId);
    }
}
