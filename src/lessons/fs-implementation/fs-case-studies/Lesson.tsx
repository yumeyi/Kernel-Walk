import { useEffect } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { InlineCode } from '@/components/InlineCode';
import { RowDiagram } from '@/components/RowDiagram';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { COMPARE, FSES, REGIONS, type Fs } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function FsCaseStudiesLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [fs, setFs] = useLessonParam<Fs>('fs', 'ext4', FSES);
  const [selected, setSelected] = useSelectionParam();
  const items = REGIONS.filter((r) => r.fs === fs);
  const item = items.find((r) => r.id === selected) ?? null;
  // only a box of the view on screen is selected (Fix16 C2, L-U22-04)
  const sel = item?.id ?? null;
  // An id from a stale link or another view selects nothing: drop it from the URL too. A tour
  // button sets the view and the selection in one navigation, so it is not caught here.
  const stale = selected !== null && item === null;
  useEffect(() => {
    if (stale) setSelected(null);
  }, [stale, setSelected]);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('fs.label')}
        value={fs}
        onChange={(v) => {
          setFs(v as Fs);
          setSelected(null);
        }}
        scenarios={FSES.map((x) => ({ id: x, label: t(`fs.${x}` as StringKey) }))}
      />
      <div className="overflow-x-auto">
        <RowDiagram
          label={t('diagram.label')}
          selected={sel}
          onSelect={(id) => setSelected(sel === id ? null : id)}
          items={items.map((r) => ({ id: r.id, label: tl(r.name), sub: tl(r.sub), tone: r.tone }))}
        />
      </div>
      <div
        className="min-h-[9rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {item ? (
          <>
            <p className="m-0 text-base font-semibold">{tl(item.name)}</p>
            <dl className="m-0 mt-2 grid gap-1.5">
              {(['role', 'detail', 'note'] as const).map((k) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-muted">
                    {t(`detail.${k}` as StringKey)}
                  </dt>
                  <dd className="m-0">
                    <InlineCode text={tl(item[k])} />
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="m-0 text-muted">{t('detail.hint')}</p>
        )}
      </div>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'tour',
          label: t('panel.tour'),
          content: (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
              {PRESETS.map((p) => {
                const active = fs === p.fs && sel === p.select;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    className={`btn justify-start text-left text-sm font-normal ${active ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setFs(p.fs);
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
                    {FSES.map((x) => (
                      <th key={x} className="py-1 pr-2 font-medium">
                        {t(`fs.${x}` as StringKey)}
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
                      {FSES.map((x) => (
                        <td key={x} className="py-1.5 pr-2">
                          {tl(r[x])}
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
