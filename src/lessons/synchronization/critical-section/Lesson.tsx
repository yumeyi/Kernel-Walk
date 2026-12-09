import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { useSelectionParam } from '@/components/useSelectionParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LoopDiagram } from './Diagram';
import {
  ATTEMPT_IDS,
  ATTEMPTS,
  CASE_IDS,
  CASES,
  REQUIREMENT_IDS,
  REQUIREMENTS,
  SECTION_IDS,
  SECTIONS,
  VIEWS,
  type AttemptId,
  type CaseId,
  type RequirementId,
  type SectionId,
  type View,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function CriticalSectionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [view, setView] = useLessonParam<View>('view', 'structure', VIEWS);
  // Each view keeps its own choice in the URL (L-U09-01): the loop's box is `?sel=`, the
  // requirement or attempt `?req=`, the interrupt case `?case=`. Nothing chosen is an empty value,
  // so a reload does not bring the default back.
  const [section, setSection] = useSelectionParam<SectionId>(SECTION_IDS, 'critical');
  const [reqRaw, setReqRaw] = useLessonParam<RequirementId | AttemptId | ''>('req', 'mutex', [
    ...REQUIREMENT_IDS,
    ...ATTEMPT_IDS,
    '',
  ]);
  const [kaseRaw, setKaseRaw] = useLessonParam<CaseId | ''>('case', 'smp', [...CASE_IDS, '']);
  const req = reqRaw === '' ? null : reqRaw;
  const kase = kaseRaw === '' ? null : kaseRaw;
  const toggleReq = (id: RequirementId | AttemptId) => setReqRaw(req === id ? '' : id);
  const toggleKase = (id: CaseId) => setKaseRaw(kase === id ? '' : id);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('view.label')}
        value={view}
        onChange={(v) => setView(v as View)}
        scenarios={VIEWS.map((v) => ({ id: v, label: t(`view.${v}` as StringKey) }))}
      />

      {view === 'structure' && (
        <>
          <LoopDiagram
            selected={section}
            onSelect={(id) => setSection((s) => (s === id ? null : id))}
            t={t}
            tl={tl}
          />
          <div
            className="min-h-[6rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {section ? (
              <>
                <p className="m-0 font-semibold">{tl(SECTIONS[section].name)}</p>
                <p className="m-0 mt-1">{tl(SECTIONS[section].detail)}</p>
              </>
            ) : (
              <p className="m-0 text-muted">{t('loop.hint')}</p>
            )}
          </div>
        </>
      )}

      {view === 'requirements' && (
        <>
          <div role="group" aria-label={t('req.title')} className="grid gap-2 sm:grid-cols-3">
            {REQUIREMENT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={req === id}
                className={`btn justify-start text-left ${req === id ? 'border-accent bg-accent/10 text-accent' : ''}`}
                onClick={() => toggleReq(id)}
              >
                {tl(REQUIREMENTS[id].name)}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="mb-1 text-left text-xs font-semibold text-muted">
                {t('att.title')}
              </caption>
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-1 pr-2 font-medium">{t('att.name')}</th>
                  <th className="py-1 pr-2 font-medium">{t('att.mutex')}</th>
                  <th className="py-1 font-medium">{t('att.progress')}</th>
                </tr>
              </thead>
              <tbody>
                {ATTEMPT_IDS.map((id) => {
                  const a = ATTEMPTS[id];
                  const on = req === id;
                  return (
                    <tr
                      key={id}
                      className={`border-t border-border/60 ${on ? 'bg-accent/10' : ''}`}
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        <button
                          type="button"
                          aria-pressed={on}
                          className="rounded px-1 text-left underline-offset-2 hover:underline"
                          onClick={() => toggleReq(id)}
                        >
                          {tl(a.name)}
                        </button>
                      </th>
                      <td className={`py-1 pr-2 font-semibold ${a.mutex ? 'text-ok' : 'text-err'}`}>
                        {a.mutex ? `✓ ${t('att.ok')}` : `✗ ${t('att.fail')}`}
                      </td>
                      <td className={`py-1 font-semibold ${a.progress ? 'text-ok' : 'text-err'}`}>
                        {a.progress ? `✓ ${t('att.ok')}` : `✗ ${t('att.fail')}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="m-0 text-xs text-muted">{t('att.note')}</p>
          <div
            className="min-h-[6rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {req === null ? (
              <p className="m-0 text-muted">{t('req.hint')}</p>
            ) : req in REQUIREMENTS ? (
              <dl className="m-0 grid gap-1.5">
                <div>
                  <dt className="text-xs font-semibold text-muted">{t('req.rule')}</dt>
                  <dd className="m-0">{tl(REQUIREMENTS[req as RequirementId].rule)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-muted">{t('req.breaks')}</dt>
                  <dd className="m-0">{tl(REQUIREMENTS[req as RequirementId].breaks)}</dd>
                </div>
              </dl>
            ) : (
              <>
                <p className="m-0 font-semibold">{tl(ATTEMPTS[req as AttemptId].name)}</p>
                <p className="m-0 mt-1">{tl(ATTEMPTS[req as AttemptId].idea)}</p>
                <p className="m-0 mt-1">
                  {t('att.detail', {
                    name: tl(ATTEMPTS[req as AttemptId].name),
                    m: ATTEMPTS[req as AttemptId].mutex ? t('att.ok') : t('att.fail'),
                    p: ATTEMPTS[req as AttemptId].progress ? t('att.ok') : t('att.fail'),
                  })}
                </p>
                <p className="m-0 mt-1 text-muted">{tl(ATTEMPTS[req as AttemptId].why)}</p>
              </>
            )}
          </div>
        </>
      )}

      {view === 'interrupts' && (
        <>
          <div role="group" aria-label={t('int.title')} className="grid gap-2 sm:grid-cols-2">
            {CASE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={kase === id}
                className={`btn justify-between text-left ${kase === id ? 'border-accent bg-accent/10 text-accent' : ''}`}
                onClick={() => toggleKase(id)}
              >
                <span>{tl(CASES[id].title)}</span>
                <span
                  className={`text-xs font-semibold ${CASES[id].works ? 'text-ok' : 'text-err'}`}
                >
                  {CASES[id].works ? `✓ ${t('int.works')}` : `✗ ${t('int.fails')}`}
                </span>
              </button>
            ))}
          </div>
          <div
            className="min-h-[6rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {kase ? (
              <p className="m-0">{tl(CASES[kase].detail)}</p>
            ) : (
              <p className="m-0 text-muted">{t('int.hint')}</p>
            )}
          </div>
        </>
      )}
    </div>
  );

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          className="btn justify-start text-left text-sm font-normal"
          onClick={() => {
            setView(p.view);
            if (p.view === 'structure') setSection(p.select as SectionId);
            if (p.view === 'requirements') setReqRaw(p.select as RequirementId | AttemptId);
            if (p.view === 'interrupts') setKaseRaw(p.select as CaseId);
          }}
        >
          {tl(p.question)}
        </button>
      ))}
    </div>
  );

  const marks: string[] =
    view === 'structure' && section
      ? [SECTIONS[section].mark]
      : view === 'requirements' && req && req in REQUIREMENTS
        ? [REQUIREMENTS[req as RequirementId].mark].filter((m) => m !== 'none')
        : [];

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={marks} title="loop.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
      ]}
    />
  );
}
