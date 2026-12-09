import { ROOT, linkCount, listing, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const list = listing(state).map((r) => (r.key === '' ? { ...r, name: t('tree.root') } : r));
  // rows, not nodes: a second name of a node lights its own row (Fix16 M-U21-01)
  const hit = new Set(state.walked);
  return (
    <div className="rounded-lg bg-surface px-3 py-3 text-sm">
      <p className="label m-0 mb-1">{t('tree.title')}</p>
      <ul className="m-0 list-none p-0 text-xs leading-6">
        {list.map((r) => (
          <li
            key={r.key || '/'}
            style={{ paddingLeft: `${r.depth * 1.25}rem` }}
            className={`flex flex-wrap items-center gap-x-2 rounded ${
              hit.has(r.key) ? 'bg-accent/15' : ''
            }`}
          >
            <span>{r.isDir ? '📁' : '📄'}</span>
            <span
              className={`${r.isDir ? 'font-semibold' : ''} ${r.id === ROOT ? '' : 'font-mono'}`}
            >
              {r.name}
              {r.isDir && r.id !== ROOT ? '/' : ''}
            </span>
            {r.id === state.cwd && (
              <span className="rounded-full border border-accent/50 px-1.5 text-[10px] text-accent">
                {t('tree.cwd')}
              </span>
            )}
            {r.id !== ROOT && !r.again && (
              <span className="text-[10px] text-muted">
                {t('tree.linkCount', { n: linkCount(state, r.id) })}
              </span>
            )}
            {r.again && <span className="text-[10px] text-warn">↺ {t('tree.again')}</span>}
          </li>
        ))}
      </ul>
      {list.length === 1 && <p className="m-0 mt-1 text-xs text-muted">{t('tree.empty')}</p>}
      {state.unreachable.length > 0 && (
        <div className="mt-3 rounded border border-warn/60 px-2 py-1.5">
          <p className="m-0 text-xs font-semibold text-warn">{t('tree.unreachable')}</p>
          <ul className="m-0 list-none p-0 font-mono text-xs">
            {state.unreachable.map((id) => (
              <li key={id}>
                {state.nodes[id]?.kind === 'dir' ? '📁' : '📄'} #{id} ·{' '}
                {t('tree.linkCount', { n: linkCount(state, id) })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
