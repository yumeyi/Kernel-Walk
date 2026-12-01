import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'overcommit' },
    prompt: {
      en: 'A host has 8192 MB of RAM and runs four VMs (virtual machines), each configured with 3072 MB. What is the memory overcommit ratio, in percent?',
      'zh-TW':
        '主機（host）有 8192 MB 的 RAM，執行四台 VM（virtual machine，虛擬機器），每台設定為 3072 MB。記憶體超額配置的比率是多少百分比？',
    },
    answer: 150,
    unit: '%',
    explanation: {
      en: '4 × 3072 = 12 288 MB promised; 12 288 / 8192 = 1.5, i.e. 150 %. It works as long as the guests do not all use their memory at the same time.',
      'zh-TW':
        '4 × 3072 = 12 288 MB 被承諾；12 288 / 8192 = 1.5，也就是 150 %。只要客體（guest）沒有同時用掉它們的記憶體，這樣就行得通。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'balloon' },
    prompt: {
      en: 'Why is ballooning usually better than letting the host swap guest memory?',
      'zh-TW': '為什麼 ballooning 通常比讓主機交換客體記憶體好？',
    },
    options: [
      {
        en: 'The guest decides which of its pages to give up (and swap) because it knows which are cold',
        'zh-TW': '由客體決定要放棄（並交換）哪些 page，因為它知道哪些是冷的',
      },
      {
        en: 'Ballooning needs no help from the guest: the host simply takes pages it has not touched',
        'zh-TW': 'ballooning 不需要客體配合：主機直接拿走客體沒碰過的 page',
      },
      { en: 'It makes the host RAM larger', 'zh-TW': '它讓主機 RAM 變大' },
      { en: 'It is never better', 'zh-TW': '它從來沒有比較好' },
    ],
    answer: 0,
    explanation: {
      en: 'The host sees guest memory as anonymous pages and might evict a page the guest is about to use, or swap out a page the guest will swap out too (double paging). The balloon driver moves the memory pressure inside the guest, where it has the information.',
      'zh-TW':
        '主機把客體記憶體看成匿名 page（分頁），可能逐出客體即將用到的 page，或換出客體自己接下來也要換出的 page（雙重 paging）。balloon 驅動程式把記憶體壓力移到客體內部，那裡才有相關的資訊。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'ksm' },
    prompt: {
      en: 'What happens when a VM writes to a page that KSM (kernel samepage merging) has merged with other VMs?',
      'zh-TW':
        '當 VM 寫入一個 KSM（kernel samepage merging，核心相同 page 合併）已與其他 VM 合併的 page 時，會發生什麼事？',
    },
    options: [
      {
        en: 'The page is copied (copy-on-write) so the VM gets a private copy, and the memory saving shrinks',
        'zh-TW': 'page 被複製（寫入時複製），VM 得到私有副本，節省的記憶體減少',
      },
      {
        en: 'All VMs see the change, because KSM pages stay shared until the host reboots',
        'zh-TW': '所有 VM 都看到這個改變，因為 KSM page 會一直共用到主機重開機',
      },
      { en: 'The write is refused', 'zh-TW': '寫入被拒絕' },
      { en: 'The VM crashes', 'zh-TW': 'VM 當機' },
    ],
    answer: 0,
    explanation: {
      en: 'Merged pages are mapped read-only; the write faults and the hypervisor makes the copy, the same idea as copy-on-write in the memory chapter. Page sharing also has a security cost: timing differences on write can leak whether another VM has an identical page, so some clouds turn it off.',
      'zh-TW':
        '合併的 page 以唯讀方式映射；寫入會引發錯誤，由 hypervisor 做出副本，與記憶體那一章的寫入時複製（copy-on-write）是同樣的想法。page sharing 也有安全上的代價：寫入時間的差異可能洩漏另一台 VM 是否有相同的 page，所以有些雲端把它關掉。',
    },
  },
];

export default quiz;
