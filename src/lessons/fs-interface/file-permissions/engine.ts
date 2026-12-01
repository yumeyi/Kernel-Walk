/** Pure permission logic for the calculator; the view only renders it. */

export type Want = 'r' | 'w' | 'x';
export const WANTS: Want[] = ['r', 'w', 'x'];
export type FileKind = 'file' | 'dir';
export type PermClass = 'owner' | 'group' | 'other' | 'root';

export interface Actor {
  id: string;
  name: string;
  uid: number;
  groups: number[];
}

/** The people in the demo: alice owns the file, group 100 is “dev”. */
export const ACTORS: Actor[] = [
  { id: 'alice', name: 'alice', uid: 1000, groups: [100] },
  { id: 'bob', name: 'bob', uid: 1001, groups: [100] },
  { id: 'carol', name: 'carol', uid: 1002, groups: [200] },
  { id: 'root', name: 'root', uid: 0, groups: [0] },
];
export const OWNER_UID = 1000;
export const OWNER_GID = 100;

export const LIMITS = { maxMode: 0o7777, maxUmask: 0o777 } as const;

export const BITS = {
  setuid: 0o4000,
  setgid: 0o2000,
  sticky: 0o1000,
} as const;

export function clampMode(n: number): number {
  return Number.isFinite(n) ? Math.min(LIMITS.maxMode, Math.max(0, Math.trunc(n))) : 0;
}

export function toggle(mode: number, bit: number): number {
  return clampMode(mode ^ bit);
}

export function parseOctal(text: string): number | null {
  return /^[0-7]{1,4}$/.test(text.trim()) ? parseInt(text.trim(), 8) : null;
}

export const octal = (mode: number) => (mode & LIMITS.maxMode).toString(8).padStart(4, '0');

/** The ls -l mode string, including s/S and t/T for the special bits. */
export function lsString(mode: number, kind: FileKind): string {
  const triple = (shift: number, special: number, lower: string, upper: string, x: string) => {
    const r = mode & (4 << shift) ? 'r' : '-';
    const w = mode & (2 << shift) ? 'w' : '-';
    const ex = mode & (1 << shift);
    const sp = mode & special;
    const last = sp ? (ex ? lower : upper) : ex ? x : '-';
    return r + w + last;
  };
  return (
    (kind === 'dir' ? 'd' : '-') +
    triple(6, BITS.setuid, 's', 'S', 'x') +
    triple(3, BITS.setgid, 's', 'S', 'x') +
    triple(0, BITS.sticky, 't', 'T', 'x')
  );
}

const bit = (w: Want) => (w === 'r' ? 4 : w === 'w' ? 2 : 1);

/** Which class of permission bits applies: the FIRST match wins, not the most generous one. */
export function classOf(a: Actor, fileUid = OWNER_UID, fileGid = OWNER_GID): PermClass {
  if (a.uid === 0) return 'root';
  if (a.uid === fileUid) return 'owner';
  if (a.groups.includes(fileGid)) return 'group';
  return 'other';
}

export interface Decision {
  cls: PermClass;
  allowed: boolean;
}

/**
 * Linux `generic_permission` with CAP_DAC_OVERRIDE: root bypasses r and w everywhere and x on a
 * directory (search); executing a regular file still needs at least one execute bit.
 */
const rootAllows = (want: Want, kind: FileKind, xBits: number) =>
  want !== 'x' || kind === 'dir' || xBits !== 0;

export function check(
  mode: number,
  a: Actor,
  want: Want,
  kind: FileKind = 'file',
  fileUid = OWNER_UID,
  fileGid = OWNER_GID,
): Decision {
  const cls = classOf(a, fileUid, fileGid);
  if (cls === 'root') return { cls, allowed: rootAllows(want, kind, mode & 0o111) };
  const shift = cls === 'owner' ? 6 : cls === 'group' ? 3 : 0;
  return { cls, allowed: ((mode >> shift) & bit(want)) !== 0 };
}

/** Deleting or renaming an entry in a directory with the sticky bit. */
export function canDelete(
  dirMode: number,
  a: Actor,
  entryUid: number,
  dirUid = OWNER_UID,
): boolean {
  const base =
    check(dirMode, a, 'w', 'dir', dirUid).allowed && check(dirMode, a, 'x', 'dir', dirUid).allowed;
  if (!base) return false;
  if (!(dirMode & BITS.sticky)) return true;
  return a.uid === 0 || a.uid === entryUid || a.uid === dirUid;
}

/**
 * Effective IDs after executing the file: setuid / setgid switch to the file’s owner / group.
 * Linux (`bprm_fill_uid` in fs/exec.c) honours setgid only together with group execute: `S` in
 * `ls -l` (setgid without g+x) does not change the group. setuid applies whatever the owner bits.
 */
export function effectiveIds(mode: number, a: Actor, fileUid = OWNER_UID, fileGid = OWNER_GID) {
  const setgidApplies = (mode & (BITS.setgid | 0o010)) === (BITS.setgid | 0o010);
  return {
    uid: mode & BITS.setuid ? fileUid : a.uid,
    gid: setgidApplies ? fileGid : (a.groups[0] ?? 0),
  };
}

/** New files start from 0666 and directories from 0777, minus the bits set in the umask. */
export function applyUmask(umask: number) {
  const m = umask & LIMITS.maxUmask;
  return { file: 0o666 & ~m, dir: 0o777 & ~m };
}

/** A small POSIX ACL: named user entry plus a mask that caps every non-owner entry. */
export interface Acl {
  ownerPerm: number;
  namedUsers: { uid: number; perm: number }[];
  groupPerm: number;
  mask: number;
  otherPerm: number;
}

export function aclCheck(
  acl: Acl,
  a: Actor,
  want: Want,
  kind: FileKind = 'file',
  fileUid = OWNER_UID,
  fileGid = OWNER_GID,
): Decision {
  const b = bit(want);
  if (a.uid === 0) {
    // With an ACL, the group bits of the file mode hold the mask, so root's execute check sees
    // owner | mask | other — a named user's or the group's x counts only if the mask lets it through.
    return {
      cls: 'root',
      allowed: rootAllows(want, kind, (acl.ownerPerm | acl.mask | acl.otherPerm) & 1),
    };
  }
  if (a.uid === fileUid) return { cls: 'owner', allowed: (acl.ownerPerm & b) !== 0 };
  const named = acl.namedUsers.find((u) => u.uid === a.uid);
  if (named) return { cls: 'group', allowed: (named.perm & acl.mask & b) !== 0 };
  if (a.groups.includes(fileGid))
    return { cls: 'group', allowed: (acl.groupPerm & acl.mask & b) !== 0 };
  return { cls: 'other', allowed: (acl.otherPerm & b) !== 0 };
}

export const rwx = (p: number) => (p & 4 ? 'r' : '-') + (p & 2 ? 'w' : '-') + (p & 1 ? 'x' : '-');
