import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { GLOSSARY, glossaryZhLabel, glossaryZhSortKey } from '@/i18n/glossary';
import { lessonById, lessonPath } from '@/lessons/registry';
import { usePageMeta } from './usePageMeta';
import { useSearchText } from './useSearchText';
import { TERM_INDEX } from '@/lessons/termIndex';

export function GlossaryPage() {
  const { t, tl, locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useSearchText(searchParams.get('q') ?? '', (v) =>
    setSearchParams(v ? { q: v } : {}, { replace: true }),
  );

  usePageMeta(`${t('glossary.title')} · ${t('app.title')}`, t('glossary.intro'));

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (
      Object.entries(GLOSSARY)
        .filter(([id, e]) => {
          if (!q) return true;
          const def = e.definition ? `${e.definition.en} ${e.definition['zh-TW']}` : '';
          return `${id} ${e.en} ${e['zh-TW']} ${e.zhGloss ?? ''} ${def}`.toLowerCase().includes(q);
        })
        // sort by the term as the reader sees it (zh-TW collation orders by strokes); terms kept
        // in English sort by their Chinese gloss so they don't all bunch up before the CJK ones
        .sort((a, b) =>
          locale === 'zh-TW'
            ? glossaryZhSortKey(a[1]).localeCompare(glossaryZhSortKey(b[1]), 'zh-Hant-TW')
            : a[1].en.localeCompare(b[1].en),
        )
    );
  }, [query, locale]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t('glossary.title')}</h1>
      <p className="mt-2 text-muted">{t('glossary.intro')}</p>
      <label className="mt-4 block">
        <span className="sr-only">{t('glossary.search')}</span>
        <input
          type="search"
          className="input w-full"
          value={query}
          placeholder={t('glossary.search')}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p className="mt-3 text-sm text-muted" aria-live="polite">
        {t('glossary.showing', { n: entries.length, total: Object.keys(GLOSSARY).length })}
      </p>
      {entries.length === 0 && <p className="mt-6">{t('glossary.noResults')}</p>}
      <dl className="mt-4 divide-y divide-border">
        {entries.map(([id, e]) => {
          const lessons = (TERM_INDEX.get(id) ?? [])
            .map((lid) => lessonById(lid))
            .filter((l) => l !== undefined);
          return (
            <div key={id} id={`term-${id}`} className="py-3">
              <dt className="font-medium">
                <span lang="en">{e.en}</span>
                <span className="mx-2 text-muted" aria-hidden="true">
                  /
                </span>
                <span lang="zh-TW">{glossaryZhLabel(e)}</span>
              </dt>
              <dd className="mt-1 text-sm">
                {e.definition && <p className="text-muted">{tl(e.definition)}</p>}
                {lessons.length > 0 && (
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-muted">{t('glossary.usedIn')}</span>
                    {lessons.map((l) => (
                      <Link
                        key={l.meta.id}
                        className="text-accent underline-offset-2 hover:underline"
                        to={lessonPath(locale, l)}
                      >
                        {l.number} {tl(l.meta.title)}
                      </Link>
                    ))}
                  </p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
