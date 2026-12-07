import { PERSONAS, stripPersonaDots } from "./personas";

const URDU_WORD_MAP = {
    "السلام": "Assalam",
    "علیکم": "o Alaikum",
    "وعلیکم": "Wa Alaikum",
    "کیسے": "kaise",
    "کیسی": "kaisi",
    "کیسا": "kaisa",
    "ہو": "ho",
    "ہیں": "hain",
    "ہوں": "hoon",
    "ہے": "hai",
    "آپ": "aap",
    "تم": "tum",
    "میں": "main",
    "میرا": "mera",
    "میری": "meri",
    "میرے": "mere",
    "ہم": "hum",
    "ہمارا": "hamara",
    "کیا": "kya",
    "کون": "kaun",
    "کب": "kab",
    "کہاں": "kahan",
    "کیوں": "kyun",
    "کرو": "karo",
    "کریں": "karein",
    "کرنا": "karna",
    "رہا": "raha",
    "رہی": "rahi",
    "رہے": "rahe",
    "جاروس": "Jarvis",
    "موسم": "mausam",
    "وقت": "waqt",
    "ٹائم": "time",
    "تاریخ": "tareekh",
    "آج": "aaj",
    "کل": "kal",
    "ابھی": "abhi",
    "ٹھیک": "theek",
    "اچھا": "achha",
    "شکریہ": "shukriya",
    "مدد": "madad",
    "کام": "kaam",
    "نام": "naam",
    "بتاؤ": "batao",
    "بتائیں": "batayein",
    "چلاؤ": "chalao",
    "بند": "band",
    "کھولو": "kholo",
    "سنو": "suno",
    "ہیلو": "hello",
    "سلام": "salam",
    "ہاں": "haan",
    "نہیں": "nahi",
    "جی": "ji",
    "یار": "yaar",
    "بھائی": "bhai",
    "سر": "Sir",
    "اور": "aur",
    "یا": "ya",
    "سے": "se",
    "کو": "ko",
    "کا": "ka",
    "کی": "ki",
    "کے": "ke",
    "پر": "par",
    "بھی": "bhi",
    "سب": "sab",
    "کچھ": "kuch",
    "بہت": "bohat",
    "زبردست": "zabardast",
    "مسئلہ": "masla",
    "سسٹم": "system",
    "رپورٹ": "report",
    "چیک": "check",
    "لسٹ": "list",
    "یاد": "yaad",
    "رکھو": "rakho",
    "لکھو": "likho",
    "سیو": "save",
    "دوست": "dost",
    "سناؤ": "sunao",
    "مذاق": "mazaq",
    "کھانا": "khana",
    "پانی": "paani",
    "گھر": "ghar",
    "پاکستان": "Pakistan",
    "دل": "dil",
    "بات": "baat",
    "چیز": "cheez",
    "فلم": "film",
    "گانا": "gaana",
    "پیار": "pyar",
    "خوش": "khush",
    "اداس": "udaas",
    "حال": "haal",
    "چال": "chaal",
    "مبارک": "mubarak",
    "بناؤ": "banao",
    "سمجھاؤ": "samjhao",
    "کیونکہ": "kyunki",
    "لیکن": "lekin",
    "تمہارا": "tumhara",
    "تمہاری": "tumhari",
    "تمہارے": "tumhare",
    "کونسا": "kaunsa",
    "کتنا": "kitna",
    "کتنے": "kitne",
    "کتنی": "kitni",
    "فرائیڈے": "Friday",
    "فرائڈے": "Friday",
    "ایڈتھ": "Edith",
    "کیرن": "Kiran",
    "کرن": "Kiran",
    "الٹران": "Ultron",
};

const URDU_CHAR_MAP = {
    "آ": "aa",
    "ا": "a",
    "أ": "a",
    "إ": "i",
    "ب": "b",
    "پ": "p",
    "ت": "t",
    "ٹ": "t",
    "ث": "s",
    "ج": "j",
    "چ": "ch",
    "ح": "h",
    "خ": "kh",
    "د": "d",
    "ڈ": "d",
    "ذ": "z",
    "ر": "r",
    "ڑ": "r",
    "ز": "z",
    "ژ": "zh",
    "س": "s",
    "ش": "sh",
    "ص": "s",
    "ض": "z",
    "ط": "t",
    "ظ": "z",
    "ع": "a",
    "غ": "gh",
    "ف": "f",
    "ق": "q",
    "ک": "k",
    "گ": "g",
    "ل": "l",
    "م": "m",
    "ن": "n",
    "ں": "n",
    "و": "o",
    "ہ": "h",
    "ھ": "h",
    "ۃ": "t",
    "ء": "'",
    "ی": "i",
    "ے": "e",
    "ئ": "i",
    "؟": "?",
    "،": ",",
    "۔": ".",
};

export function toRomanUrdu(text) {
    const cleaned = stripPersonaDots((text || "").trim());
    if (!cleaned) return "";
    if (!/[\u0600-\u06FF]/.test(cleaned)) {
        return cleaned;
    }

    return cleaned
        .split(/\s+/)
        .map((token) => {
            if (URDU_WORD_MAP[token]) return URDU_WORD_MAP[token];
            let out = "";
            for (const ch of token) {
                if (URDU_CHAR_MAP[ch] !== undefined) {
                    out += URDU_CHAR_MAP[ch];
                } else if (!/[\u064B-\u065F\u0670]/.test(ch)) {
                    out += ch;
                }
            }
            return out;
        })
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
}

export function createJarvisRomanUrduReply(rawText, ctx) {
    const romanText = toRomanUrdu(rawText);
    const lower = romanText.toLowerCase();
    const { metrics, weather, unit, tasks, now, personaId = "jarvis" } = ctx;
    const persona = PERSONAS[personaId] || PERSONAS.jarvis;

    const tempDisplay =
        unit === "C" ? `${weather.tempC}°C` : `${Math.round((weather.tempC * 9) / 5 + 32)}°F`;

    if (
        /(uth jao|utho|othu|wake up|daddy|home|shuru|start|activate)/.test(lower) &&
        lower.length < 40
    ) {
        return {
            reply: persona.introRoman,
            urdu: persona.introUrdu,
            nextMode: "Listening",
            newTaskTitle: null,
        };
    }

    if (/(assalam|salam|aoa|hello|hi\b|hey\b)/.test(lower)) {
        return {
            reply: "Wa Alaikum Assalam mere dost! Kaise ho yaar? Main bilkul tayyar hoon, batao aaj kya karna hai?",
            urdu: "وعلیکم السلام میرے دوست! کیسے ہو یار؟ میں بالکل تیار ہوں، بتاؤ آج کیا کرنا ہے؟",
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(kaise ho|kya hal|kya haal|theek ho|how are you)/.test(lower)) {
        return {
            reply: `Alhamdulillah yaar, main bilkul mast hoon! CPU ${metrics.cpu}% aur Neural Load ${metrics.neural}% par normal chal raha hai. Tum sunao?`,
            urdu: "الحمدللہ یار، میں بالکل مست ہوں! تم سناؤ، کیسے ہو؟",
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(diag|diagnostic|check karo|scan)/.test(lower)) {
        return {
            reply: `Diagnostic protocol shuru kar diya gaya hai. CPU ${metrics.cpu}%, Memory ${metrics.memory}%, aur Uplink Latency ${metrics.latency} ms hai.`,
            nextMode: "Diagnostic",
            newTaskTitle: null,
        };
    }

    if (/(sun|listen|sunno|awaz|mic)/.test(lower)) {
        return {
            reply: "Ji Sir, main Listening mode mein aa gaya hoon. Aap apni baat kahein.",
            nextMode: "Listening",
            newTaskTitle: null,
        };
    }

    if (/(process|kaam karo|analyze|chalao)/.test(lower)) {
        return {
            reply: "Processing protocol activate ho gaya hai, main aap ke hukam par kaam kar raha hoon.",
            nextMode: "Processing",
            newTaskTitle: null,
        };
    }

    if (/(standby|ruk|stop|aram)/.test(lower)) {
        return {
            reply: "Core protocol ab Standby mode par shift kar diya gaya hai, Sir.",
            nextMode: "Standby",
            newTaskTitle: null,
        };
    }

    if (/(mausam|mosam|weather|garmi|sardi|barish|hawa|temp)/.test(lower)) {
        return {
            reply: `${weather.city} mein is waqt darja hararat ${tempDisplay} hai, mausam ${weather.condition} aur hawa ${weather.wind} km/h chal rahi hai.`,
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(waqt|time|baja|tareekh|date|din)/.test(lower)) {
        const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
        const dateStr = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
        return {
            reply: `Is waqt ${timeStr} ho rahe hain aur aaj ${dateStr} hai, Sir.`,
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(system|cpu|memory|status|halat|speed|throughput)/.test(lower)) {
        return {
            reply: `System ki haalat behtareen hai: CPU ${metrics.cpu}%, Memory ${metrics.memory}%, Neural Load ${metrics.neural}%, aur Throughput ${metrics.throughput} Mb/s hai.`,
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(shukriya|thanks|thank you|meherbani)/.test(lower)) {
        return {
            reply: "Aap ka bohat shukriya Sir! Jab bhi zaroorat ho bas awaaz de dein.",
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(naam|name|kaun ho|who are you)/.test(lower)) {
        return {
            reply: `Main ${persona.name} hoon — ${persona.introRoman}`,
            urdu: persona.introUrdu,
            nextMode: null,
            newTaskTitle: null,
        };
    }

    if (/(kaam|task|directive|list|yaad|add)/.test(lower)) {
        const pending = tasks.filter((t) => !t.done).length;
        const addMatch = romanText.match(
            /(?:add\s+(?:a\s+)?(?:task|directive)?|yaad\s+(?:rakhna|rakho)?|kaam\s+(?:add\s+)?(?:karo)?|directive)\s*[:-]?\s*(.+)/i
        );
        if (addMatch && addMatch[1] && addMatch[1].trim().length > 2 && !/(kitne|batao|list|kya|how many)/i.test(lower)) {
            const title = addMatch[1].replace(/^(?:karo|rakhna|rakho|to)\s+/i, "").trim();
            if (title.length > 1) {
                return {
                    reply: `Ji Sir, maine "${title}" ko Active Directives list mein save kar diya hai.`,
                    nextMode: null,
                    newTaskTitle: title,
                };
            }
        }
        return {
            reply: `Aap ki list mein kul ${tasks.length} directives hain jin mein se ${pending} abhi baaqi hain.`,
            nextMode: null,
            newTaskTitle: null,
        };
    }

    return {
        reply: "Yaar abhi AI server se rabta slow hai, lekin main sun raha hoon — ek dafa phir bolo mere dost!",
        urdu: "یار ابھی اے آئی سرور سے رابطہ سست ہے، لیکن میں سن رہا ہوں — ایک دفعہ پھر بولو میرے دوست!",
        nextMode: null,
        newTaskTitle: null,
    };
}
