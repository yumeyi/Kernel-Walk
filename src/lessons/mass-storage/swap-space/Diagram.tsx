import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import { splitName } from '@/components/splitName';
import { useI18n } from '@/i18n/I18nProvider';
import { EDGES, NODES, NODE_H, NODE_W, VIEW, nodeOf, type Mode } from './model';

interface Props {
  mode: Mode;
  selected: string | null;
  onSelect: (id: string) => void;
  label: string;
}

/** Boxes and arrows for one system. The arrow of a selected box's flows is emphasized. */
export function Diagram({ mode, selected, onSelect, label }: Props) {
  const { tl } = useI18n();
  const marker = useId();
  const markerOn = useId();
  const nodes = NODES.filter((x) => x.mode === mode);
  const edges = EDGES.filter((e) => e.mode === mode);
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="group"
      aria-label={label}
      className="block h-auto w-full font-sans"
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="rgb(var(--muted))" />
        </marker>
        <marker
          id={markerOn}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="rgb(var(--accent))" />
        </marker>
      </defs>
      {edges.map((e) => {
        const a = nodeOf(e.from);
        const b = nodeOf(e.to);
        const ax = a.x + NODE_W / 2;
        const ay = a.y + NODE_H / 2;
        const bx = b.x + NODE_W / 2;
        const by = b.y + NODE_H / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        // Shift sideways first, then find where the shifted line leaves/enters each box, so the
        // arrowhead always ends on the border (never under the box that is drawn on top).
        const nx = -uy * (e.off ?? 0);
        const ny = ux * (e.off ?? 0);
        const exit = (dirx: number, diry: number) => {
          const tx = dirx === 0 ? Infinity : ((dirx > 0 ? 1 : -1) * (NODE_W / 2) - nx) / dirx;
          const ty = diry === 0 ? Infinity : ((diry > 0 ? 1 : -1) * (NODE_H / 2) - ny) / diry;
          return Math.min(tx, ty) + 2;
        };
        const ts = exit(ux, uy);
        const te = exit(-ux, -uy);
        const sx = ax + nx + ux * ts;
        const sy = ay + ny + uy * ts;
        const ex = bx + nx - ux * te;
        const ey = by + ny - uy * te;
        const on = selected !== null && (e.from === selected || e.to === selected);
        return (
          <line
            key={e.id}
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
            stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--muted))'}
            strokeWidth={on ? 2.5 : 1.5}
            markerEnd={`url(#${on ? markerOn : marker})`}
            opacity={selected !== null && !on ? 0.35 : 1}
          />
        );
      })}
      {nodes.map((nd) => {
        const on = selected === nd.id;
        return (
          <Hotspot
            key={nd.id}
            id={nd.id}
            label={tl(nd.name)}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={onSelect}
          >
            <rect
              x={nd.x}
              y={nd.y}
              width={nd.w}
              height={nd.h}
              rx={8}
              fill="rgb(var(--surface))"
              stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
              strokeWidth={on ? 3 : 1.5}
            />
            <rect
              x={nd.x}
              y={nd.y}
              width={nd.w}
              height={nd.h}
              rx={8}
              fill="rgb(var(--accent))"
              fillOpacity={on ? 0.18 : 0.06}
            />
            <text
              x={nd.x + nd.w / 2}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="rgb(var(--text))"
            >
              {(() => {
                const lines = splitName(tl(nd.name));
                const y0 = nd.y + nd.h / 2 + 5 - (lines.length - 1) * 8;
                return lines.map((ln, i) => (
                  <tspan key={i} x={nd.x + nd.w / 2} y={y0 + i * 16}>
                    {ln}
                  </tspan>
                ));
              })()}
            </text>
          </Hotspot>
        );
      })}
    </svg>
  );
}
