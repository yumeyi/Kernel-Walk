import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the key difference between non-blocking I/O (`O_NONBLOCK`) and true asynchronous I/O (`aio_read` or `io_uring`)?',
      'zh-TW':
        '非阻塞式 I/O（`O_NONBLOCK`）與真正的非同步 I/O（`aio_read` 或 `io_uring`）之間最關鍵的差異是什麼？',
    },
    options: [
      {
        en: '`O_NONBLOCK` only avoids the wait (`EAGAIN`) and still copies synchronously; async I/O completes the whole read for you',
        'zh-TW':
          '`O_NONBLOCK` 只避免等待（回傳 `EAGAIN`），複製仍是同步的；非同步 I/O 則替你完成整個讀取',
      },
      {
        en: 'Non-blocking calls never enter the kernel, while async I/O needs one system call per byte',
        'zh-TW': '非阻塞呼叫完全不進入核心，非同步 I/O 則每個位元組都要一次系統呼叫',
      },
      {
        en: 'Async I/O just puts the thread to sleep until the device interrupt, while non-blocking spins in user space until data is ready',
        'zh-TW':
          '非同步 I/O 只是讓執行緒一直睡到裝置發出中斷為止，非阻塞則是在使用者空間不斷自旋，直到資料備妥',
      },
      {
        en: '`O_NONBLOCK` works only on regular files, while async I/O works only on sockets',
        'zh-TW': '`O_NONBLOCK` 只適用於一般檔案，非同步 I/O 只適用於 socket',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Under `O_NONBLOCK`, the final `read()` still waits for `copy_to_user()` to finish before returning. With asynchronous I/O, the kernel notifies the application only after the data is already in the user buffer.',
      'zh-TW':
        '在 `O_NONBLOCK` 模式下，最後一次成功的 `read()` 仍需等 `copy_to_user()` 複製完畢才返回；而非同步 I/O 會等資料已完整送進使用者緩衝區後才通知應用程式。',
    },
  },
  {
    kind: 'number',
    unit: 'ms',
    prompt: {
      en: 'In the “Classic socket overlap” preset (device wait 12 ms, copy 2 ms, system-call overhead 1 ms, other app work 12 ms), how many milliseconds does blocking I/O need to finish both the `read()` and the other work?',
      'zh-TW':
        '在「經典 socket 重疊」範例（裝置等待 12 ms、複製 2 ms、系統呼叫成本 1 ms、應用程式其他工作 12 ms）中，阻塞式 I/O 完成 `read()` 加上其他工作總共需要幾毫秒？',
    },
    answer: 27,
    explanation: {
      en: 'Blocking I/O cannot overlap the other work with the wait: 1 (system call) + 12 (blocked) + 2 (copy) + 12 (other work) = 27 ms, compared with 18 ms for non-blocking and 15 ms for async.',
      'zh-TW':
        '阻塞式 I/O 無法讓其他工作與等待重疊：1（系統呼叫）+ 12（阻塞等待）+ 2（複製）+ 12（其他工作）= 27 ms；相較之下非阻塞（non-blocking）為 18 ms、非同步（asynchronous）為 15 ms。',
    },
  },
  {
    kind: 'number',
    unit: 'ms',
    prompt: {
      en: 'In the “High syscall cost” preset (6 scatter-gather buffers, 3 ms system-call overhead, 1 ms copy per buffer), how many milliseconds does a single `writev()` call take?',
      'zh-TW':
        '在「高系統呼叫成本」範例（6 個分散—聚集緩衝區、系統呼叫成本 3 ms、每段複製 1 ms）中，單一次 `writev()` 呼叫總共耗時幾毫秒？',
    },
    answer: 9,
    explanation: {
      en: '`writev()` pays the system-call overhead once and copies all 6 buffers sequentially: `3 + 6 × 1 = 9 ms`, saving `15 ms` and `5` syscalls compared with `6 × (3 + 1) = 24 ms` for separate `write()` calls.',
      'zh-TW':
        '`writev()` 只需付出一次系統呼叫（system call）成本並連續複製 6 段緩衝區（buffer）：`3 + 6 × 1 = 9 ms`，比起 6 次獨立 `write()` 的 `6 × (3 + 1) = 24 ms` 省下 `15 ms` 與 `5` 次系統呼叫。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which device abstraction supports random-access, fixed-size block transfers and `lseek()` positioning rather than a sequential byte stream or socket packet interface?',
      'zh-TW':
        '哪一種裝置抽象介面支援隨機存取、固定大小的區塊傳輸與 `lseek()` 定位，而不是循序位元組串流或封包 socket 介面？',
    },
    options: [
      {
        en: 'Block devices (such as HDDs and NVMe SSDs)',
        'zh-TW': '區塊裝置（例如 HDD 與 NVMe SSD）',
      },
      {
        en: 'Character devices (such as keyboards and serial ports)',
        'zh-TW': '字元裝置（例如鍵盤與序列埠）',
      },
      {
        en: 'Network socket interfaces (such as TCP/UDP endpoints)',
        'zh-TW': '網路 socket 介面（例如 TCP／UDP 端點）',
      },
      { en: 'Hardware watchdog and real-time clock timers', 'zh-TW': '硬體看門狗與即時時脈計時器' },
    ],
    answer: 0,
    explanation: {
      en: 'Block devices expose addressable fixed-size blocks (commonly 512 B or 4 KiB) that allow random access via `read()`, `write()`, and `lseek()`. Character devices usually deliver unseekable byte streams, and network interfaces use the socket API.',
      'zh-TW':
        '區塊裝置（block device）提供可定址的固定大小區塊（常見為 512 B 或 4 KiB），支援透過 `read()`、`write()` 與 `lseek()` 隨機存取；字元裝置（character device）通常提供不可隨機定位的位元組串流，網路裝置則採 Socket API。',
    },
  },
];

export default quiz;
