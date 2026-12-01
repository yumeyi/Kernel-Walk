import { procFill, procInk } from '@/components/procColor';
import { progOpText } from '@/engine/semProgram';
import {
  holders,
  N,
  philState,
  scenario,
  threadStatus,
  type PhilState,
  type ScenarioId,
  type State,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const CX = 180;
const CY = 165;
const SEAT_R = 112;
const rad = (deg: number) => (deg * Math.PI) / 180;
const seatAngle = (i: number) => -90 + i * (360 / N);
const pos = (angle: number, r: number) =>
  [CX + r * Math.cos(rad(angle)), CY + r * Math.sin(rad(angle))] as const;

const FILL: Record<PhilState, string> = {
  thinking: 'rgb(var(--surface-2))',
  hungry: 'rgb(var(--accent) / 0.25)',
  one: 'rgb(var(--accent) / 0.25)',
  two: 'rgb(var(--accent) / 0.25)',
  waiting: 'rgb(var(--warn) / 0.35)',
  eating: 'rgb(var(--ok) / 0.4)',
  leaving: 'rgb(var(--surface))',
  done: 'rgb(var(--surface))',
};
const STROKE: Record<PhilState, string> = {
  thinking: 'rgb(var(--border))',
  hungry: 'rgb(var(--accent))',
  one: 'rgb(var(--accent))',
  two: 'rgb(var(--accent))',
  waiting: 'rgb(var(--warn))',
  eating: 'rgb(var(--ok))',
  leaving: 'rgb(var(--ok))',
  done: 'rgb(var(--border))',
};

export function Stage({
  id,
  state,
  t,
  onStep,
  full,
}: {
  id: ScenarioId;
  state: State;
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const held = holders(id, state);
  const scn = scenario(id);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,360px)_1fr]">
        <svg
          viewBox="0 0 360 330"
          className="h-auto w-full max-w-[360px]"
          role="img"
          aria-label={t('table.label')}
        >
          <circle
            cx={CX}
            cy={CY}
            r={SEAT_R - 38}
            fill="rgb(var(--surface-2))"
            stroke="rgb(var(--border))"
          />
          {held.map((h, k) => {
            const between = seatAngle(k) - 36; // chopstick k sits between philosopher k−1 and k
            let angle = between;
            let r0 = 52;
            let r1 = 78;
            if (h !== null) {
              // slide toward the holder's seat
              // take the short way round: chopstick 0 and the last seat straddle the ±180° seam
              const diff = ((((seatAngle(h) - between) % 360) + 540) % 360) - 180;
              angle = between + diff * 0.55;
              r0 = 84;
              r1 = 100;
            }
            const [x0, y0] = pos(angle, r0);
            const [x1, y1] = pos(angle, r1);
            return (
              <line
                key={k}
                x1={x0}
                y1={y0}
                x2={x1}
                y2={y1}
                strokeWidth={6}
                strokeLinecap="round"
                stroke={h === null ? 'rgb(var(--muted))' : procFill(h)}
              />
            );
          })}
          {Array.from({ length: N }, (_, i) => {
            const [x, y] = pos(seatAngle(i), SEAT_R);
            const st = philState(id, state, i);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={27} fill={FILL[st]} stroke={STROKE[st]} strokeWidth={3} />
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fontSize={15}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  P{i}
                </text>
              </g>
            );
          })}
          {held.map((_, k) => {
            const [x, y] = pos(seatAngle(k) - 36, 36);
            return (
              <text
                key={k}
                x={x}
                y={y + 4}
                textAnchor="middle"
                // ≥ 10 px on a phone, where the 360-unit table renders about 350 px wide
                fontSize={11}
                fill="rgb(var(--muted))"
                className="font-mono"
              >
                c{k}
              </text>
            );
          })}
        </svg>

        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-xs">
          {Array.from({ length: N }, (_, i) => {
            const st = philState(id, state, i);
            const status = threadStatus(id, state, i);
            const op = scn.threads[i]![state.threads[i]!.pc];
            return (
              <li
                key={i}
                className="flex flex-wrap items-center gap-2 rounded border px-2 py-1"
                style={{ borderColor: state.last === i ? procFill(i) : 'rgb(var(--border))' }}
              >
                <span
                  className="rounded px-1.5 py-0.5 font-mono font-semibold"
                  style={{ background: procFill(i), color: procInk(i) }}
                >
                  P{i}
                </span>
                <span className="w-24 shrink-0">{t(`phil.${st}` as StringKey)}</span>
                <span
                  className="min-w-0 flex-1 font-mono text-[10.5px] text-muted"
                  title={t('next.title')}
                >
                  {op ? progOpText(op) : '—'}
                </span>
                <button
                  type="button"
                  className="btn btn-primary px-2 py-0.5 text-xs"
                  disabled={status !== 'ok' || full}
                  onClick={() => onStep(i)}
                >
                  {status === 'done'
                    ? t('thread.finished', { n: i })
                    : status === 'blocked'
                      ? t('thread.blocked', { n: i })
                      : t('thread.step', { n: i })}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="m-0 text-xs text-muted">
        {held
          .map((h, k) =>
            t('chop.label', {
              n: k,
              state: h === null ? t('chop.free') : t('chop.held', { n: h }),
            }),
          )
          .join(' · ')}
        {id === 'room' && <> · room = {state.sems.values.room}</>}
      </p>
      {state.deadlock && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.deadlock')}
        </p>
      )}
      {state.violated && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.violation')}
        </p>
      )}
    </div>
  );
}
