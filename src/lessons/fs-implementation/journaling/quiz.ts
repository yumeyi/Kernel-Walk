import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'journal-late' },
    prompt: {
      en: 'In a write-ahead journal, what makes a transaction durable?',
      'zh-TW': '在預寫式日誌（write-ahead journal）中，什麼讓一筆交易成為耐久的？',
    },
    options: [
      {
        en: 'The commit record reaching the disk after the logged blocks',
        'zh-TW': '提交記錄在被記錄的區塊之後寫到磁碟',
      },
      {
        en: 'The checkpoint that copies the logged blocks to their home locations',
        'zh-TW': '檢查點把日誌中的區塊複製回它們原本的位置',
      },
      { en: 'The first block written to the log', 'zh-TW': '寫進日誌的第一個區塊' },
      { en: 'Running fsck at boot', 'zh-TW': '開機時執行 fsck' },
    ],
    answer: 0,
    explanation: {
      en: 'Once the commit record is on disk, recovery can redo the whole transaction from the log, even if no home location was updated yet. Before that, recovery discards it.',
      'zh-TW':
        '提交記錄一旦寫到磁碟，即使還沒有更新任何原本的位置，復原也能從日誌把整筆交易重做。在那之前，復原會丟棄它。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'none-garbage' },
    prompt: {
      en: 'The system crashes after the inode and the bitmap were written but before the data block. What can fsck do?',
      'zh-TW': '系統在 inode 與 bitmap（位元圖）寫完、資料區塊還沒寫之前當機。fsck 能做什麼？',
    },
    options: [
      {
        en: 'Nothing — the metadata is consistent, so it cannot tell the file contains garbage',
        'zh-TW': '什麼都不能做：metadata 一致，所以它看不出檔案含有垃圾資料',
      },
      {
        en: 'Rebuild the data block from the journal, because ordered mode logs file data too',
        'zh-TW': '從日誌重建資料區塊，因為有序模式連檔案資料也會一起記錄',
      },
      { en: 'Re-run the application', 'zh-TW': '重新執行應用程式' },
      { en: 'Detect and fix it in milliseconds', 'zh-TW': '在幾毫秒內偵測並修復' },
    ],
    answer: 0,
    explanation: {
      en: 'fsck only checks that metadata structures agree. Protecting data contents requires ordering (write the data first) or data journaling.',
      'zh-TW':
        'fsck 只檢查 metadata（中繼資料）結構是否互相一致。要保護資料內容，需要排序（先寫資料）或資料日誌。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is journal replay safe to run more than once?',
      'zh-TW': '為什麼日誌重做可以安全地執行多次？',
    },
    options: [
      {
        en: 'It is idempotent: it just copies the logged blocks to fixed home locations',
        'zh-TW': '它是冪等的：只是把記錄的區塊複製到固定的原本位置',
      },
      { en: 'It deletes the log first', 'zh-TW': '它先刪除日誌' },
      { en: 'It only runs on the first boot', 'zh-TW': '它只在第一次開機時執行' },
      {
        en: 'Replay checks a checksum and skips every block that was already copied to its home',
        'zh-TW': '重做時會比對檢查碼，跳過已經複製回原位的區塊',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Writing the same block image to the same place twice has the same effect as once, so a crash during recovery just means recovery runs again.',
      'zh-TW':
        '把相同的區塊內容寫到相同的位置兩次，效果和一次相同，所以復原過程中再次當機，只是再執行一次復原。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'writeback-commit' },
    prompt: {
      en: 'With `data=writeback`, the system crashes after the commit record but before the data block reaches the disk. What does the file hold after journal recovery?',
      'zh-TW':
        '在 `data=writeback`（寫回模式）下，系統在提交記錄之後、資料區塊寫到磁碟之前當機。日誌復原之後，檔案裡是什麼？',
    },
    options: [
      {
        en: 'A consistent inode pointing at the block’s old contents',
        'zh-TW': '一致的 inode，指向這個區塊的舊內容',
      },
      {
        en: 'The new data, which replay copies back from the journal',
        'zh-TW': '新的資料，由重做從日誌複製回來',
      },
      {
        en: 'Nothing new: recovery discards a transaction missing its data',
        'zh-TW': '沒有新內容：缺資料的交易會在復原時被丟棄',
      },
      {
        en: 'A dangling pointer that fsck must repair at the next boot',
        'zh-TW': '懸空的指標，要等下次開機由 fsck 修復',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Writeback journals only the inode and the bitmap. The commit record makes them durable, so replay installs them, but the log never held the data block: the file now points at whatever that block contained before. Ordered mode prevents this by writing the data before the commit.',
      'zh-TW':
        '寫回模式只把 inode 與 bitmap 寫進日誌。提交記錄讓它們成為耐久的，所以重做會把它們寫回原位；但日誌從未記錄資料區塊，檔案於是指向這個區塊原本的內容。有序模式（ordered）在提交前先寫資料，就能避免這種情形。',
    },
  },
];

export default quiz;
