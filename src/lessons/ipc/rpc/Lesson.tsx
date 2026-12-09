import { useCallback, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetUrlFill } from '@/components/usePresetUrlFill';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  FAULTS,
  LIMITS,
  SEMANTICS,
  decodeInt,
  encodeInt,
  simulate,
  type Action,
  type Fault,
  type OpKind,
  type Semantics,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function RpcLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [semantics, setSemantics] = useLessonParam<Semantics>('sem', 'atLeastOnce', SEMANTICS);
  const sim = useCallback((a: readonly Action[]) => simulate(a, semantics), [semantics]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.semantics === semantics),
  });
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p && !has('sem')) setSemantics(p.semantics);
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [op, setOp] = useState<OpKind>('increment');
  const [fault, setFault] = useState<Fault>('lostReply');
  const [num, setNum] = useState(258);

  const be = encodeInt(num, 'big');
  const le = encodeInt(num, 'little');

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          if (p) setSemantics(p.semantics);
          log.loadPreset(id);
        }}
      />
      <ScenarioTabs
        label={t('sem.label')}
        value={semantics}
        ignoreActive
        onChange={(s) => {
          // a default picked by hand is written too: ?preset= stays and would fill in its own value
          setSemantics(s as Semantics, { explicit: true });
          log.detach();
        }}
        scenarios={SEMANTICS.map((s) => ({ id: s, label: t(`sem.${s}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('act.label')}
        value={op}
        onChange={(o) => setOp(o as OpKind)}
        scenarios={(['increment', 'getBalance'] as const).map((o) => ({
          id: o,
          label: t(`op.${o}` as StringKey),
        }))}
      />
      <ScenarioTabs
        label={t('fault.label')}
        value={fault}
        onChange={(f) => setFault(f as Fault)}
        scenarios={FAULTS.map((f) => ({ id: f, label: t(`fault.${f}` as StringKey) }))}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ op, fault })}
        >
          {t('act.call')}
        </button>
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
          content: <CodePanel code={code} active={step.marks} title="rpcstub.c" />,
        },
        {
          id: 'stub',
          label: t('panel.stub'),
          content: (
            <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
              {([1, 2, 3, 4] as const).map((i) => (
                <li key={i}>{t(`stub.${i}` as StringKey)}</li>
              ))}
            </ol>
          ),
        },
        {
          id: 'bytes',
          label: t('panel.bytes'),
          content: (
            <div className="flex flex-col gap-3 text-sm">
              <label className="flex flex-col gap-1 text-xs text-muted">
                {t('bytes.in')}
                <NumberInput
                  aria-label={t('bytes.in')}
                  value={num}
                  min={0}
                  max={0xffffffff}
                  onChange={setNum}
                />
              </label>
              <p className="m-0 text-xs">
                {withColon(t('bytes.big'))}
                <strong className="font-mono">{be.join(' ')}</strong>
                <br />
                {withColon(t('bytes.little'))}
                <strong className="font-mono">{le.join(' ')}</strong>
              </p>
              <p className="m-0 text-xs">
                {t('bytes.misread', { v: decodeInt(be, 'little').toLocaleString('en-US') })}
              </p>
              <p className="m-0 text-xs text-muted">{t('bytes.note')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
