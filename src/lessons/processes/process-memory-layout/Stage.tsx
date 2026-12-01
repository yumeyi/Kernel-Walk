import { ADDR, KERNEL_ADDR, REGIONS, TEXT_ITEMS, type Region, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  // the heap spans from its start to the program break, which moves up once malloc() asks for memory
  const addr = (r: Region) =>
    r === 'heap' && state.heapTop !== ADDR.heap ? `${ADDR.heap} – ${state.heapTop} (brk)` : ADDR[r];
  const body = (r: Region) => {
    if (!state.loaded) return <p className="m-0 text-xs text-muted">{t('region.empty')}</p>;
    if (r === 'text')
      return (
        <ul className="m-0 list-none p-0 font-mono text-xs">
          {TEXT_ITEMS.map((x) => (
            <li key={x.code}>
              {x.code}
              {x.noteKey && <span className="font-sans"> {t(x.noteKey)}</span>}
            </li>
          ))}
        </ul>
      );
    if (r === 'data' || r === 'bss') {
      const list = r === 'data' ? state.data : state.bss;
      return (
        <ul className="m-0 list-none p-0 font-mono text-xs">
          {list.map((g) => (
            <li key={g.name}>
              {g.name} = {g.value}
            </li>
          ))}
        </ul>
      );
    }
    if (r === 'heap') {
      return state.heap.length === 0 ? (
        <p className="m-0 text-xs text-muted">{t('region.empty')}</p>
      ) : (
        <ul className="m-0 list-none p-0 font-mono text-xs">
          {state.heap.map((b) => (
            <li key={b.addr} className={b.live ? '' : 'text-muted line-through'}>
              {b.addr} · <span className="font-sans">{t('heap.size', { n: b.size })}</span> · [
              {b.content}] ·{' '}
              <span className="font-sans">{t(b.live ? 'heap.live' : 'heap.freed')}</span>
            </li>
          ))}
        </ul>
      );
    }
    return state.stack.length === 0 ? (
      <p className="m-0 text-xs text-muted">{t('region.empty')}</p>
    ) : (
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {state.stack.map((f, i) => (
          <li
            key={i}
            className={`rounded border border-border bg-surface-2 px-2 py-1 font-mono text-xs ${i === state.stack.length - 1 ? 'ring-1 ring-accent' : ''}`}
          >
            <span className="font-sans text-[11px] font-semibold">
              {t('frame.title', { fn: f.fn })}
            </span>
            {f.vars.map((v) => (
              <div key={v.name}>
                {v.nameKey ? <span className="font-sans">{t(v.nameKey)}</span> : v.name} ={' '}
                {v.valueKey ? <span className="font-sans">{t(v.valueKey)}</span> : v.value}
              </div>
            ))}
          </li>
        ))}
      </ul>
    );
  };
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <p className="m-0 text-[11px] text-muted">↑ {t('addr.high')}</p>
      {/* the kernel half: mapped into every process but shut off by the user/supervisor bit */}
      <section
        aria-label={t('region.kernel')}
        data-testid="region-kernel"
        className="rounded-lg border-2 border-dashed border-border bg-surface-2 px-3 py-2 text-muted"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="m-0 text-xs font-semibold">{t('region.kernel')}</h3>
          <span className="text-[11px]">{t('region.kernel.note')}</span>
        </div>
        <p className="m-0 mt-1 font-mono text-[10px]">{state.loaded ? `${KERNEL_ADDR} –` : ''}</p>
      </section>
      {REGIONS.map((r) => (
        <section
          key={r}
          aria-label={t(`region.${r}` as StringKey)}
          className={`rounded-lg border-2 px-3 py-2 ${state.active.includes(r) ? 'border-accent bg-accent/10' : 'border-border bg-surface'}`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="m-0 text-xs font-semibold">{t(`region.${r}` as StringKey)}</h3>
            <span className="text-[11px] text-muted">{t(`region.${r}.note` as StringKey)}</span>
          </div>
          <div className="mt-1">{body(r)}</div>
          <p className="m-0 mt-1 font-mono text-[10px] text-muted">{state.loaded ? addr(r) : ''}</p>
        </section>
      ))}
      <p className="m-0 text-[11px] text-muted">↓ {t('addr.low')}</p>
    </div>
  );
}
