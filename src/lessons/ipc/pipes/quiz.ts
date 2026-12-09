import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A reader process loops on read(fd[0]) and never gets end-of-file even though the writer has finished. What is the most likely bug?',
      'zh-TW':
        '讀取行程在 read(fd[0]) 上迴圈，即使寫入者已經結束，也一直收不到檔案結尾。最可能的錯誤是什麼？',
    },
    options: [
      {
        en: 'Some process, often the reader itself, still holds the write end open',
        'zh-TW': '某個行程（常常就是讀者自己）仍開著寫入端',
      },
      { en: 'The pipe is too small', 'zh-TW': 'Pipe 太小' },
      {
        en: 'The writer exited without calling close(), so the kernel never sends end-of-file',
        'zh-TW': '寫者結束時沒有呼叫 close()，核心因此永遠不送出檔案結尾',
      },
      { en: 'read() always blocks on pipes', 'zh-TW': 'read() 在 pipe 上一律會阻塞' },
    ],
    answer: 0,
    explanation: {
      en: 'EOF (end of file) means “empty and no write end open anywhere”, counting descriptors inherited by fork().',
      'zh-TW':
        'EOF（end of file，檔案結尾）的意思是「空的，而且任何地方都沒有開著的寫入端」，包括由 fork() 繼承而來的描述子。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does `ls | wc -l` make ls write into the pipe without ls knowing?',
      'zh-TW': '`ls | wc -l` 如何讓 ls 在不知情的情況下寫進 pipe（管道）？',
    },
    options: [
      {
        en: 'The shell uses dup2() to make ls’s descriptor 1 the pipe’s write end before exec',
        'zh-TW': 'shell 在 exec 前用 dup2() 讓 ls 的描述子 1 指向 pipe 寫入端',
      },
      { en: 'ls is recompiled for pipes', 'zh-TW': 'ls 為 pipe 重新編譯' },
      { en: 'The kernel guesses', 'zh-TW': '核心猜的' },
      {
        en: 'The kernel notices the “|” in the command line and redirects ls’s output to the pipe',
        'zh-TW': '核心看到命令列裡的「|」符號後，會自動把 ls 的標準輸出改導向 pipe',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Descriptors survive exec(), so the redirection set up before exec is what the new program sees as its standard output.',
      'zh-TW': '描述子在 exec() 之後仍然存在，所以 exec 之前設好的重導，就是新程式眼中的標準輸出。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'The write end of a pipe has O_NONBLOCK set and only 2048 bytes of the buffer are free. What does `write(fd, buf, 4096)` do? (PIPE_BUF is 4096.)',
      'zh-TW':
        'pipe 的寫入端設了 O_NONBLOCK，緩衝區只剩 2048 位元組的空間。`write(fd, buf, 4096)` 會怎樣？（PIPE_BUF 為 4096。）',
    },
    options: [
      {
        en: 'It fails with EAGAIN and writes nothing',
        'zh-TW': '以 EAGAIN 失敗，什麼也沒寫入',
      },
      {
        en: 'It writes 2048 bytes and returns 2048',
        'zh-TW': '寫入 2048 位元組並回傳 2048',
      },
      {
        en: 'It blocks until 4096 bytes are free',
        'zh-TW': '阻塞到空出 4096 位元組為止',
      },
      {
        en: 'It raises SIGPIPE in the writer',
        'zh-TW': '對寫入者引發 SIGPIPE',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A write of at most PIPE_BUF bytes is atomic, so it cannot be cut to 2048; without blocking, the only answer left is EAGAIN. A partial write happens only above PIPE_BUF, and SIGPIPE only when no read end is open.',
      'zh-TW':
        '不超過 PIPE_BUF 的寫入是原子的，不能切成 2048；又不能阻塞，就只能回傳 EAGAIN。部分寫入只發生在超過 PIPE_BUF 的寫入，SIGPIPE 則只在沒有讀取端時發生。',
    },
    tryIt: { scenario: 'nonblock' },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What can a named pipe, or FIFO (first in, first out), do that an ordinary pipe cannot?',
      'zh-TW':
        'Named pipe，也就是 FIFO（first in, first out，先進先出），能做到一般 pipe 做不到的什麼事？',
    },
    options: [
      {
        en: 'Connect processes that are not related by fork(), through a name in the file system',
        'zh-TW': '透過檔案系統中的名稱，連接沒有 fork() 親屬關係的行程',
      },
      {
        en: 'Carry traffic in both directions, so two processes can talk over one FIFO',
        'zh-TW': '雙向傳輸，讓兩個行程能透過同一個 FIFO 互相對話',
      },
      { en: 'Store data permanently on disk', 'zh-TW': '把資料永久存在磁碟上' },
      { en: 'Work across machines', 'zh-TW': '跨機器運作' },
    ],
    answer: 0,
    explanation: {
      en: 'A FIFO is still a kernel buffer, one-way and on one machine; the file-system entry is only a name for it.',
      'zh-TW':
        'FIFO 仍然是核心中的緩衝區（buffer），單向、在同一台機器上；檔案系統（file system）中的項目只是它的名稱。',
    },
  },
];

export default quiz;
