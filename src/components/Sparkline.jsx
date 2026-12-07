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

    const linePath = points.reduce((path, point, index) => {
        if (index === 0) return `M ${point.x} ${point.y}`;
        const previous = points[index - 1];
        const beforePrevious = points[index - 2] || previous;
        const next = points[index + 1] || point;
        const controlOneX = previous.x + (point.x - beforePrevious.x) / 6;
        const controlOneY = previous.y + (point.y - beforePrevious.y) / 6;
        const controlTwoX = point.x - (next.x - previous.x) / 6;
        const controlTwoY = point.y - (next.y - previous.y) / 6;
        return `${path} C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${point.x} ${point.y}`;
    }, "");
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
    const last = points[points.length - 1];

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className={`${className} overflow-visible rounded bg-white/[0.02]`}
            aria-hidden="true"
        >
            <path d={areaPath} fill={fill} />
            <path
                d={linePath}
                fill="none"
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx={last.x} cy={last.y} r="2.2" fill={stroke} />
        </svg>
    );
}
