import { useId, useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useCompareParam } from '@/components/useCompareParam';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { ARCHS, simulate, totals, type Arch } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const CACHED = ['miss', 'hit'] as const;

export default function KernelArchitecturesLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [arch, setArch] = useLessonParam<Arch>('arch', 'mono', ARCHS);
  const [cache, setCache] = useLessonParam<(typeof CACHED)[number]>('cache', 'miss', CACHED);
  const vsId = useId();
  const [vs, setVs] = useCompareParam<Arch>(ARCHS, arch);
  const cached = cache === 'hit';
  const trace = useMemo(() => simulate(arch, cached), [arch, cached]);
  const vsTrace = useMemo(() => (vs ? simulate(vs, cached) : null), [vs, cached]);
  const player = usePlayer(Math.max(trace.length, vsTrace?.length ?? 0), trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const vsStep = vsTrace ? vsTrace[Math.min(player.index, vsTrace.length - 1)]! : null;
  const rows = useMemo(() => ARCHS.map((a) => ({ a, tot: totals(a, cached) })), [cached]);

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('arch.label')}
            value={arch}
            onChange={(a) => {
              setArch(a as Arch);
              // comparing an architecture with itself closes the side-by-side view for good
            }}
            scenarios={ARCHS.map((a) => ({ id: a, label: t(`arch.${a}` as StringKey) }))}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={cached}
                onChange={(e) => setCache(e.target.checked ? 'hit' : 'miss')}
              />
              {t('in.cached')}
            </label>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor={vsId} className="text-muted">
                {tg('vs.label')}
              </label>
              <select
                id={vsId}
                className="input w-auto py-0.5"
                value={vs}
                onChange={(e) => setVs((e.target.value as Arch) || null)}
              >
                <option value="">{tg('vs.none')}</option>
                {ARCHS.filter((a) => a !== arch).map((a) => (
                  <option key={a} value={a}>
                    {t(`arch.${a}` as StringKey)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {vs && vsStep ? (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-lg border border-border p-2">
                <p className="label m-0 mb-2">
                  {t(`arch.${arch}` as StringKey)} · {step.state.ns} ns
                </p>
                <Stage state={step.state} t={t} />
              </div>
              <section
                aria-label={tg('vs.label')}
                className="rounded-lg border border-dashed border-border p-2"
              >
                <p className="label m-0 mb-2">
                  {t(`arch.${vs}` as StringKey)} · {vsStep.state.ns} ns
                </p>
                <Stage state={vsStep.state} t={t} />
              </section>
            </div>
          ) : (
            <Stage state={step.state} t={t} />
          )}
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="kernels.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-3">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="py-1 pr-2 font-medium">{t('cmp.arch')}</th>
                      <th className="py-1 pr-2 font-medium">{t('stat.mode')}</th>
                      <th className="py-1 pr-2 font-medium">{t('stat.ctx')}</th>
                      <th className="py-1 pr-2 font-medium">{t('stat.msg')}</th>
                      <th className="py-1 font-medium">{t('stat.ns')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ a, tot }) => (
                      <tr
                        key={a}
                        className={`border-t border-border/60 ${a === arch ? 'bg-accent/10' : ''}`}
                      >
                        <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                          {t(`arch.${a}` as StringKey)}
                        </th>
                        <td className="py-1.5 pr-2 font-mono">{tot.mode}</td>
                        <td className="py-1.5 pr-2 font-mono">{tot.ctx}</td>
                        <td className="py-1.5 pr-2 font-mono">{tot.msg + tot.irp}</td>
                        <td className="py-1.5 font-mono">{tot.ns} ns</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="py-1 pr-2 font-medium">{t('cmp.arch')}</th>
                      <th className="py-1 pr-2 font-medium">{t('cmp.strength')}</th>
                      <th className="py-1 pr-2 font-medium">{t('cmp.weakness')}</th>
                      <th className="py-1 font-medium">{t('cmp.example')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ARCHS.map((a) => (
                      <tr key={a} className="border-t border-border/60 align-top">
                        <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                          {t(`arch.${a}` as StringKey)}
                        </th>
                        <td className="py-1.5 pr-2">{t(`cmp.${a}.s` as StringKey)}</td>
                        <td className="py-1.5 pr-2">{t(`cmp.${a}.w` as StringKey)}</td>
                        <td className="py-1.5">{t(`cmp.${a}.e` as StringKey)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="m-0 text-xs text-muted">{t('cmp.note')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
