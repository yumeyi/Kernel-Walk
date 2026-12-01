import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What do all containers on a Linux host share?',
      'zh-TW': 'Linux 主機（host）上的所有容器（container）共用什麼？',
    },
    options: [
      { en: 'The host’s kernel', 'zh-TW': '主機的核心' },
      { en: 'A hypervisor', 'zh-TW': 'hypervisor' },
      { en: 'Their root file system', 'zh-TW': '它們的根檔案系統' },
      { en: 'Nothing', 'zh-TW': '什麼都不共用' },
    ],
    answer: 0,
    explanation: {
      en: 'There is one kernel; namespaces and cgroups give each container its own view and limits. That is why containers start fast — and why a kernel bug affects all of them. (Containers from the same image do share its read-only layers, but each gets its own writable layer and mount namespace, so its root file system is its own.)',
      'zh-TW':
        '只有一個核心；namespace（命名空間）與 cgroup（control group）給每個容器自己的視野與限制。這就是容器啟動快的原因——也是核心漏洞會影響全部容器的原因。（來自同一映像檔的容器確實共用唯讀的映像層，但各有自己的可寫層與 mount namespace（掛載命名空間），所以根檔案系統是各自的。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which kernel feature limits how much memory and CPU a container may use?',
      'zh-TW': '哪一個核心功能限制容器能使用多少記憶體與 CPU？',
    },
    options: [
      { en: 'Control groups (cgroups)', 'zh-TW': 'cgroup' },
      { en: 'PID namespaces (process isolation)', 'zh-TW': 'PID namespace（行程編號隔離）' },
      { en: 'chroot', 'zh-TW': 'chroot' },
      { en: 'User namespaces', 'zh-TW': 'user namespace' },
    ],
    answer: 0,
    explanation: {
      en: 'Namespaces limit what a process can see; cgroups limit and account for what it can use.',
      'zh-TW': 'namespace 限制行程能看到什麼；cgroup 限制並統計它能用多少。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does starting a container from a large image take milliseconds and little extra disk space?',
      'zh-TW': '為什麼從很大的映像檔啟動容器只要幾毫秒，而且幾乎不多占磁碟？',
    },
    options: [
      {
        en: 'Image layers are shared read-only; the container adds only a thin writable layer',
        'zh-TW': '映像層以唯讀方式共用，容器只多一層很薄的可寫層',
      },
      { en: 'The image is deleted after starting', 'zh-TW': '映像檔在啟動後被刪除' },
      { en: 'Containers have no files', 'zh-TW': '容器沒有檔案' },
      {
        en: 'The image is decompressed into memory once, and every container reads from that copy',
        'zh-TW': '映像只解壓縮到記憶體一次，所有容器都從那份副本讀取',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Nothing is copied at start: a union file system stacks the layers and writes go to the top layer, so a hundred containers can share one image.',
      'zh-TW':
        '啟動時什麼都不用複製：聯集檔案系統（file system）把各層疊起來，寫入只進最上層，所以一百個容器可以共用同一個映像檔。',
    },
  },
];

export default quiz;
