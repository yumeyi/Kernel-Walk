import { describe, expect, it } from 'vitest';
import {
  ACTORS,
  BITS,
  WANTS,
  aclCheck,
  applyUmask,
  canDelete,
  check,
  clampMode,
  classOf,
  effectiveIds,
  lsString,
  octal,
  parseOctal,
  toggle,
  type Acl,
} from './engine';
import { PRESETS } from './presets';

const [alice, bob, carol, root] = ACTORS as [
  (typeof ACTORS)[0],
  (typeof ACTORS)[0],
  (typeof ACTORS)[0],
  (typeof ACTORS)[0],
];

describe('file permissions', () => {
  it('converts between octal and ls -l strings, including the special bits', () => {
    expect(lsString(0o644, 'file')).toBe('-rw-r--r--');
    expect(lsString(0o755, 'dir')).toBe('drwxr-xr-x');
    expect(lsString(0o750, 'file')).toBe('-rwxr-x---');
    expect(lsString(0o4755, 'file')).toBe('-rwsr-xr-x');
    expect(lsString(0o4644, 'file')).toBe('-rwSr--r--');
    expect(lsString(0o2755, 'dir')).toBe('drwxr-sr-x');
    expect(lsString(0o1777, 'dir')).toBe('drwxrwxrwt');
    expect(lsString(0o1776, 'dir')).toBe('drwxrwxrwT');
    expect(octal(0o644)).toBe('0644');
    expect(octal(0o4755)).toBe('4755');
  });

  it('parses octal text strictly and clamps modes', () => {
    expect(parseOctal('644')).toBe(0o644);
    expect(parseOctal('1777')).toBe(0o1777);
    for (const bad of ['', '8', '12345', '-1', 'rwx', '6 4']) expect(parseOctal(bad)).toBeNull();
    expect(clampMode(99999)).toBe(0o7777);
    expect(clampMode(-3)).toBe(0);
    expect(clampMode(NaN)).toBe(0);
    expect(toggle(0o644, 0o001)).toBe(0o645);
  });

  it('uses the first matching class: an owner with fewer bits than the group is denied', () => {
    expect(classOf(alice)).toBe('owner');
    expect(classOf(bob)).toBe('group');
    expect(classOf(carol)).toBe('other');
    expect(classOf(root)).toBe('root');
    const m = 0o070;
    expect(check(m, alice, 'r').allowed).toBe(false);
    expect(check(m, bob, 'r').allowed).toBe(true);
    expect(check(m, carol, 'r').allowed).toBe(false);
  });

  it('root bypasses r/w but needs some execute bit to execute', () => {
    expect(check(0o000, root, 'r').allowed).toBe(true);
    expect(check(0o000, root, 'w').allowed).toBe(true);
    expect(check(0o000, root, 'x').allowed).toBe(false);
    expect(check(0o100, root, 'x').allowed).toBe(true);
    // Directories: root may always search (x), even with mode 000.
    expect(check(0o000, root, 'x', 'dir').allowed).toBe(true);
    expect(check(0o000, alice, 'x', 'dir').allowed).toBe(false);
  });

  it('sticky bit restricts deletion to the entry owner, directory owner or root', () => {
    expect(canDelete(0o777, carol, 1001)).toBe(true);
    expect(canDelete(0o1777, carol, 1001)).toBe(false);
    expect(canDelete(0o1777, bob, 1001)).toBe(true);
    expect(canDelete(0o1777, alice, 1001)).toBe(true);
    expect(canDelete(0o1777, root, 1001)).toBe(true);
    expect(canDelete(0o1555, bob, 1001)).toBe(false);
  });

  it('setuid / setgid switch the effective identity', () => {
    expect(effectiveIds(0o4755, bob)).toEqual({ uid: 1000, gid: 100 });
    expect(effectiveIds(0o755, bob)).toEqual({ uid: 1001, gid: 100 });
    expect(effectiveIds(0o2755, carol)).toEqual({ uid: 1002, gid: 100 });
    // setgid without group execute (ls -l shows S) does not switch the group (M-fs-interface-22)
    expect(effectiveIds(0o2705, carol)).toEqual({ uid: 1002, gid: carol.groups[0] ?? 0 });
    expect(effectiveIds(0o2705, carol).gid).not.toBe(100);
  });

  it('umask removes bits from 0666 / 0777', () => {
    expect(applyUmask(0o022)).toEqual({ file: 0o644, dir: 0o755 });
    expect(applyUmask(0o077)).toEqual({ file: 0o600, dir: 0o700 });
    expect(applyUmask(0)).toEqual({ file: 0o666, dir: 0o777 });
    expect(applyUmask(0o7777)).toEqual({ file: 0, dir: 0 });
  });

  it('ACL mask caps named-user and group entries but not the owner', () => {
    const acl: Acl = {
      ownerPerm: 6,
      namedUsers: [{ uid: 1001, perm: 6 }],
      groupPerm: 4,
      mask: 4,
      otherPerm: 0,
    };
    expect(aclCheck(acl, bob, 'r').allowed).toBe(true);
    expect(aclCheck(acl, bob, 'w').allowed).toBe(false);
    expect(aclCheck(acl, alice, 'w').allowed).toBe(true);
    expect(aclCheck(acl, carol, 'r').allowed).toBe(false);
    expect(aclCheck({ ...acl, mask: 6 }, bob, 'w').allowed).toBe(true);
    // root's execute check sees the mask (the mode's group bits), not the raw group entry.
    const xOnlyViaNamed: Acl = {
      ownerPerm: 6,
      namedUsers: [{ uid: 1001, perm: 7 }],
      groupPerm: 4,
      mask: 7,
      otherPerm: 4,
    };
    expect(aclCheck(xOnlyViaNamed, root, 'x').allowed).toBe(true);
    expect(aclCheck({ ...xOnlyViaNamed, mask: 6 }, root, 'x').allowed).toBe(false);
    expect(aclCheck({ ...xOnlyViaNamed, mask: 6, groupPerm: 5 }, root, 'x').allowed).toBe(false);
    expect(aclCheck({ ...xOnlyViaNamed, mask: 6 }, root, 'x', 'dir').allowed).toBe(true);
  });

  it('every mode in range renders and every preset is valid', () => {
    for (let m = 0; m <= 0o7777; m += 7) {
      expect(lsString(m, 'file')).toHaveLength(10);
      for (const a of ACTORS)
        for (const w of WANTS) expect(typeof check(m, a, w).allowed).toBe('boolean');
    }
    expect(BITS.sticky).toBe(0o1000);
    expect(PRESETS.length).toBeGreaterThanOrEqual(2);
    for (const p of PRESETS) expect(p.mode).toBe(clampMode(p.mode));
  });
});
