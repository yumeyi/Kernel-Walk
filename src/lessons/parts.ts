import type { Localized } from '@/i18n/locales';

export interface ChapterDef {
  id: string;
  title: Localized;
}

export interface PartDef {
  id: string;
  title: Localized;
  chapters: readonly ChapterDef[];
}

/**
 * The curriculum outline. Order here defines chapter numbering on the site.
 * To add a chapter or part, add an entry; lessons attach to chapters through `meta.chapter`.
 */
export const PARTS = [
  {
    id: 'foundations',
    title: { en: 'Foundations', 'zh-TW': '基礎' },
    chapters: [
      { id: 'overview', title: { en: 'Operating System Overview', 'zh-TW': '作業系統概觀' } },
      { id: 'hardware', title: { en: 'Hardware Foundations', 'zh-TW': '硬體基礎' } },
      {
        id: 'kernel-interface',
        title: { en: 'Protection & System Calls', 'zh-TW': '保護機制與系統呼叫' },
      },
      { id: 'os-structure', title: { en: 'Kernel Design', 'zh-TW': '核心設計' } },
    ],
  },
  {
    id: 'process-management',
    title: { en: 'Process Management', 'zh-TW': '行程管理' },
    chapters: [
      { id: 'processes', title: { en: 'Processes', 'zh-TW': '行程' } },
      { id: 'ipc', title: { en: 'Interprocess Communication', 'zh-TW': '行程間通訊' } },
      { id: 'threads', title: { en: 'Threads', 'zh-TW': '執行緒' } },
      { id: 'cpu-scheduling', title: { en: 'CPU Scheduling', 'zh-TW': 'CPU 排程' } },
    ],
  },
  {
    id: 'concurrency',
    title: { en: 'Concurrency', 'zh-TW': '並行' },
    chapters: [
      { id: 'synchronization', title: { en: 'Synchronization Fundamentals', 'zh-TW': '同步基礎' } },
      {
        id: 'classic-problems',
        title: { en: 'Classic Synchronization Problems', 'zh-TW': '經典同步問題' },
      },
      { id: 'deadlocks', title: { en: 'Deadlocks', 'zh-TW': '死結' } },
    ],
  },
  {
    id: 'memory',
    title: { en: 'Memory Management', 'zh-TW': '記憶體管理' },
    chapters: [
      { id: 'memory-basics', title: { en: 'Main Memory Basics', 'zh-TW': '主記憶體基礎' } },
      { id: 'paging', title: { en: 'Paging & Segmentation', 'zh-TW': 'Paging 與 segmentation' } },
      { id: 'virtual-memory', title: { en: 'Virtual Memory', 'zh-TW': '虛擬記憶體' } },
    ],
  },
  {
    id: 'storage-io',
    title: { en: 'Storage & I/O', 'zh-TW': '儲存與 I/O' },
    chapters: [
      { id: 'mass-storage', title: { en: 'Storage Devices', 'zh-TW': '儲存裝置' } },
      { id: 'io-systems', title: { en: 'Device I/O', 'zh-TW': '裝置 I/O' } },
    ],
  },
  {
    id: 'file-systems',
    title: { en: 'File Systems', 'zh-TW': '檔案系統' },
    chapters: [
      { id: 'fs-interface', title: { en: 'Files and Directories', 'zh-TW': '檔案與目錄' } },
      {
        id: 'fs-implementation',
        title: { en: 'Inside a File System', 'zh-TW': '檔案系統內部' },
      },
    ],
  },
  {
    id: 'protection-security',
    title: { en: 'Protection & Security', 'zh-TW': '保護與安全' },
    chapters: [
      { id: 'protection', title: { en: 'Protection', 'zh-TW': '保護' } },
      { id: 'security', title: { en: 'Security', 'zh-TW': '安全' } },
    ],
  },
  {
    id: 'virtualization-distributed',
    title: { en: 'Virtualization & Distributed Systems', 'zh-TW': '虛擬化與分散式系統' },
    chapters: [
      { id: 'virtualization', title: { en: 'Virtual Machines', 'zh-TW': '虛擬機器' } },
      { id: 'distributed-systems', title: { en: 'Distributed Systems', 'zh-TW': '分散式系統' } },
    ],
  },
] as const satisfies readonly PartDef[];

export type ChapterId = (typeof PARTS)[number]['chapters'][number]['id'];

export interface ChapterInfo extends ChapterDef {
  id: ChapterId;
  number: number;
  part: PartDef;
  partNumber: number;
}

export const CHAPTERS: readonly ChapterInfo[] = PARTS.flatMap((part, pi) =>
  part.chapters.map((c) => ({ ...c, part, partNumber: pi + 1, number: 0 })),
).map((c, i) => ({ ...c, number: i + 1 }));

export function chapterById(id: string): ChapterInfo | undefined {
  return CHAPTERS.find((c) => c.id === id);
}
