import { useCallback, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  compareMethods,
  LIMITS,
  METHODS,
  metricsOf,
  nextFileName,
  readCost,
  simulate,
  type Action,
  type AllocInput,
  type Method,
} from './engine';
import { PRESETS } from './presets';
import { Directory, DiskGrid } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const PRESET_LOGS = PRESETS.map((p) => ({ id: p.id, actions: p.input.actions }));

type AllocBase = Omit<AllocInput, 'actions'>;
const baseOf = ({ actions: _actions, ...rest }: AllocInput): AllocBase => structuredClone(rest);

export default function AllocationMethodsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMethod, setUrlMethod] = useLessonParam<'' | Method>('method', '', ['', ...METHODS]);
  // Everything but the action log, which `useActionLog` owns.
  const [base, setBase] = useState<AllocBase>(() => {
    const start = baseOf((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return urlMethod ? { ...start, method: urlMethod } : start;
  });
  const [panel, setPanel] = useState('code');
  const [size, setSize] = useState(4);
  const [grow, setGrow] = useState(2);
  const [readK, setReadK] = useState(0);
  const [selected, setSelected] = useState('');
  const sizeId = useId();
  const fileId = useId();
  const growId = useId();
  const readId = useId();

  const sim = useCallback(
    (actions: readonly Action[]) => simulate({ ...base, actions: [...actions] }),
    [base],
  );
  const log = useActionLog(PRESET_LOGS, LIMITS.maxActions, sim);
  const { player, step } = log;
  const input = useMemo<AllocInput>(() => ({ ...base, actions: log.actions }), [base, log.actions]);
  const state = step.state;
  const m = metricsOf(state);
  const full = !log.canDispatch;
  // compare the methods at the current step, not after the whole log
  const comparison = useMemo(
    () =>
      panel === 'compare'
        ? compareMethods({ ...input, actions: input.actions.slice(0, player.index) })
        : [],
    [panel, input, player.index],
  );
  const file = state.files.some((f) => f.name === selected)
    ? selected
    : (state.files[0]?.name ?? '');
  const newName = nextFileName(state);

  const append = (action: Action) => log.dispatch(action);

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('method.label')}
            value={input.method}
            onChange={(mth) => {
              setUrlMethod(mth as Method);
              setBase({ ...base, method: mth as Method });
            }}
            scenarios={METHODS.map((x) => ({ id: x, label: t(`method.${x}` as StringKey) }))}
          />
          <DiskGrid state={state} t={t} />
          <Directory state={state} t={t} />
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor={sizeId} className="text-xs text-muted">
                {t('ctl.size')}
              </label>
              <NumberInput
                id={sizeId}
                className="input w-16 font-mono"
                value={size}
                min={1}
                max={LIMITS.maxFileBlocks}
                onChange={setSize}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={full || newName === null}
              onClick={() => newName !== null && append({ kind: 'create', name: newName, size })}
            >
              {newName === null ? t('ctl.noName') : t('ctl.create', { name: newName })}
            </button>
            <div className="flex flex-col gap-1">
              <label htmlFor={fileId} className="text-xs text-muted">
                {t('ctl.file')}
              </label>
              <select
                id={fileId}
                className="input w-20"
                value={file}
                onChange={(e) => setSelected(e.target.value)}
              >
                {state.files.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn"
              disabled={full || !file}
              onClick={() => append({ kind: 'delete', name: file })}
            >
              {t('ctl.delete')}
            </button>
            <div className="flex flex-col gap-1">
              <label htmlFor={growId} className="text-xs text-muted">
                {t('ctl.extend')}
              </label>
              <NumberInput
                id={growId}
                className="input w-16 font-mono"
                value={grow}
                min={1}
                max={LIMITS.maxFileBlocks}
                onChange={setGrow}
              />
            </div>
            <button
              type="button"
              className="btn"
              disabled={full || !file}
              onClick={() => append({ kind: 'extend', name: file, blocks: grow })}
            >
              {t('ctl.extendBtn')}
            </button>
            <div className="flex flex-col gap-1">
              <label htmlFor={readId} className="text-xs text-muted">
                {t('ctl.read')}
              </label>
              <NumberInput
                id={readId}
                className="input w-16 font-mono"
                value={readK}
                min={0}
                max={LIMITS.maxFileBlocks - 1}
                onChange={setReadK}
              />
            </div>
            <button
              type="button"
              className="btn"
              disabled={full || !file}
              onClick={() => append({ kind: 'read', name: file, block: readK })}
            >
              {t('ctl.readBtn')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={log.player.index === 0}
              onClick={log.undo}
            >
              {t('ctl.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={input.actions.length === 0}
              onClick={log.clear}
            >
              {t('ctl.clear')}
            </button>
          </div>
          <MetricGrid>
            <Metric label={t('m.free')} value={m.free} />
            <Metric label={t('m.largest')} value={m.largestRun} />
            <Metric label={t('m.meta')} value={m.metadata} />
            <Metric label={t('m.frag')} value={m.fragmentedFiles} />
            <Metric label={t('m.access')} value={state.accesses || '—'} />
            <Metric label={t('m.hops')} value={state.accesses ? state.memoryHops : '—'} />
          </MetricGrid>
        </div>
      }
      controls={<Player player={player} />}
      notice={<ActionLogNotice log={log} limit={LIMITS.maxActions} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(input.method)} active={step.marks} title="fs.c" />,
        },
        {
          id: 'presets',
          label: tg('panel.presets'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => {
                const on = log.activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setUrlMethod(null);
                      setBase(baseOf(p.input));
                      log.loadPreset(p.id);
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.method')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.free')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.run')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.meta')}</th>
                    <th className="py-1 text-right font-medium">{t('cmp.files')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((c) => (
                    <tr
                      key={c.method}
                      className={`border-t border-border/60 ${c.method === input.method ? 'bg-accent/10 font-semibold' : ''}`}
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(`method.${c.method}` as StringKey)}
                      </th>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.free}</td>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.largestRun}</td>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.metadata}</td>
                      <td className="py-1 text-right font-mono text-xs">
                        {c.state.files.map((f) => f.name).join(' ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">{t('cmp.note')}</p>
              <table className="mt-2 w-full border-collapse text-sm">
                <caption className="mb-1 text-left text-xs font-semibold text-muted">
                  {t('cost.title')}
                </caption>
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.method')}</th>
                    {[0, 4, 9].map((k) => (
                      <th key={k} className="py-1 pr-2 text-right font-medium">
                        {t('cost.k', { k })}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map((mth) => (
                    <tr key={mth} className="border-t border-border/60">
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(`method.${mth}` as StringKey)}
                      </th>
                      {[0, 4, 9].map((k) => (
                        <td key={k} className="py-1 pr-2 text-right tabular-nums">
                          {readCost(mth, k)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
      ]}
    />
  );
}
