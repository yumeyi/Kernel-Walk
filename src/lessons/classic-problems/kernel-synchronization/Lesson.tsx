import { useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { code } from './code';
import { Diagram } from './Diagram';
import { ADVICE, CONTEXTS, MECHS, PARTS, type ContextId, type MechId } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function KernelSynchronizationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mech, setMech] = useLessonParam<MechId>('mech', 'spinlock', MECHS);
  // Only a stage of the mechanism on screen is a selection: a stale or other-mechanism ?sel= selects
  // nothing (no box dimmed) and leaves the URL (L-U11-08).
  const [selected, setSelected] = useSelectionParam((raw) => PARTS[mech].some((p) => p.id === raw));
  const [context, setContext] = useState<ContextId | null>(null);
  const parts = PARTS[mech];
  const part = parts.find((p) => p.id === selected) ?? null;
  const advice = context ? ADVICE[context] : null;

  const changeMech = (m: MechId) => {
    setMech(m);
    setSelected(null);
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mech.label')}
        value={mech}
        onChange={(m) => changeMech(m as MechId)}
        scenarios={MECHS.map((m) => ({ id: m, label: t(`mech.${m}` as StringKey) }))}
      />
      <div>
        <Diagram
          parts={parts}
          mechLabel={t(`mech.${mech}` as StringKey)}
          selected={selected}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          t={t}
        />
      </div>
      <div
        className="min-h-[9rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {part ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(part.name)}</strong>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  part.space === 'user'
                    ? 'border-accent/50 text-accent'
                    : 'border-warn/50 text-warn'
                }`}
              >
                {t(`space.${part.space}` as StringKey)}
              </span>
            </p>
            <dl className="m-0 mt-2 grid gap-1.5">
              <Row label={t('detail.what')} text={tl(part.what)} />
              <Row label={t('detail.pitfall')} text={tl(part.pitfall)} />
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
        const active = mech === p.mech && selected === p.select;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${
              active ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => {
              setMech(p.mech);
              setSelected(p.select);
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  const choose = (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs text-muted">{t('choose.intro')}</p>
      <div role="group" aria-label={t('choose.label')} className="flex flex-col gap-1.5">
        {CONTEXTS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={context === c}
            className={`btn justify-start text-left text-sm font-normal ${
              context === c ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => setContext(c)}
          >
            {t(`ctx.${c}` as StringKey)}
          </button>
        ))}
      </div>
      <div className="rounded-lg bg-surface-2 px-3 py-2.5 text-sm leading-6" aria-live="polite">
        {advice ? (
          <dl className="m-0 grid gap-1.5">
            <Row label={t('choose.tool')} text={tl(advice.tool)} />
            <Row label={t('choose.why')} text={tl(advice.why)} />
            <Row label={t('choose.avoid')} text={tl(advice.avoid)} />
          </dl>
        ) : (
          <p className="m-0 text-muted">{t('choose.hint')}</p>
        )}
        {advice?.mech && (
          <button
            type="button"
            className="btn mt-2 w-fit text-xs"
            onClick={() => changeMech(advice.mech as MechId)}
          >
            {t('choose.see', { mech: t(`mech.${advice.mech}` as StringKey) })}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={part ? [part.id] : []} title="kernel-sync.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'choose', label: t('panel.choose'), content: choose },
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
