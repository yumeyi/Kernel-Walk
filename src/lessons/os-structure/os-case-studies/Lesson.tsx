import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { GroupExplorer } from '@/components/GroupExplorer';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { COMPARE, LAYERS, SYSTEMS, type Sys } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function OsCaseStudiesLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [sys, setSys] = useLessonParam<Sys>('os', 'linux', SYSTEMS);
  const [selected, setSelected] = useSelectionParam();

  return (
    <Workbench
      stage={
        <GroupExplorer
          groupLabel={t('sys.label')}
          groups={SYSTEMS.map((s) => ({ id: s, label: t(`sys.${s}` as StringKey) }))}
          group={sys}
          onGroup={(s) => setSys(s as Sys)}
          selected={selected}
          onSelect={setSelected}
          diagramLabel={t('diagram.label')}
          hint={t('detail.hint')}
          items={LAYERS.map((l) => ({
            id: l.id,
            group: l.sys,
            label: tl(l.name),
            sub: `${tl(l.sub)} · ${t(l.kernel ? 'detail.kernel' : 'detail.user')}`,
            tone: l.kernel ? 'warn' : 'accent',
            indent: l.kernel ? 1 : 0,
            details: [
              { label: t('detail.mode'), text: t(l.kernel ? 'detail.kernel' : 'detail.user') },
              { label: t('detail.what'), text: tl(l.what) },
              { label: t('detail.example'), text: tl(l.example) },
              { label: t('detail.note'), text: tl(l.note) },
            ],
          }))}
        />
      }
      panels={[
        {
          id: 'tour',
          label: t('panel.tour'),
          content: (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
              {PRESETS.map((p) => {
                const on = sys === p.sys && selected === p.select;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left text-sm font-normal ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setSys(p.sys);
                      setSelected(p.select);
                    }}
                  >
                    {tl(p.question)}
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
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                    {SYSTEMS.map((s) => (
                      <th key={s} className="py-1 pr-2 font-medium">
                        {t(`sys.${s}` as StringKey)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((r) => (
                    <tr key={r.id} className="border-t border-border/60 align-top">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {tl(r.label)}
                      </th>
                      {SYSTEMS.map((s) => (
                        <td key={s} className="py-1.5 pr-2">
                          {tl(r[s])}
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
