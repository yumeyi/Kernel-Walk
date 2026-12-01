import { useI18n } from '@/i18n/I18nProvider';
import { procFill } from '@/components/procColor';
import { FS, visible, type FsId, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const COLOR: Record<FsId, number> = { root: 0, usb: 1, cd: 2 };

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const list = visible(state);
  const hiddenRoot = [...FS.root.dirs, ...FS.root.files].filter((p) =>
    state.mounts.some((m) => p.startsWith(m.at + '/')),
  );
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section aria-label={t('tree.title')} className="rounded-lg bg-surface px-3 py-2">
        <h3 className="label m-0 mb-1">{t('tree.title')}</h3>
        <ul className="m-0 list-none p-0 text-xs leading-6">
          {list.map((e) => (
            <li
              key={e.path}
              className={`flex items-center gap-2 rounded border-l-4 pl-2 ${
                state.last?.path === e.path ? 'bg-accent/15' : ''
              }`}
              style={{ borderLeftColor: procFill(COLOR[e.fs]) }}
            >
              <span aria-hidden="true">{e.dir ? '📁' : '📄'}</span>
              <span className="font-mono">{e.path}</span>
              <span className="text-[10px] text-muted">{t(`fs.${e.fs}` as StringKey)}</span>
            </li>
          ))}
          {hiddenRoot
            .filter((p) => FS.root.files.includes(p))
            .map((p) => (
              <li key={p} className="flex items-center gap-2 pl-3 text-muted line-through">
                <span aria-hidden="true">📄</span>
                <span>{p}</span>
                <span className="text-[10px] no-underline">{t('tree.hidden')}</span>
              </li>
            ))}
        </ul>
      </section>
      <section aria-label={t('tab.table')} className="flex flex-col gap-2">
        <div className="rounded-lg bg-surface-2 px-3 py-2">
          <h3 className="label m-0 mb-1">{t('tab.table')}</h3>
          <ul className="m-0 list-none p-0 text-xs leading-6">
            <li>{t('table.root')}</li>
            {state.mounts.map((m) => (
              <li key={m.dev}>{t('table.row', { dev: m.dev, at: m.at })}</li>
            ))}
          </ul>
          {state.mounts.length === 0 && (
            <p className="m-0 text-xs text-muted">{t('table.empty')}</p>
          )}
        </div>
        <p className="m-0 text-xs">
          {t('tree.cwd', { dir: state.cwd.dir, fs: t(`fs.${state.cwd.fs}` as StringKey) })}
        </p>
        {state.last && (
          <p className="m-0 text-xs">
            <strong>{withColon(t('last.title'))}</strong>
            {state.last.found
              ? t('last.ok', { path: state.last.path, fs: t(`fs.${state.last.fs!}` as StringKey) })
              : t('last.fail', { path: state.last.path })}
          </p>
        )}
      </section>
    </div>
  );
}
