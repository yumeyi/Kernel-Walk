import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { code } from './code';
import { Diagram } from './Diagram';
import { REGIONS, type RegionId, type ViewMode } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const MODES: readonly ViewMode[] = ['single', 'multi', 'processes'];
const COMPARE = ['addr', 'res', 'stack', 'switch', 'comm', 'fault'] as const;

export default function ThreadConceptLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<ViewMode>('mode', 'multi', MODES);
  const [selected, setSelected] = useSelectionParam(Object.keys(REGIONS) as RegionId[]);
  const region = selected ? REGIONS[selected] : null;

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => setMode(m as ViewMode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScrollArea label={t('diagram.label')} minWidth={minWidthFor(640, 10.5)}>
        <Diagram
          mode={mode}
          selected={selected}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          t={t}
        />
      </ScrollArea>
      <div
        className="min-h-[9rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {region ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(region.name)}</strong>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  region.scope === 'process'
                    ? 'border-accent/50 text-accent'
                    : 'border-ok/50 text-ok'
                }`}
              >
                {region.scope === 'process' ? t('detail.scopeProcess') : t('detail.scopeThread')}
              </span>
            </p>
            <dl className="m-0 mt-2 grid gap-1.5">
              <Row label={t('detail.contains')} text={tl(region.contains)} />
              {mode === 'processes' && (
                <Row label={t('detail.processes')} text={tl(region.acrossProcesses)} />
              )}
              <Row label={t('detail.pitfall')} text={tl(region.pitfall)} />
            </dl>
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
        const active = mode === p.mode && selected === p.select;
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
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.process')}</th>
            <th className="py-1 font-medium">{t('cmp.thread')}</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE.map((k) => (
            <tr key={k} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left text-xs font-semibold">
                {t(`cmp.${k}` as StringKey)}
              </th>
              <td className="py-1.5 pr-2 text-xs">{t(`cmp.${k}.p` as StringKey)}</td>
              <td className="py-1.5 text-xs">{t(`cmp.${k}.t` as StringKey)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={selected ? [selected] : []} title="threads.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'compare', label: t('panel.compare'), content: compare },
      ]}
    />
  );
}

function Row({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="m-0">
        <InlineCode text={text} />
      </dd>
    </div>
  );
}
