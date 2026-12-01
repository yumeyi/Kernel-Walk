import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'boot-process',
  chapter: 'hardware',
  order: 50,
  type: 'step',
  level: 1,
  title: { en: 'The Boot Process', 'zh-TW': '開機流程' },
  summary: {
    en: 'Follow a PC from power-on through firmware (UEFI or legacy BIOS), the bootloader, kernel initialization and init to the login prompt, and see what is loaded where at each step.',
    'zh-TW':
      '跟著一台電腦從開機，經過韌體（UEFI 或傳統 BIOS）、開機載入程式、核心初始化與 init，一路到登入提示，並看每個階段什麼東西被載入到哪裡。',
  },
  tags: ['boot', 'UEFI', 'BIOS', 'bootloader', 'GRUB', 'initramfs', 'systemd', 'MBR', '開機'],
  prerequisites: ['system-organization'],
  references: [
    'UEFI Specification 2.11; Linux kernel documentation — The Linux/x86 Boot Protocol; bootup(7), systemd.special(7)',
  ],
};

export default meta;
