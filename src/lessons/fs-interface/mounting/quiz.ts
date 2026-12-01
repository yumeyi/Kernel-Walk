import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: '/mnt contains report.txt. You mount a USB stick (which has no report.txt) on /mnt. What happens to report.txt?',
      'zh-TW':
        '/mnt 裡有 report.txt。你把隨身碟（裡面沒有 report.txt）掛載到 /mnt。report.txt 會怎樣？',
    },
    options: [
      { en: 'It is deleted', 'zh-TW': '被刪除' },
      {
        en: 'It is copied onto the USB stick so that /mnt still shows it after mounting',
        'zh-TW': '它會被複製到隨身碟上，所以掛載後 /mnt 仍看得到它',
      },
      {
        en: 'It is hidden while the mount lasts and reappears after umount',
        'zh-TW': '掛載期間被遮蔽，umount 後重新出現',
      },
      {
        en: 'mount fails because the directory is not empty',
        'zh-TW': 'mount 會失敗，因為目錄不是空的',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Path lookup switches to the mounted file system at the mount point, so a lookup through the mount point no longer reaches the old directory contents. Nothing is changed on disk.',
      'zh-TW':
        '路徑解析在掛載點（mount point）切換到被掛載的檔案系統（file system），所以經由掛載點的路徑查找到不了舊目錄的內容；磁碟上什麼都沒有改變。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Running as root, a shell has its current directory inside /mnt/usb. Why does `umount /mnt/usb` fail?',
      'zh-TW':
        '你以 root 執行，shell 的目前目錄在 /mnt/usb 裡面。為什麼 `umount /mnt/usb` 會失敗？',
    },
    options: [
      {
        en: 'The file system is still in use (EBUSY), so the kernel will not detach it',
        'zh-TW': '檔案系統仍在使用中（EBUSY），核心不會把它卸下',
      },
      { en: 'Only root can unmount', 'zh-TW': '只有 root 能卸載' },
      { en: 'USB sticks cannot be unmounted', 'zh-TW': '隨身碟無法卸載' },
      {
        en: 'umount needs the device name, not the mount point, when a shell is inside it',
        'zh-TW': '有 shell 在裡面時，umount 必須給裝置名稱而不是掛載點',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Open files, current directories and memory mappings all keep the file system busy. A lazy unmount (`umount -l`) detaches the name now and finishes when the last user goes away.',
      'zh-TW':
        '開啟的檔案、目前目錄與記憶體映射都會讓檔案系統保持忙碌。延遲卸載（`umount -l`）會先移除名稱，等最後一個使用者離開才完成。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does the kernel consult to decide where a path like /mnt/docs/a.pdf continues after reaching /mnt?',
      'zh-TW': '路徑 /mnt/docs/a.pdf 走到 /mnt 之後，核心依據什麼決定要在哪裡繼續查找？',
    },
    options: [
      { en: 'The mount table', 'zh-TW': '掛載表' },
      { en: 'The page table', 'zh-TW': 'page table' },
      { en: 'The ready queue', 'zh-TW': '就緒佇列' },
      { en: 'The process’s environment variables', 'zh-TW': '行程的環境變數' },
    ],
    answer: 0,
    explanation: {
      en: 'The mount table records which file system covers which directory; path resolution checks it at every directory it enters.',
      'zh-TW': '掛載表記錄了哪個檔案系統覆蓋哪個目錄；路徑解析在進入每個目錄時都會查它。',
    },
  },
];

export default quiz;
