import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.normal':
      'The kernel is running without a driver for our “hello” device. Instead of rebuilding and rebooting the kernel, we add the driver at run time as a loadable module.',
    'init.missing':
      'A module that refers to a kernel function that is not exported for modules. Watch how the loader catches this.',
    'init.busy': 'A normal module — but a program keeps its device open when we try to remove it.',
    'step.insmod':
      'The administrator runs `insmod hello.ko`. The .ko file is an object file (ELF) containing the module’s code, data and a list of the symbols it needs.',
    'step.syscall':
      'insmod reads the file and calls the `init_module()` (or `finit_module()`) system call. Only privileged users may do this: a module runs with full kernel privileges.',
    'step.alloc':
      'Only after the checks pass does the kernel allocate kernel memory for the module’s sections and copy them in. It is part of the kernel now, but no code of it has run yet.',
    'step.checks':
      'The kernel copies the file into a temporary buffer and checks the module’s version information against the running kernel and, if module signing is enforced, its cryptographic signature (Secure Boot setups often require one).',
    'step.resolve1':
      'Symbol resolution: the module calls `_printk` (what `pr_info` expands to). The kernel looks the name up in its table of exported symbols and patches the call address into the module’s code.',
    'step.resolve2':
      'The other undefined symbols are found and patched the same way: `__register_chrdev` and `__unregister_chrdev` (the real functions behind the inline `register_chrdev` and `unregister_chrdev`) and `simple_read_from_buffer`. A module can only use functions the kernel exported (and GPL-only ones need a GPL-compatible license).',
    'step.unknown':
      'This build of the module also calls `secret_helper` (see the comment in hello_init()), an internal function the kernel does not export. There is no address to patch in.',
    'step.abort':
      'The load fails: the kernel frees what it allocated and insmod reports “Unknown symbol in module”. The running kernel was not affected.',
    'step.init':
      'All symbols are resolved. The kernel runs the module’s `module_init` function: it registers a character device together with a table of function pointers (`file_operations`) and logs a message. The module is now live. (The /dev/hello node does not appear by itself: `register_chrdev()` sends no uevent, so it is made with `mknod /dev/hello c <major> 0`. A module that also calls `class_create()` and `device_create()` gets its node from udev.)',
    'step.use':
      'A program reads /dev/hello. The kernel finds the device, looks in the table the module registered and calls `hello_read` through a function pointer — the same dispatch technique as the VFS. The module’s code runs in kernel mode. `cat` keeps calling `read()` until it returns 0 (end of file), so the handler runs twice and the log shows two lines.',
    'step.open':
      'A program opens /dev/hello and keeps it open. Because the file_operations table names the module as `owner`, the kernel takes a reference: the module’s use count is 1.',
    'step.rmBusy':
      'The administrator runs `rmmod hello`, but the use count is not zero. The kernel refuses: removing the code would leave the open file pointing at memory that is about to be freed.',
    'step.close':
      'The program closes the file. The reference is dropped and the use count returns to 0.',
    'step.rmmod':
      'The administrator runs `rmmod hello`. The use count is zero, so removal is allowed.',
    'step.exit':
      'The kernel calls the module’s `module_exit` function. It must undo everything init did: unregister the device, free resources.',
    'step.free':
      'The kernel frees the module’s memory and removes it from the module list. The driver is gone — and the kernel never rebooted.',
    'scenario.label': 'Scenario',
    'scenario.normal': 'Load, use, unload',
    'scenario.missing': 'Unknown symbol',
    'scenario.busy': 'Module in use',
    'phase.title': 'Stages',
    'phase.user': 'User space',
    'phase.load': 'Load',
    'phase.link': 'Link',
    'phase.run': 'Run',
    'phase.unload': 'Unload',
    'shell.title': 'Shell',
    'shell.empty': '—',
    'kernel.title': 'Kernel',
    'kernel.module': 'Module “hello”',
    'kernel.notLoaded': 'not loaded',
    'kernel.memory': 'memory: {kb} KiB',
    'kernel.symbols': 'Resolved symbols',
    'kernel.exports': 'Exported by the kernel',
    'kernel.registered': 'character device registered (major number + file_operations)',
    'kernel.refcount': 'use count: {n}',
    'log.title': 'Kernel log (dmesg)',
    'log.empty': '(empty)',
    'panel.compare': 'Module or built in?',
    'cmp.aspect': 'Aspect',
    'cmp.module': 'Loadable module',
    'cmp.builtin': 'Built into the kernel',
    'cmp.boot': 'Memory at boot',
    'cmp.boot.m': 'only what is loaded',
    'cmp.boot.b': 'always occupied',
    'cmp.change': 'Change without reboot',
    'cmp.change.m': 'yes: load, update, unload',
    'cmp.change.b': 'no, rebuild and reboot',
    'cmp.call': 'Call cost',
    'cmp.call.m': 'the same: a function pointer call in kernel mode',
    'cmp.call.b': 'the same',
    'cmp.risk': 'Risk',
    'cmp.risk.m': 'a bug crashes the kernel; loading untrusted modules is dangerous',
    'cmp.risk.b': 'a bug crashes the kernel',
  },
  'zh-TW': {
    'init.normal':
      '核心正在執行，但沒有我們的「hello」裝置的驅動程式。我們不重新編譯並重新開機，而是在執行時期把驅動程式當作可載入模組加進去。',
    'init.missing': '一個引用了「沒有匯出給模組使用」的核心函式的模組。看載入器如何攔下它。',
    'init.busy': '一個正常的模組，但我們嘗試移除它時，有程式一直開著它的裝置。',
    'step.insmod':
      '管理員執行 `insmod hello.ko`。.ko 檔是一個目的檔（ELF），含有模組的程式碼、資料，以及它需要的符號清單。',
    'step.syscall':
      'insmod 讀取檔案並呼叫 `init_module()`（或 `finit_module()`）系統呼叫。只有特權使用者能這麼做：模組以完整的核心特權執行。',
    'step.alloc':
      '檢查都通過之後，核心才為模組的各區段配置核心記憶體並複製進去。它現在已是核心的一部分，但它的程式碼還沒有執行過。',
    'step.checks':
      '核心先把檔案複製到暫時的緩衝區，依執行中的核心檢查模組的版本資訊，而且如果強制模組簽章，也會檢查它的密碼學簽章（啟用安全開機的設定常常有此要求）。',
    'step.resolve1':
      '符號解析：模組呼叫 `_printk`（`pr_info` 展開後的函式）。核心在它的匯出符號表中查找這個名稱，並把呼叫位址修補進模組的程式碼。',
    'step.resolve2':
      '其他未定義的符號也用同樣的方式找到並修補：`__register_chrdev` 與 `__unregister_chrdev`（行內函式 `register_chrdev`、`unregister_chrdev` 背後真正的函式），以及 `simple_read_from_buffer`。模組只能使用核心匯出的函式（僅限 GPL 的符號則需要相容 GPL 的授權）。',
    'step.unknown':
      '這個版本的模組還呼叫了 `secret_helper`（見 hello_init() 中的註解），這是核心沒有匯出的內部函式。沒有可以修補進去的位址。',
    'step.abort':
      '載入失敗：核心釋放它配置的東西，insmod 回報「Unknown symbol in module」。執行中的核心不受影響。',
    'step.init':
      '所有符號都解析完了。核心執行模組的 `module_init` 函式：它註冊一個字元裝置，連同一張函式指標表（`file_operations`），並記錄一則訊息。模組現在啟用了。（/dev/hello 節點不會自己出現：`register_chrdev()` 不會送出 uevent，所以要用 `mknod /dev/hello c <major> 0` 建立。若模組另外呼叫 `class_create()` 與 `device_create()`，udev 才會自動建立節點。）',
    'step.use':
      '有程式讀取 /dev/hello。核心找到裝置，查看模組註冊的表，並透過函式指標呼叫 `hello_read`，與 VFS 相同的分派技巧。模組的程式碼在核心模式下執行。`cat` 會一直呼叫 `read()` 直到它傳回 0（檔案結尾），所以處理常式執行兩次，記錄裡出現兩行。',
    'step.open':
      '有程式開啟 /dev/hello 並一直開著。因為 file_operations 表把模組指定為 `owner`，核心取得一個參照：模組的使用計數是 1。',
    'step.rmBusy':
      '管理員執行 `rmmod hello`，但使用計數不是零。核心拒絕：移除程式碼會讓已開啟的檔案指向即將被釋放的記憶體。',
    'step.close': '程式關閉檔案。參照被放掉，使用計數回到 0。',
    'step.rmmod': '管理員執行 `rmmod hello`。使用計數是零，所以允許移除。',
    'step.exit':
      '核心呼叫模組的 `module_exit` 函式。它必須撤銷 init 做過的一切：取消註冊裝置、釋放資源。',
    'step.free': '核心釋放模組的記憶體，並把它從模組清單移除。驅動程式不見了，而核心從未重新開機。',
    'scenario.label': '情境',
    'scenario.normal': '載入、使用、卸載',
    'scenario.missing': '未知的符號',
    'scenario.busy': '模組使用中',
    'phase.title': '階段',
    'phase.user': '使用者空間',
    'phase.load': '載入',
    'phase.link': '連結',
    'phase.run': '執行',
    'phase.unload': '卸載',
    'shell.title': 'Shell',
    'shell.empty': '—',
    'kernel.title': '核心',
    'kernel.module': '模組「hello」',
    'kernel.notLoaded': '未載入',
    'kernel.memory': '記憶體：{kb} KiB',
    'kernel.symbols': '已解析的符號',
    'kernel.exports': '核心匯出的符號',
    'kernel.registered': '已註冊字元裝置（主編號＋file_operations）',
    'kernel.refcount': '使用計數：{n}',
    'log.title': '核心記錄（dmesg）',
    'log.empty': '（空）',
    'panel.compare': '模組還是內建？',
    'cmp.aspect': '項目',
    'cmp.module': '可載入模組',
    'cmp.builtin': '內建於核心',
    'cmp.boot': '開機時的記憶體',
    'cmp.boot.m': '只占用已載入的部分',
    'cmp.boot.b': '永遠占用',
    'cmp.change': '不重新開機就能更改',
    'cmp.change.m': '可以：載入、更新、卸載',
    'cmp.change.b': '不行，要重新編譯並重新開機',
    'cmp.call': '呼叫成本',
    'cmp.call.m': '一樣：核心模式下的函式指標呼叫',
    'cmp.call.b': '一樣',
    'cmp.risk': '風險',
    'cmp.risk.m': '錯誤會讓核心當機；載入不受信任的模組很危險',
    'cmp.risk.b': '錯誤會讓核心當機',
  },
});

export type StringKey = keyof (typeof strings)['en'];
