import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A RAID 5 (RAID: redundant array of independent disks) stripe holds the data blocks 6, 10 and 3. What is the parity block, that is, the XOR (exclusive or) of the three?',
      'zh-TW':
        'RAID 5（RAID：redundant array of independent disks，獨立磁碟備援陣列）的一個條帶放著資料區塊 6、10 與 3。同位檢查區塊（三者的 XOR）是多少？',
    },
    answer: 15,
    explanation: {
      en: '6 = 0110, 10 = 1010, 3 = 0011. XOR bit by bit: 0110 ^ 1010 = 1100, then 1100 ^ 0011 = 1111 = 15. If the disk with 10 fails, 6 ^ 3 ^ 15 = 10 gives the block back.',
      'zh-TW':
        '6 = 0110，10 = 1010，3 = 0011。逐位元 XOR：0110 ^ 1010 = 1100，再 1100 ^ 0011 = 1111 = 15。若放著 10 的磁碟故障，6 ^ 3 ^ 15 = 10 就能把區塊找回來。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'raid5-write' },
    prompt: {
      en: 'How many disk I/Os does one small write cost on a healthy RAID 5 array using read-modify-write?',
      'zh-TW': '在正常的 RAID 5 陣列上，以讀取—修改—寫入方式做一次小型寫入，要幾次磁碟 I/O？',
    },
    options: [
      { en: '1', 'zh-TW': '1 次' },
      { en: '2', 'zh-TW': '2 次' },
      { en: '3', 'zh-TW': '3 次' },
      { en: '4', 'zh-TW': '4 次' },
    ],
    answer: 3,
    explanation: {
      en: 'Read the old data and the old parity (2 reads), then write the new data and the new parity (2 writes): 4 I/Os. RAID 6 needs 6 because of its second parity block.',
      'zh-TW':
        '讀出舊資料與舊同位檢查（2 次讀取），再寫入新資料與新同位檢查（2 次寫入）：共 4 次 I/O。RAID 6 因為有第二個同位檢查區塊，要 6 次。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'raid6-two' },
    prompt: {
      en: 'Five disks of 2 TB each are used as RAID 6. How much usable capacity and how many disk failures can the array survive?',
      'zh-TW': '五顆各 2 TB 的磁碟組成 RAID 6。可用容量與可承受的磁碟故障數各是多少？',
    },
    options: [
      { en: '8 TB, 1 failure', 'zh-TW': '8 TB，1 顆故障' },
      { en: '6 TB, 2 failures', 'zh-TW': '6 TB，2 顆故障' },
      { en: '10 TB, 0 failures', 'zh-TW': '10 TB，0 顆故障' },
      { en: '5 TB, 3 failures', 'zh-TW': '5 TB，3 顆故障' },
    ],
    answer: 1,
    explanation: {
      en: 'RAID 6 keeps two disks’ worth of parity: (5 − 2) × 2 TB = 6 TB usable, and it survives any two failures.',
      'zh-TW':
        'RAID 6 保留相當於兩顆磁碟的同位檢查（parity）：(5 − 2) × 2 TB = 6 TB 可用，而且任意兩顆故障都撐得過。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main disadvantage of RAID 5 compared with RAID 10 for a workload with many small random writes?',
      'zh-TW': '對於有大量小型隨機寫入的工作負載，RAID 5 相較於 RAID 10 的主要缺點是什麼？',
    },
    options: [
      {
        en: 'Each small write needs extra reads and a parity update (4 I/Os instead of 2)',
        'zh-TW': '每次小型寫入都要多做讀取與更新同位檢查（4 次 I/O，而不是 2 次）',
      },
      {
        en: 'It survives only one failure, while RAID 10 always survives any two',
        'zh-TW': '它只能承受一顆故障，而 RAID 10 一定能承受任意兩顆',
      },
      { en: 'It wastes half of the capacity', 'zh-TW': '它浪費一半的容量' },
      { en: 'It cannot be rebuilt', 'zh-TW': '它無法重建' },
    ],
    answer: 0,
    explanation: {
      en: 'RAID 10 simply writes two copies. RAID 5 saves capacity but pays the small-write penalty; its rebuild also reads every surviving disk, which is slow and stresses the array.',
      'zh-TW':
        'RAID 10 只是寫兩份。RAID 5 節省容量，但要付出小型寫入的代價；它的重建還要讀取每一顆倖存的磁碟，既慢又會增加陣列的負擔。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Each disk of a mirrored pair has an MTTF (mean time to failure) of 50,000 hours, and replacing and rebuilding a disk takes an MTTR (mean time to repair) of 25 hours. Assuming independent failures, what is the pair’s MTTDL (mean time to data loss), in millions of hours?',
      'zh-TW':
        '鏡像配對中每顆磁碟的 MTTF（mean time to failure，平均故障時間）是 50,000 小時，更換並重建一顆磁碟的 MTTR（mean time to repair，平均修復時間）是 25 小時。假設故障彼此獨立，這一對的 MTTDL（mean time to data loss，平均資料遺失時間）是多少百萬小時？',
    },
    answer: 50,
    unit: { en: 'million hours', 'zh-TW': '百萬小時' },
    explanation: {
      en: 'MTTDL ≈ MTTF² / (2 · MTTR) = 50,000² / 50 = 2.5 × 10⁹ / 50 = 5 × 10⁷ hours, that is 50 million hours (about 5,700 years). Real pairs do worse: disks from one batch, and the extra load of a rebuild, make a second failure during the repair more likely than independence assumes.',
      'zh-TW':
        'MTTDL ≈ MTTF² / (2 · MTTR) = 50,000² / 50 = 2.5 × 10⁹ / 50 = 5 × 10⁷ 小時，也就是 5,000 萬小時（約 5,700 年）。真實的配對會更差：同一批出廠的磁碟，加上重建帶來的額外負載，都讓修復期間發生第二次故障的機率比獨立假設高。',
    },
  },
];

export default quiz;
