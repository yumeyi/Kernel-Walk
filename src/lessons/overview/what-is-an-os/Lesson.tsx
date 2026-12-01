import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { GroupExplorer } from '@/components/GroupExplorer';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { ITEMS, TABS, type Tab } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function WhatIsAnOsLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [tab, setTab] = useLessonParam<Tab>('view', 'layers', TABS);
  const [selected, setSelected] = useSelectionParam();

  return (
    <Workbench
      stage={
        <GroupExplorer
          groupLabel={t('tab.label')}
          groups={TABS.map((x) => ({ id: x, label: t(`tab.${x}` as StringKey) }))}
          group={tab}
          onGroup={(g) => setTab(g as Tab)}
          selected={selected}
          onSelect={setSelected}
          diagramLabel={t('diagram.label')}
          hint={t('detail.hint')}
          items={ITEMS.map((i) => ({
            id: i.id,
            group: i.tab,
            label: tl(i.name),
            sub: tl(i.sub),
            tone: i.tone,
            details: [
              { label: t('detail.role'), text: tl(i.role) },
              { label: t('detail.example'), text: tl(i.example) },
              { label: t('detail.note'), text: tl(i.note) },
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
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={tab === p.tab && selected === p.select}
                  className={`btn justify-start text-left text-sm font-normal ${tab === p.tab && selected === p.select ? 'border-accent bg-accent/10 text-accent' : ''}`}
                  onClick={() => {
                    setTab(p.tab);
                    setSelected(p.select);
                  }}
                >
                  {tl(p.question)}
                </button>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
