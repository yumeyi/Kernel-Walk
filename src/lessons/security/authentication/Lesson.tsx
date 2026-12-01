import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { ATTACKS, SCHEMES, simulate, type Attack, type Input, type Scheme } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function AuthenticationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // All three choices are URL parameters once changed by hand, and a preset is active exactly
  // when the choices are its own, so a reload or a shared link shows the same run.
  const [urlScheme, setUrlScheme] = useLessonParam<'' | Scheme>('scheme', '', ['', ...SCHEMES]);
  const [urlAttack, setUrlAttack] = useLessonParam<'' | Attack>('attack', '', ['', ...ATTACKS]);
  const [urlMfa, setUrlMfa] = useLessonParam('mfa', '', ['', 'on', 'off']);
  const [input, setInput] = useState<Input>(() => {
    const base = (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input;
    return {
      scheme: urlScheme || base.scheme,
      attack: urlAttack || base.attack,
      mfa: urlMfa ? urlMfa === 'on' : base.mfa,
    };
  });
  const activePreset =
    PRESETS.find(
      (p) =>
        p.input.scheme === input.scheme &&
        p.input.attack === input.attack &&
        p.input.mfa === input.mfa,
    )?.id ?? '';
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;

  const edit = (patch: Partial<Input>) => {
    const next = { ...input, ...patch };
    setUrlPreset(null);
    setUrlScheme(next.scheme);
    setUrlAttack(next.attack);
    setUrlMfa(next.mfa ? 'on' : 'off');
    setInput(next);
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('scheme.label')}
        value={input.scheme}
        onChange={(s) => edit({ scheme: s as Scheme })}
        scenarios={SCHEMES.map((s) => ({ id: s, label: t(`scheme.${s}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('attack.label')}
        value={input.attack}
        onChange={(a) => edit({ attack: a as Attack })}
        scenarios={ATTACKS.map((a) => ({ id: a, label: t(`attack.${a}` as StringKey) }))}
      />
      {/* with plain-text storage there is nothing to crack: both attacks just read the file */}
      {input.scheme === 'plain' && (
        <p className="m-0 text-xs text-muted">{t('attack.plainNote')}</p>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={input.mfa}
          onChange={(e) => edit({ mfa: e.target.checked })}
        />
        {t('mfa.label')}
      </label>
      <Stage state={step.state} t={t} />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="passwords.txt" lang="plain" />,
        },
        {
          id: 'presets',
          label: t('panel.presets'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => {
                const on = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setUrlPreset(p.id);
                      setUrlScheme(null);
                      setUrlAttack(null);
                      setUrlMfa(null);
                      setInput(p.input);
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
      ]}
    />
  );
}
