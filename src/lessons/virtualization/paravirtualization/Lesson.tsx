import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { GroupExplorer } from '@/components/GroupExplorer';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { GROUPS, ITEMS, type Group } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const LABELS: Record<Group, [StringKey, StringKey, StringKey]> = {
  approaches: ['detail.how', 'detail.example', 'detail.tradeoff'],
  mechanisms: ['detail.what', 'detail.example', 'detail.why'],
};

export default function ParavirtualizationLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [group, setGroup] = useLessonParam<Group>('view', 'approaches', GROUPS);
  const [selected, setSelected] = useSelectionParam();

  return (
    <Workbench
      stage={
        <GroupExplorer
          groupLabel={t('group.label')}
          groups={GROUPS.map((g) => ({ id: g, label: t(`group.${g}` as StringKey) }))}
          group={group}
          onGroup={(g) => setGroup(g as Group)}
          selected={selected}
          onSelect={setSelected}
          diagramLabel={t('diagram.label')}
          hint={t('detail.hint')}
          items={ITEMS.map((i) => ({
            id: i.id,
            group: i.group,
            label: tl(i.name),
            sub: tl(i.sub),
            tone: i.tone,
            details: [
              { label: t(LABELS[i.group][0]), text: tl(i.a) },
              { label: t(LABELS[i.group][1]), text: tl(i.b) },
              { label: t(LABELS[i.group][2]), text: tl(i.c) },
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
                const on = group === p.group && selected === p.select;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left text-sm font-normal ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setGroup(p.group);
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
      ]}
    />
  );
}
