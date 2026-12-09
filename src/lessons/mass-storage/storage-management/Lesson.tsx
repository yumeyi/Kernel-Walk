import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { InlineCode } from '@/components/InlineCode';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { Diagram } from './Diagram';
import { EDGES, MODES, NODES, VIEW, nodeOf, type Mode } from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function StorageManagementLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'layout', MODES);
  // Only a box of the view on screen counts: a stale or other-view id leaves the URL (Fix16 C2).
  const [selected, setSelected] = useSelectionParam((raw) =>
    NODES.some((x) => x.id === raw && x.mode === mode),
  );
  const node = selected ? NODES.find((x) => x.id === selected && x.mode === mode) : null;
  const edges = EDGES.filter((e) => e.mode === mode);
  const touching = node ? edges.filter((e) => e.from === node.id || e.to === node.id) : [];

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => {
          setMode(m as Mode);
          setSelected(null);
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScrollArea label={t(`diagram.${mode}` as StringKey)} minWidth={minWidthFor(VIEW.w, 13)}>
        <Diagram
          mode={mode}
          selected={node?.id ?? null}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          label={t(`diagram.${mode}` as StringKey)}
        />
      </ScrollArea>
      <p className="m-0 text-xs text-muted">{t(`version.${mode}` as StringKey)}</p>
      <div
        className="min-h-[9rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {node ? (
          <>
            <p className="m-0 text-base font-semibold">{tl(node.name)}</p>
            <dl className="m-0 mt-2 grid gap-1.5">
              <Row label={t('detail.what')} text={tl(node.what)} />
              <Row label={t('detail.how')} text={tl(node.how)} />
              <Row label={t('detail.watch')} text={tl(node.watch)} />
              {touching.length > 0 && (
                <div>
                  <dt className="text-xs font-semibold text-muted">{t('detail.flows')}</dt>
                  <dd className="m-0">
                    <ul className="m-0 list-disc pl-5">
                      {touching.map((e) => (
                        <li key={e.id}>{tl(e.label)}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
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
        const active = mode === p.mode && selected === p.select;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${
              active ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => {
              setMode(p.mode);
              setSelected(p.select);
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  const flows = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('flows.intro')}</p>
      <ol className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
        {edges.map((e) => (
          <li key={e.id} className="rounded border border-border px-2 py-1.5">
            <span className="text-xs text-muted">
              {tl(nodeOf(e.from).name)} → {tl(nodeOf(e.to).name)}
            </span>
            <br />
            {tl(e.label)}
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'flows', label: t('panel.flows'), content: flows },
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
