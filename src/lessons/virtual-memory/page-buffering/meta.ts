import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'page-buffering',
  chapter: 'virtual-memory',
  order: 60,
  type: 'sim',
  level: 3,
  title: { en: 'Page Buffering and Prepaging', 'zh-TW': 'Page buffering 與 prepaging' },
  summary: {
    en: 'Keep a pool of free frames so a fault never waits for a write-back, rescue recently evicted pages without disk I/O, and prefetch neighboring pages: see when each trick pays off and when it wastes work.',
    'zh-TW':
      '保留一池 free frame，讓 page fault 不必等待寫回，從池中救回剛被置換的 page 而不必磁碟 I/O，並預先載入相鄰 page：看看各種技巧何時划算、何時白費工夫。',
  },
  tags: [
    'page buffering',
    'free-frame pool',
    'prepaging',
    'read-ahead',
    'soft fault',
    '分頁緩衝', // term-ok: zh search alias
    '預先分頁', // term-ok: zh search alias
    '空閒頁框池', // term-ok: zh search alias
  ],
  prerequisites: ['demand-paging', 'page-replacement'],
  references: [
    'Levy, Lipman — Virtual Memory Management in the VAX/VMS Operating System, IEEE Computer 15(3), 1982',
  ],
};

export default meta;
