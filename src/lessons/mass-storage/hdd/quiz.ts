import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A disk spins at 7,200 RPM (revolutions per minute). What is the average rotational latency in milliseconds? (two decimals)',
      'zh-TW':
        '某硬碟轉速為 7,200 RPM（revolutions per minute，每分鐘轉數）。平均旋轉延遲（rotational latency）是多少毫秒？（取兩位小數）',
    },
    answer: 4.17,
    tolerance: 0.01,
    unit: 'ms',
    explanation: {
      en: 'One revolution takes 60,000 / 7,200 = 8.33 ms. On average the wanted sector is half a turn away: 4.17 ms.',
      'zh-TW':
        '轉一圈要 60,000 / 7,200 = 8.33 ms。平均來說，要讀的磁區（sector）在半圈之外：4.17 ms。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A disk has a 9 ms average seek, 7,200 RPM and a 150 MB/s media rate. Roughly how many random 4 KB reads per second can it do?',
      'zh-TW':
        '某硬碟平均 seek time（尋軌時間）9 ms、7,200 RPM、媒體傳輸率 150 MB/s。它每秒大約能做幾次隨機 4 KB 讀取？',
    },
    options: [
      { en: 'About 75', 'zh-TW': '約 75 次' },
      { en: 'About 750', 'zh-TW': '約 750 次' },
      { en: 'About 37,500 (150 MB/s ÷ 4 KB)', 'zh-TW': '約 37,500 次（150 MB/s ÷ 4 KB）' },
      { en: 'About 7,500', 'zh-TW': '約 7,500 次' },
    ],
    answer: 0,
    explanation: {
      en: 'Each read costs about 9 + 4.17 + 0.03 ≈ 13.2 ms, so 1000 / 13.2 ≈ 76 requests per second, around 0.3 MB/s. The media rate is irrelevant when positioning dominates.',
      'zh-TW':
        '每次讀取約花 9 + 4.17 + 0.03 ≈ 13.2 ms，所以 1000 / 13.2 ≈ 76 次／秒，約 0.3 MB/s。定位時間占主導時，媒體傳輸率根本派不上用場。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which change raises the throughput of random 4 KB reads the most?',
      'zh-TW': '哪一項改變最能提高隨機 4 KB 讀取的吞吐量（throughput）？',
    },
    options: [
      { en: 'Doubling the media transfer rate', 'zh-TW': '把媒體傳輸率加倍' },
      {
        en: 'Halving the seek time and rotational latency',
        'zh-TW': '把 seek 與旋轉延遲減半',
      },
      {
        en: 'Using bigger platters with more sectors per track',
        'zh-TW': '用更大、每磁軌磁區更多的碟片',
      },
      { en: 'Increasing the cache of the host', 'zh-TW': '加大主機端的快取' },
    ],
    answer: 1,
    explanation: {
      en: 'For small random requests the transfer time is tiny compared with the ~13 ms of positioning, so only seek and rotation matter. (A host cache helps by avoiding disk requests, but it does not make the disk faster.)',
      'zh-TW':
        '對小型隨機請求，傳輸時間相對於約 13 ms 的定位時間微不足道，所以只有 seek 與旋轉才重要。（主機快取是靠避免送出磁碟請求來幫忙，並沒有讓磁碟變快。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is sequential access so much faster than random access on a hard disk?',
      'zh-TW': '為什麼硬碟上循序存取（sequential access）比隨機存取快這麼多？',
    },
    options: [
      {
        en: 'The disk keeps sequential data in its fast cache, so it never waits for the platter',
        'zh-TW': '磁碟把循序資料放在高速快取，因此不必等碟片轉動',
      },
      {
        en: 'Sequential data is stored closer to the spindle',
        'zh-TW': '循序資料存放在較靠近轉軸的位置',
      },
      {
        en: 'Seek and rotation are paid once; then the following sectors stream under the head',
        'zh-TW': 'seek 與旋轉延遲只付一次，之後的磁區接連經過磁頭',
      },
      { en: 'Random requests are smaller', 'zh-TW': '隨機請求比較小' },
    ],
    answer: 2,
    explanation: {
      en: 'Positioning time (seek + rotation) is paid per request; a long sequential read pays it once and then streams at the media rate.',
      'zh-TW':
        '定位時間（seek＋旋轉）是每個請求都要付的；長時間的循序讀取只付一次，之後就以媒體傳輸率串流。',
    },
  },
];

export default quiz;
