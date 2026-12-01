/**
 * Where in the system each chapter's mechanisms live, for the "layer" mini-map in the lesson
 * header (the same three layers as System in Motion). Chapter-level on purpose: it orients the
 * learner, it does not classify every lesson.
 */
export type Layer = 'user' | 'kernel' | 'hardware';
export const LAYERS: readonly Layer[] = ['user', 'kernel', 'hardware'];

export const CHAPTER_LAYERS: Readonly<Record<string, readonly Layer[]>> = {
  overview: ['user', 'kernel', 'hardware'],
  hardware: ['hardware'],
  'kernel-interface': ['user', 'kernel', 'hardware'],
  'os-structure': ['kernel'],
  processes: ['user', 'kernel'],
  ipc: ['user', 'kernel'],
  threads: ['user', 'kernel'],
  'cpu-scheduling': ['kernel'],
  synchronization: ['user', 'kernel', 'hardware'],
  'classic-problems': ['user', 'kernel'],
  deadlocks: ['kernel'],
  'memory-basics': ['kernel', 'hardware'],
  paging: ['kernel', 'hardware'],
  'virtual-memory': ['kernel', 'hardware'],
  'mass-storage': ['kernel', 'hardware'],
  'io-systems': ['kernel', 'hardware'],
  'fs-interface': ['user', 'kernel'],
  'fs-implementation': ['kernel'],
  protection: ['kernel', 'hardware'],
  security: ['user', 'kernel'],
  virtualization: ['user', 'kernel', 'hardware'],
  'distributed-systems': ['user', 'kernel'],
};

/** Most closely related System in Motion scenario for each chapter. */
export const CHAPTER_SCENARIO: Readonly<Record<string, string>> = {
  overview: 'key-press',
  hardware: 'boot',
  'kernel-interface': 'run-program',
  'os-structure': 'run-program',
  processes: 'run-program',
  ipc: 'network-packet',
  threads: 'lock-contention',
  'cpu-scheduling': 'timer',
  synchronization: 'lock-contention',
  'classic-problems': 'lock-contention',
  deadlocks: 'lock-contention',
  'memory-basics': 'memory-access',
  paging: 'memory-access',
  'virtual-memory': 'memory-access',
  'mass-storage': 'read-file',
  'io-systems': 'read-file',
  'fs-interface': 'read-file',
  'fs-implementation': 'read-file',
  protection: 'vm-vs-container',
  security: 'vm-vs-container',
  virtualization: 'vm-vs-container',
  'distributed-systems': 'network-packet',
};
