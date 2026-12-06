import React from "react";

export default function Sparkline({
    values = [],
    stroke = "#22d3ee",
    fill = "rgba(34,211,238,0.18)",
    className = "mt-2 h-8 w-full",
}) {
    const safeValues = values.length >= 2 ? values : [40, 45];
    const width = 120;
    const height = 32;
    const step = width / (safeValues.length - 1);

    const points = safeValues.map((v, idx) => {
        const clamped = Math.min(100, Math.max(0, v));
        const x = Number((idx * step).toFixed(1));
        const y = Number((height - (clamped / 100) * (height - 4) - 2).toFixed(1));
        return { x, y };
    });

    const linePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
    const areaPoints = `0,${height} ${linePoints} ${width},${height}`;
    const last = points[points.length - 1];

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className={`${className} overflow-visible rounded bg-white/[0.02]`}
            aria-hidden="true"
        >
            <polygon points={areaPoints} fill={fill} />
            <polyline
                fill="none"
                stroke={stroke}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
            />
            <circle cx={last.x} cy={last.y} r="2.2" fill={stroke} />
        </svg>
    );
}
