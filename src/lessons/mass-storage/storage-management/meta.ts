import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'storage-management',
  chapter: 'mass-storage',
  order: 40,
  type: 'explorer',
  level: 1,
  title: { en: 'Storage Device Management', 'zh-TW': '儲存裝置管理' },
  summary: {
    en: 'Click through what happens before a disk can hold files: low-level formatting, partitions and volumes, the boot sequence from firmware to kernel, and how bad blocks are hidden from the file system.',
    'zh-TW':
      '點選一顆磁碟在能存放檔案之前發生的事：低階格式化、分割區與磁碟區、從韌體到核心的開機流程，以及如何把壞區塊藏起來不讓檔案系統看到。',
  },
  tags: [
    'partition',
    'MBR',
    'GPT',
    'volume',
    'boot block',
    'boot loader',
    'bad block',
    'sector sparing',
    '分割區',
    '開機',
    '壞區塊',
  ],
  prerequisites: ['hdd', 'nvm-ssd'],
  references: [
    'UEFI Specification — GUID Partition Table (GPT) format',
    'UEFI Specification — Boot Manager',
  ],
};

export default meta;
