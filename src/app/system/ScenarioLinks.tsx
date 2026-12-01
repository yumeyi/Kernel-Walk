import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';

type IndexModule = typeof import('@/system/scenarioIndex');

const INLINE_LIMIT = 2;

// A small precomputed index (no engine or narration), loaded on first use.
let pending: Promise<IndexModule> | null = null;
const loadIndex = () => (pending ??= import('@/system/scenarioIndex'));

/**
 * Links to the System in Motion steps that cite these lessons. `inline` is a one-line list for the
 * lesson header; `list` is a titled section for the course map's detail panel.
 */
export function ScenarioLinks({
  lessonIds,
  layout,
}: {
  lessonIds: readonly string[];
  layout: 'inline' | 'list';
}) {
  const { t, locale } = useI18n();
  const [mod, setMod] = useState<IndexModule | null>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    let live = true;
    loadIndex().then(
      (m) => live && setMod(m),
      () => undefined, // optional links: the page works without them
    );
    return () => {
      live = false;
    };
  }, []);
  if (!mod) return null;
  const links = mod.scenarioLinksFor(lessonIds);
  if (links.length === 0) return null;
  const label = (l: (typeof links)[number]) => {
    const { title, variant } = mod.scenarioLabel(l, locale);
    // the link opens the dual-core view, so say so
    const scenario = l.cores === 2 ? t('lesson.systemDual', { scenario: title }) : title;
    return variant
      ? t('lesson.systemStepVariant', { scenario, variant, n: l.step })
      : t('lesson.systemStep', { scenario, n: l.step });
  };

  if (layout === 'inline') {
    // Keep the lesson header short so the simulator stays above the fold: show a couple of links
    // and fold the rest behind a toggle.
    const shown = expanded ? links : links.slice(0, INLINE_LIMIT);
    const hidden = links.length - INLINE_LIMIT;
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-muted">{`${t('lesson.system')}${t('punct.colon')}`}</span>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {shown.map((l) => (
            <li key={l.scenario}>
              <Link
                className="inline-block rounded-full border border-border px-2.5 py-0.5 text-xs text-accent transition-colors hover:border-accent hover:bg-accent/5"
                to={mod.scenarioHref(locale, l)}
              >
                {label(l)}
              </Link>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <button
            type="button"
            className="rounded-full px-2 py-0.5 text-xs text-muted underline-offset-2 hover:text-text hover:underline"
            aria-expanded={expanded}
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? t('lesson.systemLess') : t('lesson.systemMore', { n: hidden })}
          </button>
        )}
      </div>
    );
  }
  return (
    <section>
      <h3 className="mb-1.5 text-sm font-semibold">{t('map.scenarios', { n: links.length })}</h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {links.map((l) => (
          <li key={l.scenario}>
            <Link
              to={mod.scenarioHref(locale, l)}
              className="block rounded-md px-2 py-1 text-sm transition-colors hover:bg-surface-2"
            >
              {label(l)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
