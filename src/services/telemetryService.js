const DEFAULT_LOCAL_STATS_URL = import.meta.env.VITE_LOCAL_STATS_URL || "http://localhost:4000/stats";
const PING_TARGET_URL =
    "https://api.open-meteo.com/v1/forecast?latitude=28.4212&longitude=70.2989&current=temperature_2m";

export function readBrowserHardwareInfo() {
    if (typeof navigator === "undefined") {
        return { cores: 4, ramGb: null, downlinkMbps: null, netRtt: null };
    }
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return {
        cores: navigator.hardwareConcurrency || 4,
        ramGb: typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null,
        downlinkMbps: typeof conn?.downlink === "number" ? conn.downlink : null,
        netRtt: typeof conn?.rtt === "number" && conn.rtt > 0 ? conn.rtt : null,
    };
}

export async function probeLocalSystemStats() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    try {
        const res = await fetch(DEFAULT_LOCAL_STATS_URL, {
            signal: controller.signal,
            cache: "no-store",
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (typeof data?.cpu !== "number") return null;
        return {
            cpu: Math.min(100, Math.max(0, Math.round(data.cpu))),
            memory: Math.min(100, Math.max(0, Math.round(data.memory ?? 60))),
            neural: Math.min(100, Math.max(0, Math.round(data.neural ?? 55))),
            latency: Math.max(1, Math.round(data.latency ?? 20)),
            throughput: Math.max(1, Math.round(data.throughput ?? 800)),
            source: "LOCAL_DAEMON",
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export async function measureLivePingMs() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const start = performance.now();
    try {
        await fetch(PING_TARGET_URL, { signal: controller.signal, cache: "no-store" });
        return Math.max(8, Math.round(performance.now() - start));
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export function computeReactiveTelemetry(prev, mode, hwInfo, livePingMs) {
    const cpuBase =
        mode === "Processing" ? 78 : mode === "Diagnostic" ? 64 : mode === "Listening" ? 54 : 42;
    const neuralBase =
        mode === "Processing" ? 84 : mode === "Diagnostic" ? 71 : mode === "Listening" ? 66 : 53;

    // Slight influence from real hardware concurrency (more cores -> slightly lower idle load)
    const coreOffset = Math.max(-6, Math.min(6, Math.round((8 - hwInfo.cores) * 0.8)));

    const cpu = Math.min(
        98,
        Math.max(10, cpuBase + coreOffset + Math.floor(Math.random() * 9 - 4))
    );

    const ramBase = hwInfo.ramGb ? Math.max(32, Math.min(72, 76 - hwInfo.ramGb * 2)) : prev.memory;
    const memory = Math.min(
        92,
        Math.max(28, Math.round(prev.memory * 0.65 + ramBase * 0.35 + (Math.random() * 4 - 2)))
    );

    const neural = Math.min(99, Math.max(18, neuralBase + Math.floor(Math.random() * 9 - 4)));

    const latency = livePingMs ?? hwInfo.netRtt ?? Math.max(11, 28 + Math.floor(Math.random() * 10 - 4));

    const baseThroughput = hwInfo.downlinkMbps
        ? Math.round(hwInfo.downlinkMbps * 100)
        : mode === "Processing"
          ? 1120
          : 740;
    const throughput = Math.max(
        50,
        baseThroughput +
            (mode === "Processing" ? 180 : 0) +
            Math.floor(Math.random() * 65 - 20)
    );

    return {
        cpu,
        memory,
        neural,
        latency,
        throughput,
        source: livePingMs ? "BROWSER+PING" : "BROWSER",
    };
}
