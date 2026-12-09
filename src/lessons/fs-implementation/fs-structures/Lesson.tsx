import { useEffect } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { RowDiagram } from '@/components/RowDiagram';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { code } from './code';
import { ITEMS, TABS, type Tab } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function FsStructuresLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [tab, setTab] = useLessonParam<Tab>('view', 'layers', TABS);
  const [selected, setSelected] = useSelectionParam();
  const items = ITEMS.filter((i) => i.tab === tab);
  const item = items.find((i) => i.id === selected) ?? null;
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
        label={t('tab.label')}
        value={tab}
        onChange={(v) => {
          setTab(v as Tab);
          setSelected(null);
        }}
        scenarios={TABS.map((x) => ({ id: x, label: t(`tab.${x}` as StringKey) }))}
      />
      <div className="overflow-x-auto">
        <RowDiagram
          label={t('diagram.label')}
          selected={sel}
          onSelect={(id) => setSelected(sel === id ? null : id)}
          items={items.map((i) => ({ id: i.id, label: tl(i.name), sub: tl(i.sub), tone: i.tone }))}
        />
      </div>
      <div
        className="min-h-[8rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {item ? (
          <>
            <p className="m-0 text-base font-semibold">{tl(item.name)}</p>
            <dl className="m-0 mt-2 grid gap-1.5">
              {(['role', 'example', 'note'] as const).map((k) => (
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

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => {
        const active = tab === p.tab && sel === p.select;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${active ? 'border-accent bg-accent/10 text-accent' : ''}`}
            onClick={() => {
              setTab(p.tab);
              setSelected(p.select);
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={sel ? [sel] : []} title="fsstructs.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
      ]}
    />
  );
}
