import { Hotspot } from '@/components/Hotspot';
import { useMediaQuery } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { FIELD_ORDER, FIELDS, SAMPLES, type FieldId, type SampleId } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Wide rows hold name · value · storage tag on one line. A phone gets a 340-wide viewBox drawn
 * about 1:1 (10 px floor, ARCHITECTURE §8) with the value on a second line of each row, instead
 * of a 640-wide listing that scrolled the storage tags out of view.
 */
const WIDE = { w: 640, rowH: 34, top: 56, two: false };
const NARROW = { w: 340, rowH: 46, top: 58, two: true };
const GAP = 6;

interface Props {
  sample: SampleId;
  selected: FieldId | null;
  onSelect: (id: FieldId) => void;
  t: T;
}

/** A stat()-style listing: one selectable row per attribute, tagged with where it is stored. */
export function Diagram({ sample, selected, onSelect, t }: Props) {
  const { withColon } = useI18n();
  const L = useMediaQuery('(max-width: 639px)') ? NARROW : WIDE;
  const W = L.w;
  const values = SAMPLES[sample].values;
  const H = L.top + FIELD_ORDER.length * (L.rowH + GAP) + 6;

  const display = (id: FieldId) =>
    id === 'type' ? `${values.type}  ${t(`type.${sample}`)}` : values[id];

  return (
    <svg
      role="group"
      aria-label={t('diagram.label')}
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full font-sans"
    >
      <rect
        x={4}
        y={4}
        width={W - 8}
        height={H - 8}
        rx={10}
        fill="rgb(var(--surface-2))"
        stroke="rgb(var(--border))"
        strokeWidth={1.5}
      />
      <text x={20} y={30} fontSize={13} fontWeight={600} fill="rgb(var(--text))">
        {t('diagram.title', { name: values.name.split(' ')[0] ?? values.name })}
      </text>
      <text
        x={L.two ? 20 : W - 20}
        y={L.two ? 46 : 30}
        textAnchor={L.two ? 'start' : 'end'}
        fontSize={11}
        fill="rgb(var(--muted))"
      >
        {t('diagram.hint')}
      </text>
      {FIELD_ORDER.map((id, i) => {
        const f = FIELDS[id];
        const y = L.top + i * (L.rowH + GAP);
        const on = selected === id;
        const color =
          f.home === 'inode'
            ? 'rgb(var(--accent))'
            : f.home === 'ref'
              ? 'rgb(var(--muted))'
              : 'rgb(var(--warn))';
        return (
          <Hotspot
            key={id}
            id={id}
            label={`${withColon(t(`field.${id}`))}${display(id)} — ${t(`home.${f.home}`)}`}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={(x) => onSelect(x as FieldId)}
          >
            <rect
              x={16}
              y={y}
              width={W - 32}
              height={L.rowH}
              rx={6}
              fill={color}
              fillOpacity={on ? 0.3 : 0.1}
              stroke={color}
              strokeWidth={on ? 3 : 1.2}
            />
            <text x={30} y={y + 21} fontSize={12.5} fontWeight={600} fill="rgb(var(--text))">
              {t(`field.${id}`)}
            </text>
            <text
              x={L.two ? 30 : 190}
              y={L.two ? y + 38 : y + 21}
              fontSize={12.5}
              fill="rgb(var(--text))"
              className={id === 'type' ? undefined : 'font-mono'}
            >
              {display(id)}
            </text>
            <text x={W - 30} y={y + 21} textAnchor="end" fontSize={11} fill="rgb(var(--muted))">
              {t(`home.${f.home}`)}
            </text>
          </Hotspot>
        );
      })}
    </svg>
  );
}
