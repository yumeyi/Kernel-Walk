import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import { LIMITS, cdMenu, locate, lookupMenu, simulate, visible, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (a: Action[]) => simulate(a).at(-1)!;
const mountUsb: Action = { kind: 'mount', dev: 'usb', at: '/mnt' };

describe('mounting', () => {
  it('a mount hides what was below the mount point and unmounting brings it back', () => {
    const m = run([mountUsb]);
    expect(m.narration.key).toBe('step.mountHide');
    expect(visible(m.state).map((e) => e.path)).not.toContain('/mnt/old.txt');
    expect(visible(m.state).map((e) => e.path)).toContain('/mnt/photo.jpg');
    const u = run([mountUsb, { kind: 'umount', dev: 'usb' }]);
    expect(u.narration.key).toBe('step.umountShow');
    // the hidden-file count is `n`, so one file reads in the singular (phase 4 plural)
    expect(m.narration.params?.n).toBe(u.narration.params?.n);
    expect(typeof m.narration.params?.n).toBe('number');
    expect(visible(u.state).map((e) => e.path)).toContain('/mnt/old.txt');
  });

  it('lookups cross into the mounted file system; masked names are not found', () => {
    expect(run([mountUsb, { kind: 'lookup', path: '/mnt/docs/a.pdf' }]).narration.key).toBe(
      'step.lookupCross',
    );
    expect(run([mountUsb, { kind: 'lookup', path: '/mnt/old.txt' }]).narration.key).toBe(
      'step.lookupMasked',
    );
    expect(run([{ kind: 'lookup', path: '/mnt/old.txt' }]).narration.key).toBe('step.lookupRoot');
    expect(locate(run([mountUsb]).state, '/mnt/docs/a.pdf')).toMatchObject({
      fs: 'usb',
      rel: '/docs/a.pdf',
    });
  });

  it('umount fails with EBUSY while the current directory is inside the file system', () => {
    const busy = run([mountUsb, { kind: 'cd', path: '/mnt/docs' }, { kind: 'umount', dev: 'usb' }]);
    expect(busy.narration.key).toBe('step.busy');
    expect(busy.state.mounts).toHaveLength(1);
    const ok = run([
      mountUsb,
      { kind: 'cd', path: '/mnt/docs' },
      { kind: 'cd', path: '/' },
      { kind: 'umount', dev: 'usb' },
    ]);
    expect(ok.state.mounts).toHaveLength(0);
  });

  it('rejects double mounts, mount-point reuse, unknown unmounts and bad cd', () => {
    expect(run([mountUsb, mountUsb]).narration.key).toBe('step.alreadyMounted');
    expect(run([mountUsb, { kind: 'mount', dev: 'cd', at: '/mnt' }]).narration.key).toBe(
      'step.pointTaken',
    );
    expect(run([{ kind: 'umount', dev: 'cd' }]).narration.key).toBe('step.notMounted');
    expect(run([{ kind: 'cd', path: '/nope' }]).narration.key).toBe('step.cdFail');
    expect(run([mountUsb, { kind: 'cd', path: '/mnt/photo.jpg' }]).narration.key).toBe(
      'step.cdFail',
    );
  });

  it('respects LIMITS on junk input', () => {
    const junk: Action[] = Array.from({ length: 300 }, (_, i) =>
      i % 2 ? { kind: 'umount', dev: 'usb' } : { kind: 'mount', dev: 'usb', at: '/mnt' },
    );
    expect(simulate(junk)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    expect(
      unusedMarks(
        code,
        PRESETS.map((p) => simulate(p.actions)),
      ),
    ).toEqual([]);
  });
  it('a refused mount, umount or cd clears the previous lookup', () => {
    for (const p of PRESETS) {
      const t = simulate(p.actions);
      t.forEach((st, i) => {
        if (i > 0 && (st.marks ?? []).length === 0)
          expect(st.state.last, `${p.id}#${i}`).toBeNull();
      });
    }
  });
});

describe('Fix4 mounting findings', () => {
  it('cd lights "leave it again" only when it actually leaves a mounted file system (L-fs-interface-32)', () => {
    expect(run([{ kind: 'cd', path: '/mnt' }]).marks).toEqual([]);
    expect(run([{ kind: 'cd', path: '/' }]).marks).toEqual([]);
    expect(run([mountUsb, { kind: 'cd', path: '/mnt' }]).marks).toEqual(['cd-in']);
    expect(run([mountUsb, { kind: 'cd', path: '/mnt' }, { kind: 'cd', path: '/' }]).marks).toEqual([
      'cd-out',
    ]);
  });
});

describe('mounting menus follow the mount layout (S-fs-interface-12)', () => {
  it('the cd menu lists the directories a mount makes visible', () => {
    for (const at of ['/mnt', '/data', '/home'] as const) {
      const s = run([{ kind: 'mount', dev: 'usb', at }]).state;
      expect(cdMenu(s)).toContain(`${at}/docs`);
      // and every listed directory can actually be entered once it is visible
      const res = run([
        { kind: 'mount', dev: 'usb', at },
        { kind: 'cd', path: `${at}/docs` },
      ]);
      expect(res.state.cwd).toEqual({ fs: 'usb', dir: '/docs' });
    }
    expect(cdMenu(run([]).state)).not.toContain('/data/docs');
  });

  it('the stat menu lists the files a mount makes visible', () => {
    const s = run([{ kind: 'mount', dev: 'usb', at: '/home' }]).state;
    expect(lookupMenu(s)).toContain('/home/docs/a.pdf');
    expect(new Set(lookupMenu(s)).size).toBe(lookupMenu(s).length);
  });
});

describe('Fix16 mounting findings', () => {
  const fsOf = (a: Action[], path: string) =>
    visible(simulate(a).at(-1)!.state).find((e) => e.path === path)?.fs;

  it('M-U21-02: a mount point is listed as the root of the mounted device', () => {
    for (const at of ['/mnt', '/data', '/home'] as const) {
      expect(fsOf([{ kind: 'mount', dev: 'usb', at }], at)).toBe('usb');
      expect(fsOf([{ kind: 'mount', dev: 'cd', at }], at)).toBe('cd');
      expect(
        fsOf(
          [
            { kind: 'mount', dev: 'usb', at },
            { kind: 'umount', dev: 'usb' },
          ],
          at,
        ),
      ).toBe('root');
    }
    const two: Action[] = [
      { kind: 'mount', dev: 'usb', at: '/mnt' },
      { kind: 'mount', dev: 'cd', at: '/data' },
    ];
    expect(fsOf(two, '/mnt')).toBe('usb');
    expect(fsOf(two, '/data')).toBe('cd');
    expect(fsOf(two, '/home')).toBe('root');
    // listed once: no second row for the mount point
    const paths = visible(simulate(two).at(-1)!.state).map((e) => e.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('L-U21-03: zh mountHide names the files, not “它們”', () => {
    expect(strings['zh-TW']['step.mountHide']).not.toMatch(/它們|這些/);
  });
});
