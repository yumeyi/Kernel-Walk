import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Dev = 'usb' | 'cd';
export type FsId = 'root' | Dev;
export const POINTS = ['/mnt', '/data', '/home'] as const;
export const DEVS: Dev[] = ['usb', 'cd'];

/** Entries of each file system, as paths relative to ITS OWN root. */
export const FS: Record<FsId, { dirs: string[]; files: string[] }> = {
  root: {
    dirs: ['/mnt', '/data', '/home'],
    files: ['/mnt/old.txt', '/home/me.txt'],
  },
  usb: { dirs: ['/docs'], files: ['/photo.jpg', '/docs/a.pdf'] },
  cd: { dirs: [], files: ['/readme.txt'] },
};

/** Paths the user can look up or cd into (global names). */
export const LOOKUPS = [
  '/mnt/old.txt',
  '/mnt/photo.jpg',
  '/mnt/docs/a.pdf',
  '/mnt/readme.txt',
  '/home/me.txt',
  '/data/readme.txt',
] as const;
export const CD_TARGETS = ['/', '/mnt', '/mnt/docs', '/data', '/home'] as const;

export type Action =
  | { kind: 'mount'; dev: Dev; at: (typeof POINTS)[number] }
  | { kind: 'umount'; dev: Dev }
  | { kind: 'cd'; path: string }
  | { kind: 'lookup'; path: string };

export interface Mount {
  dev: Dev;
  at: string;
}
export interface State {
  mounts: Mount[];
  /** Current directory, remembered as (file system, path inside it) — not as a global name. */
  cwd: { fs: FsId; dir: string };
  last: { path: string; fs: FsId | null; found: boolean } | null;
}

export const LIMITS = { maxActions: 40 } as const;

export const initialState = (): State => ({
  mounts: [],
  cwd: { fs: 'root', dir: '/' },
  last: null,
});

const under = (path: string, at: string) => path === at || path.startsWith(at + '/');

/** The file system a global path falls into: the mount with the longest matching mount point. */
export function locate(s: State, path: string): { fs: FsId; rel: string; mount: Mount | null } {
  let best: Mount | null = null;
  for (const m of s.mounts)
    if (under(path, m.at) && (!best || m.at.length > best.at.length)) best = m;
  if (!best) return { fs: 'root', rel: path || '/', mount: null };
  return { fs: best.dev, rel: path.slice(best.at.length) || '/', mount: best };
}

const exists = (fs: FsId, rel: string) =>
  rel === '/' || FS[fs].dirs.includes(rel) || FS[fs].files.includes(rel);

/** Root-file-system entries currently hidden below a mount point. */
export function hiddenBy(m: Mount): string[] {
  return [...FS.root.dirs, ...FS.root.files].filter((p) => p.startsWith(m.at + '/'));
}

/** Every visible global path with the file system it comes from. */
export function visible(s: State): { path: string; fs: FsId; dir: boolean }[] {
  const out: { path: string; fs: FsId; dir: boolean }[] = [];
  const masked = (p: string) => s.mounts.some((m) => p.startsWith(m.at + '/'));
  // A mount point itself now names the root of the mounted device (Fix16 M-U21-02), as in locate().
  for (const d of FS.root.dirs)
    if (!masked(d))
      out.push({ path: d, fs: s.mounts.find((m) => m.at === d)?.dev ?? 'root', dir: true });
  for (const f of FS.root.files) if (!masked(f)) out.push({ path: f, fs: 'root', dir: false });
  for (const m of s.mounts) {
    for (const d of FS[m.dev].dirs) out.push({ path: m.at + d, fs: m.dev, dir: true });
    for (const f of FS[m.dev].files) out.push({ path: m.at + f, fs: m.dev, dir: false });
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** The stat menu: the fixed examples plus every file reachable right now. */
export function lookupMenu(s: State): string[] {
  return [
    ...new Set([
      ...LOOKUPS,
      ...visible(s)
        .filter((x) => !x.dir)
        .map((x) => x.path),
    ]),
  ];
}

/** The cd menu: the fixed targets plus every directory reachable right now (e.g. `/data/docs`). */
export function cdMenu(s: State): string[] {
  return [
    ...new Set([
      ...CD_TARGETS,
      ...visible(s)
        .filter((x) => x.dir)
        .map((x) => x.path),
    ]),
  ];
}

type P = Record<string, string | number>;
interface R {
  state: State;
  key: StringKey;
  params?: P;
  marks: string[];
}

function apply(s: State, a: Action): R {
  // refused: nothing changes, and the previous lookup is no longer the one on screen
  const keep = (key: StringKey, params?: P): R => ({
    state: s.last === null ? s : { ...s, last: null },
    key,
    params,
    marks: [],
  });

  if (a.kind === 'mount') {
    const p = { dev: a.dev, at: a.at };
    if (s.mounts.some((m) => m.dev === a.dev)) return keep('step.alreadyMounted', p);
    if (s.mounts.some((m) => m.at === a.at)) return keep('step.pointTaken', p);
    const m: Mount = { dev: a.dev, at: a.at };
    const hidden = hiddenBy(m).filter((x) => FS.root.files.includes(x)).length;
    return {
      state: { ...s, mounts: [...s.mounts, m], last: null },
      key: hidden ? 'step.mountHide' : 'step.mount',
      params: { ...p, n: hidden },
      marks: ['mount'],
    };
  }

  if (a.kind === 'umount') {
    const m = s.mounts.find((x) => x.dev === a.dev);
    if (!m) return keep('step.notMounted', { dev: a.dev });
    if (s.cwd.fs === a.dev)
      return { ...keep('step.busy', { dev: a.dev, at: m.at }), marks: ['umount-busy'] };
    const back = hiddenBy(m).filter((x) => FS.root.files.includes(x)).length;
    return {
      state: { ...s, mounts: s.mounts.filter((x) => x !== m), last: null },
      key: back ? 'step.umountShow' : 'step.umount',
      params: { dev: a.dev, at: m.at, n: back },
      marks: ['umount'],
    };
  }

  const loc = locate(s, a.path);
  const found = exists(loc.fs, loc.rel);
  if (a.kind === 'cd') {
    if (!found || (loc.rel !== '/' && !FS[loc.fs].dirs.includes(loc.rel)))
      return keep('step.cdFail', { path: a.path });
    return {
      state: { ...s, cwd: { fs: loc.fs, dir: loc.rel }, last: null },
      key: loc.fs === 'root' ? 'step.cdRoot' : 'step.cd',
      params: { path: a.path, fs: loc.fs },
      // mountdemo.c only has the cd into a mount and the cd back out of it; a cd that stays on
      // the root file system crosses no mount and has no line of its own
      marks: loc.fs !== 'root' ? ['cd-in'] : s.cwd.fs !== 'root' ? ['cd-out'] : [],
    };
  }

  // lookup
  // A name that exists in the root file system but sits below a mount point is hidden (masked).
  const maskedRoot =
    !found && loc.mount !== null && [...FS.root.dirs, ...FS.root.files].includes(a.path);
  return {
    state: { ...s, last: { path: a.path, fs: found ? loc.fs : null, found } },
    key: found
      ? loc.mount
        ? 'step.lookupCross'
        : 'step.lookupRoot'
      : maskedRoot
        ? 'step.lookupMasked'
        : 'step.lookupMissing',
    params: { path: a.path, fs: loc.fs, rel: loc.rel, at: loc.mount?.at ?? '/' },
    marks: ['lookup'],
  };
}

export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}
