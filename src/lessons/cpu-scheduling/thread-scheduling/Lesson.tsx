import { useState } from 'react';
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
import { contentionSummary, MODES, REGION_INFO, type RegionId, type ScopeMode } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const COMPARE = ['who', 'where', 'model', 'cost', 'posix'] as const;

// Every region id used by any mode (the selection survives a mode switch in the URL).
const REGION_IDS = [
  ...new Set(Object.values(REGION_INFO).flatMap((m) => Object.keys(m))),
] as RegionId[];

export default function ThreadSchedulingLesson() {
  const { t: tg, tl, locale, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<ScopeMode>('mode', 'pcs', MODES);
  // the LWP count is in the URL, so a question's link opens with its own count (M-U08-01)
  const [lwpRaw, setLwpRaw] = useLessonParam<'1' | '2'>('lwp', '2', ['1', '2']);
  const lwpCount = Number(lwpRaw) as 1 | 2;
  const setLwpCount = (n: 1 | 2) => setLwpRaw(n === 1 ? '1' : '2');
  const [selected, setSelected] = useSelectionParam(REGION_IDS, 'pcs-sched');
  const [extraMark, setExtraMark] = useState<string | null>(null);

  const summary = contentionSummary(mode, 3, lwpCount, 1);
  const info = selected ? REGION_INFO[mode][selected] : null;
  // Nothing selected: no highlighted code, like the detail card's hint.
  const activeMarks = extraMark ? [extraMark] : info ? info.marks : [];

  const pct = (v: number) => Math.round(v * 1000) / 10;

  const stage = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ScenarioTabs
          label={t('mode.label')}
          value={mode}
          onChange={(next) => {
            const m = next as ScopeMode;
            setMode(m);
            setExtraMark(null);
            if (m === 'scs' && selected === 'pcs-sched') setSelected('kernel-sched');
          }}
          scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
        />

        {mode === 'pcs' && (
          <div className="flex items-center gap-1.5" role="group" aria-label={t('lwp.label')}>
            <span className="text-xs text-muted">{withColon(t('lwp.label'))}</span>
            {([1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={lwpCount === n}
                className={`btn py-1 text-xs ${
                  lwpCount === n ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
                onClick={() => {
                  setLwpCount(n);
                  setExtraMark(null);
                }}
              >
                {t(`lwp.${n}` as StringKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      <ScrollArea label={t('diagram.label')} minWidth={minWidthFor(640, 10)}>
        <Diagram
          mode={mode}
          lwpCount={lwpCount}
          selected={selected}
          onSelect={(id) => {
            setExtraMark(null);
            setSelected((s) => (s === id ? null : id));
          }}
          t={t}
        />
      </ScrollArea>

      <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs">
        <p className="m-0 font-semibold">{t('share.title')}</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-muted">
          <span>{t('share.userPeers', { n: summary.t1UserPeers })}</span>
          <span>{t('share.kernelPeers', { n: summary.t1KernelPeers })}</span>
          <span className="font-semibold text-accent">
            {t('share.split', {
              a: pct(summary.procShareA).toLocaleString(locale, { maximumFractionDigits: 1 }),
              b: pct(summary.procShareB).toLocaleString(locale, { maximumFractionDigits: 1 }),
            })}
          </span>
        </div>
        <p className="m-0 mt-1 text-[11px] text-muted">{t('share.assume')}</p>
      </div>

      <div
        className="min-h-[8rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {info ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(info.title)}</strong>
              <span className="rounded-full border border-accent/50 px-2 py-0.5 text-[11px] font-medium text-accent">
                {tl(info.badge)}
              </span>
            </p>
            <p className="m-0 mt-1.5">
              <InlineCode text={tl(info.body)} />
            </p>
            <p className="m-0 mt-1 text-xs text-muted">
              <InlineCode text={tl(info.detail)} />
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
        const active =
          mode === p.mode &&
          selected === p.select &&
          (p.lwpCount === undefined || lwpCount === p.lwpCount) &&
          (p.highlightMark === undefined || extraMark === p.highlightMark);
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
              if (p.lwpCount !== undefined) setLwpCount(p.lwpCount);
              setExtraMark(p.highlightMark ?? null);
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
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.pcs')}</th>
            <th className="py-1 font-medium">{t('cmp.scs')}</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE.map((k) => (
            <tr key={k} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                {t(`cmp.${k}` as StringKey)}
              </th>
              <td className="py-1.5 pr-2">{t(`cmp.${k}.pcs` as StringKey)}</td>
              <td className="py-1.5">{t(`cmp.${k}.scs` as StringKey)}</td>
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
          content: <CodePanel code={code} active={activeMarks} title="scope.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'compare', label: t('panel.compare'), content: compare },
      ]}
    />
  );
}
