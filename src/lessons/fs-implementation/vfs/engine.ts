import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['ext4', 'fat', 'nfs'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'syscall' | 'vfs' | 'dispatch' | 'fs' | 'return';
export const PHASES: Phase[] = ['syscall', 'vfs', 'dispatch', 'fs', 'return'];
export type VfsObject = 'superblock' | 'inode' | 'dentry' | 'file';
export const OBJECTS: VfsObject[] = ['superblock', 'inode', 'dentry', 'file'];

const FS_NAME: Record<ScenarioId, string> = { ext4: 'ext4', fat: 'FAT', nfs: 'NFS' };

/** Name of the function the `read` pointer resolves to, per file-system type. */
export const READ_FN: Record<ScenarioId, string> = {
  ext4: 'ext4_file_read_iter',
  fat: 'generic_file_read_iter',
  nfs: 'nfs_file_read',
};

export interface State {
  scenario: ScenarioId;
  phase: Phase;
  /** VFS object being used right now. */
  object: VfsObject | null;
  /** Function the call is currently inside, if any. */
  fn: string | null;
  layer: 'app' | 'vfs' | 'fs' | 'device';
}

const FS_STEP: Record<ScenarioId, StringKey[]> = {
  ext4: ['fs.ext4a', 'fs.ext4b'],
  fat: ['fs.fata', 'fs.fatb'],
  nfs: ['fs.nfsa', 'fs.nfsb'],
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [];
  let s: State = { scenario, phase: 'syscall', object: null, fn: null, layer: 'app' };
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({
      state: s,
      narration: { key, params: { fs: FS_NAME[scenario], fn: READ_FN[scenario], ...params } },
      marks,
    });
  };
  push('step.init', ['init'], {});
  push('step.syscall', ['sysread'], { phase: 'syscall', fn: 'read', layer: 'app' });
  push('step.fdget', ['fdget'], { phase: 'vfs', object: 'file', fn: 'ksys_read', layer: 'vfs' });
  // vfs_read() checks the file object (f_mode, buffer, range); permissions were checked at open()
  push('step.checks', ['vfsread'], { object: 'file', fn: 'vfs_read' });
  // the other VFS objects, introduced in passing: read() itself does not use them
  push('step.inode', [], { object: 'inode', fn: null });
  push('step.dentry', [], { object: 'dentry', fn: null });
  push('step.super', [], { object: 'superblock', fn: null });
  // same name as the listing and the narration (real Linux dispatches through ->read_iter)
  push('step.dispatch', ['dispatch'], { phase: 'dispatch', object: 'file', fn: 'f_op->read' });
  push(FS_STEP[scenario][0]!, [`${scenario}-read`], {
    phase: 'fs',
    fn: READ_FN[scenario],
    layer: 'fs',
    object: null,
  });
  // the file system's read function does not run in the device layer
  push(FS_STEP[scenario][1]!, [`${scenario}-read`], { layer: 'device', fn: null });
  push('step.back', ['sysread'], { phase: 'return', fn: 'read', layer: 'app' });
  return steps;
}
