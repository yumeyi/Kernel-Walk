import type { Localized } from '@/i18n/locales';

export const CLONE_FLAGS = ['vm', 'fs', 'files', 'sighand', 'thread'] as const;
export type CloneFlagId = (typeof CLONE_FLAGS)[number];
export type CloneFlags = Record<CloneFlagId, boolean>;

export const STRUCT_IDS = ['mm', 'fs', 'files', 'sighand', 'tgid', 'private'] as const;
export type StructId = (typeof STRUCT_IDS)[number];

export type EinvalReason = 'sighand-needs-vm' | 'thread-needs-sighand';
export type TaskKind =
  'process' | 'thread' | 'thread-partial' | 'vfork-like' | 'hybrid' | 'invalid';

export interface CloneEvaluation {
  flags: CloneFlags;
  valid: boolean;
  einvalReasons: EinvalReason[];
  kind: TaskKind;
  structs: {
    mm: 'shared' | 'cow';
    fs: 'shared' | 'copy';
    files: 'shared' | 'copy';
    sighand: 'shared' | 'copy';
    tgid: 'shared' | 'new';
    private: 'private';
  };
  parentIds: { tgid: number; tid: number };
  childIds: { tgid: number; tid: number };
  behaviors: {
    globalVarVisible: boolean;
    chdirAffectsParent: boolean;
    closeFdAffectsParent: boolean;
    sameGetpid: boolean;
    reapedByWait: boolean;
  };
}

export interface FlagMeta {
  id: CloneFlagId;
  cName: string;
  field: string;
  structId: StructId;
  summary: Localized;
}

export const FLAG_META: Record<CloneFlagId, FlagMeta> = {
  vm: {
    id: 'vm',
    cName: 'CLONE_VM',
    field: 'mm_struct',
    structId: 'mm',
    summary: {
      en: 'Share the virtual address space (page tables, globals, heap); otherwise copy-on-write.',
      'zh-TW': '共用虛擬位址空間（page table、全域變數、heap）；未設定則採寫入時複製。',
    },
  },
  fs: {
    id: 'fs',
    cName: 'CLONE_FS',
    field: 'fs_struct',
    structId: 'fs',
    summary: {
      en: 'Share root directory, working directory (cwd), and umask; chdir() affects both tasks.',
      'zh-TW': '共用根目錄、工作目錄（cwd）與 umask；呼叫 chdir() 會同時影響雙方。',
    },
  },
  files: {
    id: 'files',
    cName: 'CLONE_FILES',
    field: 'files_struct',
    structId: 'files',
    summary: {
      en: 'Share the open-file descriptor table; open() or close() is seen immediately by both.',
      'zh-TW': '共用開啟檔案描述子表；open() 或 close() 會立刻對雙方生效。',
    },
  },
  sighand: {
    id: 'sighand',
    cName: 'CLONE_SIGHAND',
    field: 'sighand_struct',
    structId: 'sighand',
    summary: {
      en: 'Share signal handler dispositions (requires CLONE_VM in Linux copy_process).',
      'zh-TW': '共用訊號處理常式設定表（Linux 的 copy_process 要求必須同時設定 CLONE_VM）。',
    },
  },
  thread: {
    id: 'thread',
    cName: 'CLONE_THREAD',
    field: 'tgid / signal_struct',
    structId: 'tgid',
    summary: {
      en: 'Place child in the same thread group so getpid() matches (requires CLONE_SIGHAND).',
      'zh-TW': '將子任務放入同一個執行緒群組，使 getpid() 相同（要求必須設定 CLONE_SIGHAND）。',
    },
  },
};

export interface StructMeta {
  id: StructId;
  kernelName: string;
  title: Localized;
  whenShared: Localized;
  whenPrivate: Localized;
  note: Localized;
}

export const STRUCT_META: Record<StructId, StructMeta> = {
  mm: {
    id: 'mm',
    kernelName: 'task_struct->mm',
    title: { en: 'Memory descriptor (mm_struct)', 'zh-TW': '記憶體描述子（mm_struct）' },
    whenShared: {
      en: 'CLONE_VM is set: parent and child point to the exact same page tables. Writes to globals or heap are immediately visible to both.',
      'zh-TW':
        '已設定 CLONE_VM：父子任務指向同一份 page table，寫入全域變數或 heap 會立刻對彼此可見。',
    },
    whenPrivate: {
      en: 'CLONE_VM is clear: the child receives a new mm_struct with copy-on-write page mappings; writes diverge privately.',
      'zh-TW':
        '未設定 CLONE_VM：子任務獲得新的 mm_struct 並以寫入時複製映射 page，各自寫入互不影響。',
    },
    note: {
      en: 'Even when mm_struct is shared, each thread still gets its own stack region passed to clone().',
      'zh-TW': '即使共用 mm_struct，每個執行緒仍須透過 clone() 傳入各自的 stack 位址。',
    },
  },
  fs: {
    id: 'fs',
    kernelName: 'task_struct->fs',
    title: { en: 'Filesystem info (fs_struct)', 'zh-TW': '檔案系統資訊（fs_struct）' },
    whenShared: {
      en: 'CLONE_FS is set: chdir(), chroot(), or umask() in the child mutates the parent’s working directory and umask too.',
      'zh-TW':
        '已設定 CLONE_FS：子任務呼叫 chdir()、chroot() 或 umask() 時，父任務的工作目錄與 umask 也會跟著改變。',
    },
    whenPrivate: {
      en: 'CLONE_FS is clear: the child gets an independent copy of root, cwd, and umask.',
      'zh-TW': '未設定 CLONE_FS：子任務取得獨立複製的根目錄、目前工作目錄與 umask。',
    },
    note: {
      en: 'This structure holds directory state, not open file descriptors.',
      'zh-TW': '這個結構只記錄目錄與權限遮罩狀態，不存放開啟的檔案描述子。',
    },
  },
  files: {
    id: 'files',
    kernelName: 'task_struct->files',
    title: { en: 'Open files table (files_struct)', 'zh-TW': '開啟檔案表（files_struct）' },
    whenShared: {
      en: 'CLONE_FILES is set: both tasks index the same fd array, so close(fd) or dup2() immediately affects the other.',
      'zh-TW':
        '已設定 CLONE_FILES：雙方索引同一個檔案描述子陣列，因此 close(fd) 或 dup2() 會立刻影響另一方。',
    },
    whenPrivate: {
      en: 'CLONE_FILES is clear: the child gets a snapshot copy of the fd table; closing an fd in the child leaves the parent’s fd open.',
      'zh-TW':
        '未設定 CLONE_FILES：子任務獲得描述子表的獨立副本；子任務關閉 fd 不會關閉父任務的同號 fd。',
    },
    note: {
      en: 'Even when files_struct is copied (like fork), duplicated fds still point to the same underlying open file description and offset.',
      'zh-TW':
        '即使複製了 files_struct（例如 fork），對應的 fd 仍指向同一個系統開啟檔案項目與讀寫位移。',
    },
  },
  sighand: {
    id: 'sighand',
    kernelName: 'task_struct->sighand',
    title: { en: 'Signal handlers (sighand_struct)', 'zh-TW': '訊號處理表（sighand_struct）' },
    whenShared: {
      en: 'CLONE_SIGHAND is set: calling sigaction() changes the handler for both tasks. Linux requires CLONE_VM whenever CLONE_SIGHAND is set.',
      'zh-TW':
        '已設定 CLONE_SIGHAND：呼叫 sigaction() 會同時更改雙方的處理常式。Linux 規定設定 CLONE_SIGHAND 時必須同時設定 CLONE_VM。',
    },
    whenPrivate: {
      en: 'CLONE_SIGHAND is clear: the child copies the disposition table and may install different handlers independently.',
      'zh-TW': '未設定 CLONE_SIGHAND：子任務複製訊號處置表，之後可獨立註冊不同的 handler。',
    },
    note: {
      en: 'Blocked signal masks (task_struct->blocked) always remain private per task so threads can mask signals individually.',
      'zh-TW': '被遮罩的訊號集合（task_struct->blocked）永遠為各任務私有，以便執行緒各自設定遮罩。',
    },
  },
  tgid: {
    id: 'tgid',
    kernelName: 'task_struct->tgid / pid',
    title: { en: 'Thread group identity (TGID & TID)', 'zh-TW': '執行緒群組識別（TGID 與 TID）' },
    whenShared: {
      en: 'CLONE_THREAD is set: the child shares the parent’s TGID (reported by getpid()) while getting its own TID (thread ID, gettid()). The parent cannot reap it with waitpid().',
      'zh-TW':
        '已設定 CLONE_THREAD：子任務共用父任務的 TGID（getpid() 傳回相同值），但擁有獨立的 TID（執行緒編號，gettid()）。父任務無法用 waitpid() 回收它。',
    },
    whenPrivate: {
      en: 'CLONE_THREAD is clear: the child starts a new thread group with its own TGID == TID, so getpid() differs and waitpid() can reap it.',
      'zh-TW':
        '未設定 CLONE_THREAD：子任務開啟新的執行緒群組（TGID == TID），因此 getpid() 不同，且父行程可用 waitpid() 等待並回收。',
    },
    note: {
      en: 'Inside the Linux kernel, task_struct->pid is the per-thread ID (user-space gettid()), whereas user-space getpid() returns tgid.',
      'zh-TW':
        '在 Linux 核心內部，task_struct->pid 其實是個別執行緒的 ID（使用者空間的 gettid()），而 getpid() 傳回的是 tgid。',
    },
  },
  private: {
    id: 'private',
    kernelName: 'thread_info · stack · blocked',
    title: { en: 'Always-private per-task state', 'zh-TW': '永遠私有的任務狀態' },
    whenShared: {
      en: 'Hardware registers, user/kernel stack pointers, TID, TLS pointer, and signal mask are never shared, even when all five flags are set.',
      'zh-TW':
        '硬體暫存器、使用者與 kernel stack 指標、TID、TLS 指標與訊號遮罩永遠不會共用，即使五個旗標全開亦然。',
    },
    whenPrivate: {
      en: 'Hardware registers, user/kernel stack pointers, TID, TLS pointer, and signal mask are always private per task_struct.',
      'zh-TW':
        '硬體暫存器、使用者與 kernel stack 指標、TID、TLS 指標與訊號遮罩在每個 task_struct 中永遠各自獨立。',
    },
    note: {
      en: 'Each copy starts with the parent’s values. That is why clone() requires a separate child stack pointer whenever CLONE_VM is passed, and why threads also pass CLONE_SETTLS: without it the child’s TLS pointer still points at the parent’s TLS area.',
      'zh-TW':
        '每一份一開始都沿用父任務的值。這也是為何傳入 CLONE_VM 時，clone() 必須為子任務另外指定一塊 stack 記憶體，執行緒也要傳 CLONE_SETTLS：沒有它，子任務的 TLS 指標仍指向父任務的 TLS 區域。',
    },
  },
};

/**
 * Evaluate a combination of the 5 core clone() flags using Linux kernel/fork.c
 * copy_process() rules:
 *  - CLONE_SIGHAND requires CLONE_VM
 *  - CLONE_THREAD requires CLONE_SIGHAND (and transitively CLONE_VM)
 */
export function evaluateClone(flags: CloneFlags): CloneEvaluation {
  const einvalReasons: EinvalReason[] = [];
  if (flags.sighand && !flags.vm) einvalReasons.push('sighand-needs-vm');
  if (flags.thread && !flags.sighand) einvalReasons.push('thread-needs-sighand');
  const valid = einvalReasons.length === 0;

  let kind: TaskKind;
  if (!valid) {
    kind = 'invalid';
  } else if (!flags.vm && !flags.fs && !flags.files && !flags.sighand && !flags.thread) {
    kind = 'process';
  } else if (flags.vm && flags.fs && flags.files && flags.sighand && flags.thread) {
    kind = 'thread';
  } else if (flags.vm && !flags.fs && !flags.files && !flags.sighand && !flags.thread) {
    kind = 'vfork-like';
  } else if (flags.thread) {
    // CLONE_THREAD puts it in the caller's thread group: a thread, even if some resources are private
    kind = 'thread-partial';
  } else {
    kind = 'hybrid';
  }

  return {
    flags: { ...flags },
    valid,
    einvalReasons,
    kind,
    structs: {
      mm: flags.vm ? 'shared' : 'cow',
      fs: flags.fs ? 'shared' : 'copy',
      files: flags.files ? 'shared' : 'copy',
      sighand: flags.sighand ? 'shared' : 'copy',
      tgid: flags.thread ? 'shared' : 'new',
      private: 'private',
    },
    parentIds: { tgid: 100, tid: 100 },
    childIds: { tgid: flags.thread ? 100 : 101, tid: 101 },
    behaviors: {
      globalVarVisible: flags.vm,
      chdirAffectsParent: flags.fs,
      closeFdAffectsParent: flags.files,
      sameGetpid: flags.thread,
      reapedByWait: !flags.thread,
    },
  };
}

/** Add minimum kernel-required prerequisite flags without clearing any enabled flag. */
export function fixDependencies(flags: CloneFlags): CloneFlags {
  const sighand = flags.sighand || flags.thread;
  const vm = flags.vm || sighand;
  return { ...flags, vm, sighand };
}

/** CodePanel mark names active for the current flag combination and optional selected box. */
export function activeMarks(flags: CloneFlags, selected: StructId | null): string[] {
  const evalResult = evaluateClone(flags);
  const out: string[] = [];
  if (flags.vm) out.push('flag-vm');
  if (flags.fs) out.push('flag-fs');
  if (flags.files) out.push('flag-files');
  if (flags.sighand) out.push('flag-sighand');
  if (flags.thread) out.push('flag-thread');

  // A selected structure highlights its flag line only through the flag itself (above): lighting
  // `flags |= CLONE_X;` for a flag that is off would read as if it were set.
  if (selected === 'private') out.push('private-stack');

  if (!evalResult.valid) {
    if (evalResult.einvalReasons.includes('sighand-needs-vm')) out.push('einval-sighand');
    if (evalResult.einvalReasons.includes('thread-needs-sighand')) out.push('einval-thread');
  } else {
    out.push('clone-call');
  }

  return [...new Set(out)];
}

/**
 * `?flags=` for a hand-picked combination (S-threads-01): the set flags in CLONE_FLAGS order joined
 * by commas, or `none`. Only this canonical spelling is accepted, so each combination has one URL.
 */
export function encodeFlags(flags: CloneFlags): string {
  const on = CLONE_FLAGS.filter((k) => flags[k]);
  return on.length ? on.join(',') : 'none';
}

export function decodeFlags(raw: string): CloneFlags | null {
  const parts = raw === 'none' ? [] : raw.split(',');
  const flags = Object.fromEntries(CLONE_FLAGS.map((k) => [k, parts.includes(k)])) as CloneFlags;
  return encodeFlags(flags) === raw ? flags : null;
}
