import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'What is the octal mode of -rwxr-x---? (Answer as digits, e.g. 644.)',
      'zh-TW': '-rwxr-x--- 的八進位模式是多少？（以數字作答，例如 644。）',
    },
    answer: 750,
    explanation: {
      en: 'rwx = 4+2+1 = 7, r-x = 4+1 = 5, --- = 0.',
      'zh-TW': 'rwx = 4+2+1 = 7，r-x = 4+1 = 5，--- = 0。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With umask 027, what mode does a newly created regular file get? (Answer as digits.)',
      'zh-TW': 'umask 為 027 時，新建立的一般檔案是什麼模式？（以數字作答。）',
    },
    answer: 640,
    explanation: {
      en: 'The mode is 0666 & ~027, a bitwise AND, not a subtraction: owner rw- & ~--- = rw- (6), group rw- & ~-w- = r-- (4), others rw- & ~rwx = --- (0): 0640.',
      'zh-TW':
        '模式是 0666 & ~027，是位元運算而不是減法：擁有者 rw- & ~--- = rw-（6）、群組 rw- & ~-w- = r--（4）、其他人 rw- & ~rwx = ---（0），得到 0640。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A file has mode 0070 and is owned by alice, who is also in the file’s group. Can alice read it?',
      'zh-TW': '檔案模式是 0070，擁有者是 alice，而 alice 也在該檔案的群組中。alice 可以讀它嗎？',
    },
    options: [
      { en: 'Yes — the group bits allow it', 'zh-TW': '可以，群組位元允許' },
      {
        en: 'No — as the owner only the owner bits apply, and they are 000',
        'zh-TW': '不行：身為擁有者，只有擁有者位元有效，而它們是 000',
      },
      {
        en: 'Yes, because the kernel combines the owner and group bits for a user who is both',
        'zh-TW': '可以，因為使用者同時是擁有者與群組成員時，核心會合併兩組位元',
      },
      { en: 'It depends on the umask', 'zh-TW': '取決於 umask' },
    ],
    answer: 1,
    explanation: {
      en: 'The kernel picks one class — owner, else group, else others — and uses only its bits. (alice can still chmod the file, since she owns it.)',
      'zh-TW':
        '核心只挑一個類別（先擁有者，再群組，最後其他人），只使用該類別的位元。（alice 因為是擁有者，仍然可以 chmod 這個檔案。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: '/tmp has mode 1777. Why can’t you delete another user’s file there although everyone has write permission on the directory?',
      'zh-TW': '/tmp 的模式是 1777。為什麼雖然所有人對目錄都有寫入權限，你仍然刪不掉別人的檔案？',
    },
    options: [
      {
        en: 'The sticky bit limits deletion to the entry’s owner, the directory’s owner and root',
        'zh-TW': 'sticky bit 把刪除限制給該項目的擁有者、目錄的擁有者與 root',
      },
      {
        en: 'The setuid bit on /tmp makes every file there belong to root until it is closed',
        'zh-TW': '/tmp 的 setuid 位元讓其中每個檔案在關閉前都屬於 root',
      },
      { en: 'Directories cannot be written', 'zh-TW': '目錄不能被寫入' },
      { en: 'The files are always read-only', 'zh-TW': '那些檔案永遠是唯讀的' },
    ],
    answer: 0,
    explanation: {
      en: 'Deleting a name is a write to the directory, which everyone has — the sticky bit adds the ownership requirement on top.',
      'zh-TW':
        '刪除名稱是對目錄的寫入，而每個人都有；sticky bit 在此之上多加了「必須擁有者」的條件。',
    },
  },
];

export default quiz;
