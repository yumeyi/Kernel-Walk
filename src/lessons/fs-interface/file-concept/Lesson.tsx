import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { code } from './code';
import { Diagram } from './Diagram';
import { codeMarks, FIELDS, SAMPLES, SAMPLE_ORDER, type FieldId, type SampleId } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const TYPES = [
  { id: 'regular', ls: '-', macro: 'S_ISREG' },
  { id: 'directory', ls: 'd', macro: 'S_ISDIR' },
  { id: 'symlink', ls: 'l', macro: 'S_ISLNK' },
  { id: 'block', ls: 'b', macro: 'S_ISBLK' },
  { id: 'char', ls: 'c', macro: 'S_ISCHR' },
  { id: 'fifo', ls: 'p', macro: 'S_ISFIFO' },
  { id: 'socket', ls: 's', macro: 'S_ISSOCK' },
] as const;

export default function FileConceptLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [sample, setSample] = useLessonParam<SampleId>('file', 'regular', SAMPLE_ORDER);
  const [selected, setSelected] = useSelectionParam(Object.keys(FIELDS) as FieldId[]);
  const field = selected ? FIELDS[selected] : null;
  const info = SAMPLES[sample];

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('sample.label')}
        value={sample}
        onChange={(s) => setSample(s as SampleId)}
        scenarios={SAMPLE_ORDER.map((s) => ({ id: s, label: t(`sample.${s}` as StringKey) }))}
      />
      <div>
        <Diagram
          sample={sample}
          selected={selected}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          t={t}
        />
      </div>
      <div
        className="min-h-[10rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {field ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(field.name)}</strong>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  field.home === 'inode'
                    ? 'border-accent/50 text-accent'
                    : field.home === 'ref'
                      ? 'border-border text-muted'
                      : 'border-warn/60 text-warn'
                }`}
              >
                {t(`home.${field.home}` as StringKey)}
              </span>
            </p>
            <dl className="m-0 mt-2 grid gap-1.5">
              <Row label={t('detail.meaning')} text={tl(field.meaning)} />
              <Row
                label={t('detail.member')}
                text={typeof field.member === 'string' ? `\`${field.member}\`` : tl(field.member)}
              />
              {info.noteFields.includes(field.id) && (
                <Row label={t('detail.thisFile')} text={tl(info.note)} />
              )}
              <Row label={t('detail.pitfall')} text={tl(field.pitfall)} />
            </dl>
          </>
        ) : (
          <>
            <p className="m-0 text-muted">{t('detail.hint')}</p>
            <dl className="m-0 mt-2 grid gap-1.5">
              <Row label={t('detail.structure')} text={tl(info.structure)} />
            </dl>
          </>
        )}
      </div>
    </div>
  );

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => {
        const active = sample === p.sample && selected === p.select;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${
              active ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => {
              setSample(p.sample);
              setSelected(p.select);
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  const types = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-2 font-medium">{t('types.ls')}</th>
            <th className="py-1 pr-2 font-medium">{t('types.macro')}</th>
            <th className="py-1 font-medium">{t('types.holds')}</th>
          </tr>
        </thead>
        <tbody>
          {TYPES.map((r) => (
            <tr key={r.id} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left font-mono text-xs">
                {r.ls}
              </th>
              <td className="py-1.5 pr-2 font-mono text-xs">{r.macro}()</td>
              <td className="py-1.5 text-xs">{t(`types.${r.id}` as StringKey)}</td>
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
          content: (
            <CodePanel code={code} active={codeMarks(selected, sample)} title="filestat.c" />
          ),
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'types', label: t('panel.types'), content: types },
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
