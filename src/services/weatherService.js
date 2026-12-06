const OPEN_METEO_URL =
    "https://api.open-meteo.com/v1/forecast?latitude=28.4212&longitude=70.2989&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&forecast_days=1";

export const FALLBACK_WEATHER = {
    city: "Rahim Yar Khan, PK",
    tempC: 19,
    humidity: 44,
    wind: 11,
    condition: "Clear Night Sky",
    isLive: false,
    slots: [
        { time: "02:00", tempC: 17, code: 0 },
        { time: "06:00", tempC: 15, code: 0 },
        { time: "12:00", tempC: 20, code: 1 },
        { time: "18:00", tempC: 22, code: 2 },
    ],
};

export function weatherLabel(code) {
    if (code === 0) return "Clear Sky";
    if ([1, 2].includes(code)) return "Partly Cloudy";
    if (code === 3) return "Overcast";
    if ([45, 48].includes(code)) return "Haze / Fog";
    if ([51, 53, 55, 56, 57].includes(code)) return "Light Drizzle";
    if ([61, 63, 65, 80, 81, 82].includes(code)) return "Rain Showers";
    if ([95, 96, 99].includes(code)) return "Storm Alert";
    return "Nominal Sky";
}

export async function fetchRahimYarKhanWeather() {
    const start = performance.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
        const res = await fetch(OPEN_METEO_URL, { signal: controller.signal });
        if (!res.ok) {
            throw new Error(`Open-Meteo HTTP ${res.status}`);
        }
        const data = await res.json();
        const rttMs = Math.max(12, Math.round(performance.now() - start));
        if (!data?.current) {
            throw new Error("Invalid weather payload");
        }

        const pickHours = [2, 6, 12, 18].map((h) => ({
            time: `${String(h).padStart(2, "0")}:00`,
            tempC: Math.round(data.hourly?.temperature_2m?.[h] ?? data.current.temperature_2m),
            code: data.hourly?.weather_code?.[h] ?? data.current.weather_code,
        }));

        return {
            weather: {
                city: "Rahim Yar Khan, PK",
                tempC: Math.round(data.current.temperature_2m),
                humidity: Math.round(data.current.relative_humidity_2m ?? 44),
                wind: Math.round(data.current.wind_speed_10m ?? 11),
                condition: weatherLabel(data.current.weather_code),
                isLive: true,
                slots: pickHours,
            },
            pingMs: rttMs,
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timeoutId);
    }
}
