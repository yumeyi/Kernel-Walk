import { useCallback } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetUrlFill } from '@/components/usePresetUrlFill';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  isSketch,
  LIMITS,
  simulate,
  type Action,
  type Addressing,
  type Capacity,
  type Config,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const ADDR: Addressing[] = ['direct', 'indirect'];
const CAPS = ['0', '2', 'unbounded'] as const;
const FLAG = ['yes', 'no'] as const;

export default function MessagePassingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [addressing, setAddressing] = useLessonParam<Addressing>('addr', 'direct', ADDR);
  const [bs, setBs] = useLessonParam<(typeof FLAG)[number]>('bs', 'yes', FLAG);
  const [br, setBr] = useLessonParam<(typeof FLAG)[number]>('br', 'yes', FLAG);
  const [cap, setCap] = useLessonParam<(typeof CAPS)[number]>('cap', '0', CAPS);
  const cfg: Config = {
    addressing,
    blockingSend: bs === 'yes',
    blockingReceive: br === 'yes',
    capacity: (cap === 'unbounded' ? 'unbounded' : Number(cap)) as Capacity,
  };
  const sim = useCallback((a: readonly Action[]) => simulate(a, cfg), [addressing, bs, br, cap]); // eslint-disable-line react-hooks/exhaustive-deps
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) =>
      PRESETS.some(
        (p) =>
          p.id === id &&
          p.cfg.addressing === cfg.addressing &&
          p.cfg.blockingSend === cfg.blockingSend &&
          p.cfg.blockingReceive === cfg.blockingReceive &&
          p.cfg.capacity === cfg.capacity,
      ),
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;

  const setCfg = (c: Config) => {
    setAddressing(c.addressing);
    setBs(c.blockingSend ? 'yes' : 'no');
    setBr(c.blockingReceive ? 'yes' : 'no');
    setCap(String(c.capacity) as (typeof CAPS)[number]);
  };
  usePresetUrlFill((id, has) => {
    const c = PRESETS.find((x) => x.id === id)?.cfg;
    if (!c) return;
    if (!has('addr')) setAddressing(c.addressing);
    if (!has('bs')) setBs(c.blockingSend ? 'yes' : 'no');
    if (!has('br')) setBr(c.blockingReceive ? 'yes' : 'no');
    if (!has('cap')) setCap(String(c.capacity) as (typeof CAPS)[number]);
  });

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          if (p) setCfg(p.cfg);
          log.loadPreset(id);
        }}
      />
      <ScenarioTabs
        label={t('cfg.addressing')}
        value={addressing}
        ignoreActive
        onChange={(a) => {
          // a default picked by hand is written too: ?preset= stays and would fill in its own value
          setAddressing(a as Addressing, { explicit: true });
          log.detach();
        }}
        scenarios={ADDR.map((a) => ({ id: a, label: t(`cfg.${a}` as StringKey) }))}
      />
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={bs === 'yes'}
            onChange={(e) => {
              setBs(e.target.checked ? 'yes' : 'no', { explicit: true });
              log.detach();
            }}
          />
          {t('cfg.send')}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={br === 'yes'}
            onChange={(e) => {
              setBr(e.target.checked ? 'yes' : 'no', { explicit: true });
              log.detach();
            }}
          />
          {t('cfg.recv')}
        </label>
      </div>
      <ScenarioTabs
        label={t('cfg.capacity')}
        value={cap}
        ignoreActive
        onChange={(c) => {
          setCap(c as (typeof CAPS)[number], { explicit: true });
          log.detach();
        }}
        scenarios={CAPS.map((c) => ({ id: c, label: t(`cap.${c}` as StringKey) }))}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'send' })}
        >
          {t('act.send')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'receive', who: 'Q' })}
        >
          {t('act.recvQ')}
        </button>
        {addressing === 'indirect' && (
          <button
            type="button"
            className="btn"
            disabled={full}
            onClick={() => log.dispatch({ kind: 'receive', who: 'R' })}
          >
            {t('act.recvR')}
          </button>
        )}
        <button type="button" className="btn" disabled={log.player.index === 0} onClick={log.undo}>
          {t('act.undo')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={log.actions.length === 0}
          onClick={log.clear}
        >
          {t('act.clear')}
        </button>
      </div>
      {full && <p className="m-0 text-xs text-warn">{t('act.limit', { n: LIMITS.maxActions })}</p>}
      <Stage state={step.state} t={t} />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={log.player} />}
      notice={<ActionLogNotice log={log} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel
              code={code}
              active={step.marks}
              title={isSketch(cfg) ? t('code.sketchTitle') : 'mq.c'}
            />
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <dl className="m-0 flex flex-col gap-2 text-sm">
              {(['addr', 'sync', 'buf', 'vs'] as const).map((k) => (
                <div key={k}>
                  <dt className="font-semibold">{t(`cmp.${k}` as StringKey)}</dt>
                  <dd className="m-0 text-xs">{t(`cmp.${k}.d` as StringKey)}</dd>
                </div>
              ))}
            </dl>
          ),
        },
      ]}
    />
  );
}
