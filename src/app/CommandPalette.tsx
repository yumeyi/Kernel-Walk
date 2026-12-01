import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/i18n/I18nProvider';
import { GLOSSARY, glossaryZhLabel } from '@/i18n/glossary';
import { LESSONS, lessonPath } from '@/lessons/registry';
import scenarioData from '@/system/scenarioIndex.data.json';

interface JumpItem {
  id: string;
  group: 'page' | 'scenario' | 'lesson' | 'term';
  badge?: string;
  label: string;
  sub?: string;
  to: string;
}

const SCENARIO_LIST = (
  scenarioData as {
    scenarios: { id: string; title: { en: string; 'zh-TW': string } }[];
  }
).scenarios;

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, tl, locale } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(id);
      prevFocusRef.current?.focus?.();
    };
  }, [open]);

  const items = useMemo<JumpItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: JumpItem[] = [];
    // Best matches first: the name itself, then a name that starts with it, then anything else.
    const rank = (names: string[], hay: string) => {
      const ns = names.map((n) => n.toLowerCase());
      if (ns.some((n) => n === q)) return 0;
      if (ns.some((n) => n.startsWith(q))) return 1;
      if (ns.some((n) => n.includes(q))) return 2;
      return hay.includes(q) ? 3 : -1;
    };
    const ranked = <T,>(list: readonly T[], score: (x: T) => number) =>
      list
        .map((x, i) => ({ x, i, r: q ? score(x) : 0 }))
        .filter((e) => e.r >= 0)
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .map((e) => e.x);
    // "8.2" means lesson 8.2 (and "8" chapter 8), not 18.2
    const numberQuery = /^\d+(\.\d+)?$/.test(q);

    if (q) {
      const pages = [
        { id: 'home', label: t('nav.overview'), to: `/${locale}` },
        { id: 'path', label: t('nav.path'), to: `/${locale}/path` },
        { id: 'glossary', label: t('nav.glossary'), to: `/${locale}/glossary` },
        { id: 'system', label: t('nav.system'), to: `/${locale}/system` },
      ];
      for (const pg of ranked(pages, (x) => rank([x.label, x.id], x.label.toLowerCase())))
        out.push({ id: `page:${pg.id}`, group: 'page', label: pg.label, to: pg.to });
    }

    const scenarios = ranked(SCENARIO_LIST, (sc) =>
      rank(
        [sc.title.en, sc.title['zh-TW']],
        `${sc.id} ${sc.title.en} ${sc.title['zh-TW']}`.toLowerCase(),
      ),
    ).slice(0, q ? 4 : 6);
    for (const sc of scenarios) {
      out.push({
        id: `sc:${sc.id}`,
        group: 'scenario',
        label: tl(sc.title),
        sub: t('nav.system'),
        to: `/${locale}/system?scenario=${sc.id}`,
      });
    }

    const LESSON_MAX = q ? 8 : 6;
    const allLessons = ranked(LESSONS, (l) => {
      if (numberQuery) return l.number === q ? 0 : l.number.startsWith(`${q}.`) ? 1 : -1;
      const hay = [
        l.number,
        l.meta.id,
        l.meta.title.en,
        l.meta.title['zh-TW'],
        l.chapter.title.en,
        l.chapter.title['zh-TW'],
        ...l.meta.tags,
      ]
        .join(' ')
        .toLowerCase();
      return rank([l.meta.title.en, l.meta.title['zh-TW'], l.meta.id], hay);
    });
    for (const l of allLessons.slice(0, LESSON_MAX)) {
      out.push({
        id: `les:${l.meta.id}`,
        group: 'lesson',
        badge: l.number,
        label: tl(l.meta.title),
        sub: `${l.chapter.number}. ${tl(l.chapter.title)}`,
        to: lessonPath(locale, l),
      });
    }
    if (q && allLessons.length > LESSON_MAX)
      out.push({
        id: 'les:more',
        group: 'lesson',
        label: t('cmd.more', { n: allLessons.length }),
        to: `/${locale}?q=${encodeURIComponent(query.trim())}`,
      });

    if (q && !numberQuery) {
      const TERM_MAX = 6;
      const terms = ranked(Object.entries(GLOSSARY), ([id, e]) => {
        const def = e.definition ? `${e.definition.en} ${e.definition['zh-TW']}` : '';
        const hay = `${id} ${e.en} ${e['zh-TW']} ${e.zhGloss ?? ''} ${def}`.toLowerCase();
        return rank([e.en, e['zh-TW'], e.zhGloss ?? '', id], hay);
      });
      for (const [id, e] of terms.slice(0, TERM_MAX)) {
        out.push({
          id: `term:${id}`,
          group: 'term',
          label: locale === 'zh-TW' ? glossaryZhLabel(e) : e.en,
          sub: locale === 'zh-TW' ? e.en : glossaryZhLabel(e),
          to: `/${locale}/glossary?q=${encodeURIComponent(e.en)}`,
        });
      }
      if (terms.length > TERM_MAX)
        out.push({
          id: 'term:more',
          group: 'term',
          label: t('cmd.more', { n: terms.length }),
          to: `/${locale}/glossary?q=${encodeURIComponent(query.trim())}`,
        });
    }

    return out;
  }, [query, locale, t, tl]);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : -1;

  const choose = (item: JumpItem) => {
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) setActiveIndex((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) setActiveIndex((i) => (i - 1 + items.length) % items.length);
    } else if (e.key === 'Enter' && safeIndex >= 0 && items[safeIndex]) {
      e.preventDefault();
      choose(items[safeIndex]!);
    }
  };

  if (!open) return null;

  const groupLabel: Record<JumpItem['group'], string> = {
    page: t('cmd.pages'),
    scenario: t('cmd.scenarios'),
    lesson: t('cmd.lessons'),
    term: t('cmd.terms'),
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-bg/70 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('cmd.title')}
        onKeyDown={onKeyDown}
        className="card w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
          <Icon name="search" size={16} className="shrink-0 text-muted" />
          <label className="sr-only" htmlFor={`${listId}-input`}>
            {t('cmd.title')}
          </label>
          <input
            ref={inputRef}
            id={`${listId}-input`}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={safeIndex >= 0 ? `${listId}-opt-${safeIndex}` : undefined}
            className="w-full border-0 bg-transparent text-sm text-text outline-none placeholder:text-muted"
            placeholder={t('cmd.placeholder')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
          />
          <button
            type="button"
            className="btn px-2 py-0.5 text-xs"
            onClick={onClose}
            aria-label={t('cmd.close')}
          >
            Esc
          </button>
        </div>
        <ul
          id={listId}
          role="listbox"
          aria-label={t('cmd.title')}
          className="m-0 max-h-80 list-none overflow-y-auto p-1.5"
        >
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">{t('cmd.empty')}</li>
          ) : (
            items.map((item, i) => {
              const active = i === safeIndex;
              return (
                <li key={item.id} id={`${listId}-opt-${i}`} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => choose(item)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      active ? 'bg-accent/15 text-text' : 'text-text hover:bg-surface-2'
                    }`}
                  >
                    <span className="shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                      {groupLabel[item.group]}
                    </span>
                    {item.badge && (
                      <span className="shrink-0 font-mono text-xs text-muted">{item.badge}</span>
                    )}
                    <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                    {item.sub && (
                      <span className="hidden shrink-0 truncate text-xs text-muted sm:inline sm:max-w-[12rem]">
                        {item.sub}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
        <div className="border-t border-border bg-surface-2/60 px-3 py-1.5 text-[11px] text-muted">
          {t('cmd.hint')}
        </div>
      </div>
    </div>
  );
}
export default CommandPalette;
