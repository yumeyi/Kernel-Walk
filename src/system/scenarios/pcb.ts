import { vm } from './memory';

/** Shared, illustrative PCB values for the scenarios (PIDs, page-table roots, open files). */

/** fds 0–2 on a terminal, followed by any extra entries. */
export const fds = (tty: string, ...rest: string[]): string[] => [
  `0 → ${tty}`,
  `1 → ${tty}`,
  `2 → ${tty}`,
  ...rest,
];

/** The editor that keeps another CPU or the ready queue busy in several scenarios. */
export const EDITOR = {
  pid: 2402,
  ppid: 1,
  cr3: '0x0e6b2000',
  fds: fds('/dev/pts/1', '3 → report.md (pos 0)'),
  vm: [
    vm('0x5612a07c0000', '0x5612a0860000', 'r-x', '/usr/bin/editor'),
    vm('0x5612a1d00000', '0x5612a1e00000', 'rw-', '[heap]'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffc13b0f000', '0x7ffc13b30000', 'rw-', '[stack]'),
  ],
};

/** Placeholder PCB data for a process slot that is not used. */
export const NOBODY = { pid: 0, ppid: 0, cr3: '—', fds: [] as string[] };

/** A browser process (used as the faulting process and as CPU 1's load). */
export const BROWSER = {
  pid: 4120,
  ppid: 1,
  cr3: '0x13f55000',
  fds: ['0 → /dev/null', '1 → /dev/null', '2 → /dev/null', '3 → socket:[48211]'],
};
