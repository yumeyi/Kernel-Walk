import { ROOT, linkCount, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface Row {
  key: string;
  depth: number;
  label: string;
  id: number;
  again: boolean;
  isDir: boolean;
}

/** Depth-first listing from the root; a node reached twice (a link or a cycle) is shown once, then marked. */
function rows(s: State, t: T): Row[] {
  const out: Row[] = [];
  const seen = new Set<number>();
  const walk = (id: number, name: string, depth: number, path: string) => {
    const node = s.nodes[id];
    if (!node) return;
    const again = seen.has(id);
    out.push({ key: path, depth, label: name, id, again, isDir: node.kind === 'dir' });
    if (again) return;
    seen.add(id);
    for (const e of node.entries) walk(e.id, e.name, depth + 1, `${path}/${e.name}`);
  };
  walk(ROOT, t('tree.root'), 0, '');
  return out;
}

export function Stage({ state, t }: { state: State; t: T }) {
  const list = rows(state, t);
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
              hit.has(r.id) && !r.again ? 'bg-accent/15' : ''
            }`}
          >
            <span>{r.isDir ? '📁' : '📄'}</span>
            <span
              className={`${r.isDir ? 'font-semibold' : ''} ${r.id === ROOT ? '' : 'font-mono'}`}
            >
              {r.label}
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
