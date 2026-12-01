import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'An even-parity bit is added to a word. Two bits are flipped during transmission. What does the receiver conclude?',
      'zh-TW': '某個字加上了偶同位元。傳輸中有兩個位元翻轉。接收端會得出什麼結論？',
    },
    options: [
      { en: 'An error is detected', 'zh-TW': '偵測到錯誤' },
      {
        en: 'The word is fine: the number of 1s is still even, so the error goes unnoticed',
        'zh-TW': '沒問題：1 的個數仍是偶數，所以錯誤沒有被發現',
      },
      { en: 'The two bits are corrected', 'zh-TW': '兩個位元被更正' },
      {
        en: 'It depends on which two bits flipped: adjacent flips are detected, distant ones are not',
        'zh-TW': '取決於翻轉的是哪兩個位元：相鄰的會被偵測到，相隔遠的不會',
      },
    ],
    answer: 1,
    explanation: {
      en: 'A parity bit only counts. Any even number of flips leaves the parity unchanged, so it detects every odd number of errors and misses every even number.',
      'zh-TW':
        '同位元只會計數。任何偶數個位元翻轉都不會改變同位，所以它能偵測所有奇數個錯誤，卻會漏掉所有偶數個錯誤。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'The data word 1011 is protected by Hamming(7,4) with the layout p1 p2 d1 p4 d2 d3 d4. What is the value of the parity bit p1 (it covers positions 1, 3, 5 and 7)?',
      'zh-TW':
        '資料字 1011 用漢明碼 (7,4) 保護，排列為 p1 p2 d1 p4 d2 d3 d4。同位元 p1（涵蓋位置 1、3、5、7）的值是多少？',
    },
    answer: 0,
    explanation: {
      en: 'Position 3 is d1 = 1, position 5 is d2 = 0 and position 7 is d4 = 1, so the three data bits have two 1s. p1 must make the total even: p1 = 0. (The full codeword is 0110011.)',
      'zh-TW':
        '位置 3 是 d1 = 1，位置 5 是 d2 = 0，位置 7 是 d4 = 1，所以這三個資料位元中有兩個 1。p1 必須讓總數是偶數：p1 = 0。（完整的碼字是 0110011。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A Hamming(7,4) receiver computes the syndrome 5 (binary 101). What does it do?',
      'zh-TW': '漢明碼 (7,4) 的接收端算出的 syndrome（症狀值）是 5（二進位 101）。它會怎麼做？',
    },
    options: [
      { en: 'Flips the bit at position 3', 'zh-TW': '翻轉位置 3 的位元' },
      { en: 'Flips the bit at position 5', 'zh-TW': '翻轉位置 5 的位元' },
      { en: 'Discards the word and asks for a retransmission', 'zh-TW': '丟棄這個字並要求重傳' },
      { en: 'Flips the bits at positions 1 and 4', 'zh-TW': '翻轉位置 1 與 4 的位元' },
    ],
    answer: 1,
    explanation: {
      en: 'The syndrome is the position of the single flipped bit: checks p1 and p4 failed (1 + 4 = 5), so position 5 is flipped back. If two bits had flipped, this would be a wrong “correction”.',
      'zh-TW':
        'syndrome 就是單一翻轉位元的位置：檢查 p1 與 p4 失敗（1 + 4 = 5），所以把位置 5 翻回來。若其實有兩個位元翻轉，這就會是錯誤的「更正」。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do storage and network systems prefer a CRC (cyclic redundancy check) to a simple parity bit for blocks of data?',
      'zh-TW':
        '為什麼儲存與網路系統對資料區塊偏好 CRC（cyclic redundancy check，循環冗餘檢查），而不是簡單的同位元？',
    },
    options: [
      {
        en: 'A CRC can also correct any burst of errors, while parity can only detect it',
        'zh-TW': 'CRC 除了偵測之外，還能更正任何突發錯誤，同位元只能偵測',
      },
      { en: 'A CRC needs no extra bits', 'zh-TW': 'CRC 不需要額外的位元' },
      {
        en: 'A CRC catches all short bursts and most random errors with only a few check bits',
        'zh-TW': 'CRC 只用少量檢查位元，就能抓到所有短的突發錯誤與大多數隨機錯誤',
      },
      { en: 'A CRC is a form of encryption', 'zh-TW': 'CRC 是一種加密' },
    ],
    answer: 2,
    explanation: {
      en: 'A CRC of r bits catches every burst of up to r bits and all but a fraction 2⁻ʳ of other random errors. Storage and network systems almost always use it only to detect: a failing block is re-read, re-sent, or rebuilt from redundancy such as RAID (redundant array of independent disks). A rare exception is the cell-header check of ATM (Asynchronous Transfer Mode), which corrects single-bit errors.',
      'zh-TW':
        'r 位元的 CRC 能抓到長度不超過 r 的所有突發錯誤，其他隨機錯誤也只會漏掉約 2⁻ʳ 的比例。儲存與網路系統幾乎都只拿它來偵測：出錯的區塊會被重讀、重傳，或由備援重建（見 RAID）。少數例外是 ATM（Asynchronous Transfer Mode）的信元標頭檢查，它會更正單一位元錯誤。',
    },
  },
];

export default quiz;
