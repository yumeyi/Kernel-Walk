import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { ScrollArea } from '@/components/ScrollArea';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { Diagram } from './Diagram';
import { BOX_NAMES, FACTS, LOAD_BASES, MODES, TEXT, bind, type BoxId, type Mode } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const BASE_IDS = LOAD_BASES.map(String);
const COMPARE = ['who', 'movable', 'hardware', 'recompile'] as const;

export default function AddressBindingLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'load', MODES);
  const [baseId, setBaseId] = useLessonParam('base', '1000', BASE_IDS);
  const base = Number(baseId);
  const [selected, setSelected] = useSelectionParam(Object.keys(BOX_NAMES) as BoxId[]);
  const b = bind(mode, base);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => setMode(m as Mode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('base.label')}
        value={baseId}
        onChange={(v) => setBaseId(v)}
        scenarios={BASE_IDS.map((v) => ({ id: v, label: v }))}
      />
      <div>
        <Diagram
          mode={mode}
          base={base}
          selected={selected}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          t={t}
        />
      </div>
      <p
        className={`m-0 text-sm font-semibold ${b.ok ? 'text-ok' : 'text-err'}`}
        aria-live="polite"
      >
        {b.ok
          ? t('status.ok', { a: b.physical })
          : t('status.bad', { a: b.physical, actual: b.actual })}
      </p>
      <div
        className="min-h-[7rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {selected ? (
          <>
            <p className="m-0 text-base font-semibold">{tl(BOX_NAMES[selected])}</p>
            <p className="m-0 mt-1 text-xs text-muted">{t('detail.value')}</p>
            <p className="m-0 font-mono">{b.values[selected]}</p>
            <p className="m-0 mt-2">
              <InlineCode text={tl(TEXT[mode][selected])} />
            </p>
          </>
        ) : (
          <p className="m-0 text-muted">{t('detail.hint')}</p>
        )}
      </div>
    </div>
  );

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => {
        const active = mode === p.mode && base === p.base && selected === p.select;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${
              active ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => {
              setMode(p.mode);
              setBaseId(String(p.base));
              setSelected(p.select);
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  const compare = (
    <ScrollArea label={t('panel.compare')}>
      <table className="w-full min-w-[26rem] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
            {MODES.map((m) => (
              <th key={m} className="py-1 pr-2 font-medium">
                {t(`cmp.${m}` as StringKey)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARE.map((k) => (
            <tr key={k} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left text-xs font-semibold">
                {t(`cmp.${k}` as StringKey)}
              </th>
              {MODES.map((m) => (
                <td key={m} className="py-1.5 pr-2 text-xs">
                  {tl(FACTS[m][k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollArea>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'compare', label: t('panel.compare'), content: compare },
      ]}
    />
  );
}
