interface Props {
  rpm: number;
  label: string;
}

const TRACKS = 5;

/** Top view of a platter: concentric tracks, one sector wedge, and the head on the arm. Decorative spin. */
export function Platter({ rpm, label }: Props) {
  // Real speed is far too fast to see: slowed down 400×, so 7200 RPM turns once in ~3.3 s.
  const seconds = (60 / rpm) * 400;
  const cx = 100;
  const cy = 100;
  const r0 = 22;
  const r1 = 92;
  const step = (r1 - r0) / TRACKS;
  const rIn = r0 + step * 2;
  const rOut = r0 + step * 3;
  const a = (Math.PI / 180) * 10;
  const pt = (r: number, ang: number) => `${cx + r * Math.cos(ang)} ${cy + r * Math.sin(ang)}`;
  const sector = `M ${pt(rIn, -a)} L ${pt(rOut, -a)} A ${rOut} ${rOut} 0 0 1 ${pt(rOut, a)} L ${pt(rIn, a)} A ${rIn} ${rIn} 0 0 0 ${pt(rIn, -a)} Z`;
  return (
    <svg
      viewBox="0 0 220 200"
      role="img"
      aria-label={label}
      className="mx-auto block h-auto w-full max-w-[16rem]"
    >
      <g
        className="motion-safe:animate-spin"
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          animationDuration: `${seconds}s`,
          animationTimingFunction: 'linear',
        }}
      >
        <circle
          cx={cx}
          cy={cy}
          r={r1}
          fill="rgb(var(--surface-2))"
          stroke="rgb(var(--border))"
          strokeWidth={1.5}
        />
        {Array.from({ length: TRACKS }, (_, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r0 + step * (i + 0.5)}
            fill="none"
            stroke="rgb(var(--muted))"
            strokeOpacity={0.45}
            strokeWidth={step * 0.6}
          />
        ))}
        {/* one sector: a short arc of ONE track */}
        <path d={sector} fill="rgb(var(--accent))" fillOpacity={0.55} />
        <circle cx={cx} cy={cy} r={r0 - 6} fill="rgb(var(--bg))" stroke="rgb(var(--border))" />
      </g>
      {/* actuator arm and head (fixed in the picture) */}
      <line
        x1={196}
        y1={20}
        x2={cx + r0 + step * 2.5}
        y2={cy - 6}
        stroke="rgb(var(--text))"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={cx + r0 + step * 2.5} cy={cy - 6} r={4} fill="rgb(var(--accent))" />
    </svg>
  );
}
