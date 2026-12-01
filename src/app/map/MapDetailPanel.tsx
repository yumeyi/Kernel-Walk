import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import type { ChapterEdge, LessonRelations } from '@/lessons/lessonGraph';
import { chapterById, type ChapterId } from '@/lessons/parts';
import { lessonById, lessonPath, lessonsInChapter } from '@/lessons/registry';
import { LevelBadge, TypeBadge } from '../Badges';
import { ScenarioLinks } from '../system/ScenarioLinks';
import { chapterKey, type MapNode } from './radialLayout';

interface Props {
  selected: MapNode | null;
  relations: ReadonlyMap<string, LessonRelations>;
  chapterPrerequisites: readonly ChapterEdge[];
  chapterRelated: readonly ChapterEdge[];
  expanded: boolean;
  /** "Show all lessons" is on, so expanding one chapter would change nothing. */
  expandDisabled?: boolean;
  visited: ReadonlySet<string>;
  passed: ReadonlySet<string>;
  onSelect: (key: string) => void;
  onToggleExpand: () => void;
  onClear: () => void;
  onBrowseChapter: (id: ChapterId) => void;
}

/** Side panel for the course map: what the selected node connects to, plus the Browse action. */
export function MapDetailPanel(props: Props) {
  const { t } = useI18n();
  const { selected } = props;
  return (
    <aside className="card flex flex-col gap-4 p-4" aria-label={t('map.details')}>
      {!selected || (selected.kind !== 'lesson' && selected.kind !== 'chapter') ? (
        <p className="m-0 text-sm leading-6 text-muted">{t('map.empty')}</p>
      ) : selected.kind === 'lesson' ? (
        <LessonDetails {...props} id={selected.lessonId!} />
      ) : (
        <ChapterDetails {...props} id={selected.chapterId!} />
      )}
    </aside>
  );
}

function LessonDetails({
  id,
  relations,
  visited,
  passed,
  onSelect,
  onClear,
}: Props & { id: string }) {
  const { t, tl, locale } = useI18n();
  const entry = lessonById(id);
  const rel = relations.get(id);
  if (!entry || !rel) return null;
  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <TypeBadge type={entry.meta.type} />
          <LevelBadge level={entry.meta.level} />
          {passed.has(id) ? (
            <span className="text-xs text-ok">{t('progress.completed')}</span>
          ) : visited.has(id) ? (
            <span className="text-xs text-muted">{t('progress.visited')}</span>
          ) : null}
        </div>
        <h2 className="m-0 text-lg font-semibold leading-snug">
          <span className="mr-1.5 font-mono text-base text-muted">{entry.number}</span>
          {tl(entry.meta.title)}
        </h2>
        <p className="m-0 text-xs text-muted">
          {t('map.chapterN', { n: entry.chapter.number })} · {tl(entry.chapter.title)}
        </p>
        <p className="m-0 text-sm leading-6 text-muted">{tl(entry.meta.summary)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to={lessonPath(locale, entry)} className="btn btn-primary">
          {t('map.browse')}
        </Link>
        <Link to={`/${locale}/path?target=${encodeURIComponent(id)}`} className="btn">
          {t('map.learningPath')}
        </Link>
        <button type="button" className="btn text-muted" onClick={onClear}>
          {t('map.clear')}
        </button>
      </div>
      <LessonList
        title="map.prerequisites"
        ids={rel.prerequisites}
        marker="bg-warn"
        onSelect={onSelect}
      />
      <LessonList
        title="map.dependents"
        ids={rel.dependents}
        marker="bg-accent"
        onSelect={onSelect}
      />
      <LessonList
        title="map.relatedList"
        ids={rel.related}
        marker="bg-muted"
        dashed
        onSelect={onSelect}
      />
      <ScenarioLinks lessonIds={[id]} layout="list" />
    </>
  );
}

function ChapterDetails({
  id,
  chapterPrerequisites,
  chapterRelated,
  expanded,
  expandDisabled,
  onSelect,
  onToggleExpand,
  onClear,
  onBrowseChapter,
}: Props & { id: ChapterId }) {
  const { t, tl } = useI18n();
  const chapter = chapterById(id);
  if (!chapter) return null;
  const lessons = lessonsInChapter(id).map((l) => l.meta.id);
  const up = chapterPrerequisites
    .filter((e) => e.to === id)
    .map((e) => ({ id: e.from, n: e.count }));
  const down = chapterPrerequisites
    .filter((e) => e.from === id)
    .map((e) => ({ id: e.to, n: e.count }));
  const related = chapterRelated
    .filter((e) => e.from === id || e.to === id)
    .map((e) => ({ id: e.from === id ? e.to : e.from, n: e.count }));
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-xs text-muted">{tl(chapter.part.title)}</p>
        <h2 className="m-0 text-lg font-semibold leading-snug">
          {t('map.chapterN', { n: chapter.number })} · {tl(chapter.title)}
        </h2>
        <p className="m-0 text-xs text-muted">{t('home.lessons', { n: lessons.length })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => onBrowseChapter(id)}>
          {t('map.browse')}
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={expanded}
          disabled={expandDisabled}
          onClick={onToggleExpand}
        >
          {expanded ? t('map.collapse') : t('map.expand')}
        </button>
        <button type="button" className="btn text-muted" onClick={onClear}>
          {t('map.clear')}
        </button>
      </div>
      <LessonList title="map.chapterLessons" ids={lessons} onSelect={onSelect} />
      <ChapterList title="map.upChapters" items={up} marker="bg-warn" onSelect={onSelect} />
      <ChapterList title="map.downChapters" items={down} marker="bg-accent" onSelect={onSelect} />
      <ChapterList
        title="map.relatedChapters"
        items={related}
        marker="bg-muted"
        dashed
        onSelect={onSelect}
      />
      <ScenarioLinks lessonIds={lessons} layout="list" />
    </>
  );
}

function Section({
  title,
  n,
  marker,
  dashed,
  children,
}: {
  title: MessageKey;
  n: number;
  marker?: string;
  dashed?: boolean;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        {marker && (
          <span
            aria-hidden
            className={`inline-block h-0.5 w-4 ${dashed ? 'border-t-2 border-dashed border-muted bg-transparent' : marker}`}
          />
        )}
        {t(title, { n })}
      </h3>
      {n === 0 ? <p className="m-0 text-xs text-muted">{t('map.none')}</p> : children}
    </section>
  );
}

const itemClass =
  'flex w-full items-baseline gap-1.5 rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-surface-2';

function LessonList({
  title,
  ids,
  marker,
  dashed,
  onSelect,
}: {
  title: MessageKey;
  ids: readonly string[];
  marker?: string;
  dashed?: boolean;
  onSelect: (key: string) => void;
}) {
  const { tl } = useI18n();
  return (
    <Section title={title} n={ids.length} marker={marker} dashed={dashed}>
      <ul className="m-0 flex list-none flex-col p-0">
        {ids.map((id) => {
          const l = lessonById(id);
          if (!l) return null;
          return (
            <li key={id}>
              <button type="button" className={itemClass} onClick={() => onSelect(id)}>
                <span className="shrink-0 font-mono text-xs text-muted">{l.number}</span>
                <span>{tl(l.meta.title)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function ChapterList({
  title,
  items,
  marker,
  dashed,
  onSelect,
}: {
  title: MessageKey;
  items: readonly { id: ChapterId; n: number }[];
  marker?: string;
  dashed?: boolean;
  onSelect: (key: string) => void;
}) {
  const { t, tl } = useI18n();
  return (
    <Section title={title} n={items.length} marker={marker} dashed={dashed}>
      <ul className="m-0 flex list-none flex-col p-0">
        {items.map(({ id, n }) => {
          const c = chapterById(id);
          if (!c) return null;
          return (
            <li key={id}>
              <button type="button" className={itemClass} onClick={() => onSelect(chapterKey(id))}>
                <span className="shrink-0 font-mono text-xs text-muted">{c.number}</span>
                <span className="flex-1">{tl(c.title)}</span>
                <span className="shrink-0 text-xs text-muted">{t('map.links', { n })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
