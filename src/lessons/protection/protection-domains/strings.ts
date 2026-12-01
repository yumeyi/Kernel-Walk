import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'You are in the login shell: ring 3, running as alice (uid 1000). Ring 0 holds kernel data, ring 1 a device driver, ring 2 a trusted library, ring 3 your own data.',
    'step.touchOk':
      'Ring {ring} touches {target} data (ring {need}). A subject may touch data in its own ring or any outer one, so the access is allowed.',
    'step.touchOkUser':
      'Ring {ring} touches {target} data (ring {need}). The classic ring rule allows this; on Linux with SMAP (supervisor mode access prevention) the kernel does it only inside helpers such as copy_from_user().',
    'step.touchFault':
      'Ring {ring} tries to touch {target} data (ring {need}). That ring is more privileged than the caller, so the CPU raises a protection fault and the access never happens. (This follows the classic segment-based rings, which raised a general-protection fault, #GP. Paging on x86-64 marks a page only user or supervisor, and rings 0–2 all count as supervisor, so paging alone would not stop ring {ring} here.)',
    'step.touchFaultUser':
      'Ring {ring} tries to touch {target} data (ring {need}). That ring is more privileged than the caller, so the CPU raises a protection fault and the access never happens. (On x86-64, where segments are flat, the page is marked supervisor in its page-table entry (U/S bit = 0), and only a ring-3 access to it faults: a page fault, #PF. Classic segment-based rings raised a general-protection fault, #GP.)',
    'step.callSame':
      'A call through the {gate} gate from ring {from}: the code is already at ring {to}, so the privilege does not change; the gate still records where to return.',
    'step.call':
      'A call through the {gate} gate: ring {from} → ring {to}. The gate is the only entry point, and the caller’s ring is remembered so the return can restore it.',
    'step.outward':
      'The {gate}-style gate leads to ring {to}, which is less privileged than ring {from}. Gates lead only inward or to the same ring, so this request is ignored.',
    'step.depth': 'The demo allows at most {n} nested domains, so this request is ignored.',
    'step.jumpFault':
      'A direct jump from ring {from} to ring {to} without a gate: the CPU refuses it with a fault. Privilege can be raised only through a gate that the kernel set up.',
    'step.jumpNoop':
      'Ring {from} → {to} is not a privilege increase, so there is nothing to forbid; the request is ignored here.',
    'step.retGate':
      'Return from the {name} gate: the previous ring is restored — ring {ring}, uid {euid}.',
    'step.retExec':
      '{name} finishes. The domain of {back}, which started it, is restored: ring {ring}, effective uid {euid}.',
    'step.retEmpty': 'Nothing to return to: the shell is the bottom of the stack.',
    'step.execKernel':
      'Programs are started from user mode. The code is in ring {ring}, so this request is ignored.',
    'step.execPlain':
      '{prog} runs with the caller’s identity: effective uid stays {euid} (real uid {ruid}). Running a program does not by itself change the domain.',
    'step.execSetuid':
      '{prog} has the setuid bit and is owned by root, so it starts with effective uid {euid} (real uid {ruid}). The domain changed — but the ring is still 3.',
    'step.fileOk':
      'open({file}) as uid {euid}: the file’s owner is uid {owner} (root bypasses the check), so the open succeeds.',
    'step.fileDenied':
      'open({file}) as uid {euid}: the file belongs to uid {owner} and only the owner and root may open it, so the kernel returns EACCES.',
    'col.rings': 'Rings',
    'col.state': 'Current domain',
    'ring.label': 'Ring {n}',
    'ring.kmem': 'kernel data',
    'ring.drv': 'driver data',
    'ring.lib': 'library data',
    'ring.user': 'user data',
    'diagram.label':
      'Four concentric protection rings. Ring 0 in the middle is the most privileged. The highlighted ring is the one the code is running in.',
    'state.stack': 'Domain stack (top = running)',
    'state.entry': 'ring {ring} · euid {euid} · {name}',
    'state.creds': 'Real uid {ruid} · effective uid {euid}',
    'state.faults': 'Faults and denials: {n}',
    'target.kmem': 'kernel',
    'target.drv': 'driver',
    'target.lib': 'library',
    'target.user': 'user',
    'gate.syscall': 'syscall',
    'gate.driver': 'driver',
    'name.shell': 'shell',
    'name.syscall': 'syscall gate',
    'name.driver': 'driver gate',
    'name.passwd': 'passwd (setuid root)',
    'name.ls': 'ls',
    'file.shadow': 'shadow (root only)',
    'file.notes': 'notes.txt (alice)',
    'act.touch': 'Touch data',
    'act.target': 'Data',
    'act.call': 'Call gate',
    'act.gate': 'Gate',
    'act.jump': 'Jump to ring 0',
    'act.ret': 'Return',
    'act.exec': 'Run program',
    'act.prog': 'Program',
    'act.read': 'Open file',
    'act.file': 'File',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init':
      '你在登入的 shell 中：ring 3，以 alice（uid 1000）身分執行。ring 0 放核心資料、ring 1 放驅動程式、ring 2 放受信任的函式庫、ring 3 放你自己的資料。',
    'step.touchOk':
      'ring {ring} 存取{target}資料（ring {need}）。主體可以存取自己所在的 ring 或更外層的 ring，所以允許。',
    'step.touchOkUser':
      'ring {ring} 存取{target}資料（ring {need}）。依傳統 ring 規則可以；在啟用 SMAP 的 Linux 上，核心只在 copy_from_user() 這類輔助函式內這麼做。',
    'step.touchFault':
      'ring {ring} 想存取{target}資料（ring {need}）。該 ring 的特權高於呼叫者，所以 CPU 引發保護錯誤，存取根本不會發生。（這是傳統以 segment 實作的環狀保護，引發的是一般保護錯誤 #GP。x86-64 的 paging 只把 page 標成 user 或 supervisor，ring 0–2 都算 supervisor，所以光靠 paging 擋不住這裡的 ring {ring}。）',
    'step.touchFaultUser':
      'ring {ring} 想存取{target}資料（ring {need}）。該 ring 的特權高於呼叫者，所以 CPU 引發保護錯誤，存取根本不會發生。（在 segment 為平坦模型的 x86-64 上，這一頁的 page-table entry 標成 supervisor（U/S 位元＝0），只有 ring 3 存取它才會引發 page fault #PF；傳統以 segment 實作的環狀保護則引發一般保護錯誤 #GP。）',
    'step.callSame':
      '從 ring {from} 經過「{gate}」呼叫：程式碼已經在 ring {to}，所以特權不變；gate 仍會記下返回的位置。',
    'step.call':
      '經由「{gate}」呼叫：ring {from} → ring {to}。gate 是唯一的入口，呼叫者所在的 ring 會被記住，返回時才能還原。',
    'step.outward':
      '「{gate}」通往 ring {to}，它的特權低於 ring {from}。gate 只通往同一層或更內層，所以忽略這個要求。',
    'step.depth': '這個示範最多允許 {n} 層巢狀 domain，所以忽略這個要求。',
    'step.jumpFault':
      '不經過 gate，直接從 ring {from} 跳到 ring {to}：CPU 以錯誤拒絕。特權只能經由核心設好的 gate 提升。',
    'step.jumpNoop': 'ring {from} → {to} 並非提升特權，沒什麼好禁止的；這裡忽略這個要求。',
    'step.retGate': '從「{name}」返回：還原先前的 ring——ring {ring}、uid {euid}。',
    'step.retExec': '{name} 結束。啟動它的 {back} 的 domain 還原：ring {ring}、有效 uid {euid}。',
    'step.retEmpty': '沒有可返回的地方：shell 已在 stack 最底層。',
    'step.execKernel': '程式是從使用者模式啟動的。目前程式碼在 ring {ring}，所以忽略這個要求。',
    'step.execPlain':
      '{prog} 以呼叫者的身分執行：有效 uid 維持 {euid}（真實 uid {ruid}）。單純執行程式並不會改變 domain。',
    'step.execSetuid':
      '{prog} 設有 setuid 位元且擁有者是 root，所以啟動時有效 uid 為 {euid}（真實 uid {ruid}）。domain 改變了——但 ring 仍然是 ring 3。',
    'step.fileOk':
      '以 uid {euid} 執行 open({file})：檔案擁有者是 uid {owner}（root 可繞過檢查），開啟成功。',
    'step.fileDenied':
      '以 uid {euid} 執行 open({file})：檔案屬於 uid {owner}，只有擁有者與 root 能開啟，所以核心回傳 EACCES。',
    'col.rings': 'Protection ring',
    'col.state': '目前的 domain',
    'ring.label': 'ring {n}',
    'ring.kmem': '核心資料',
    'ring.drv': '驅動程式資料',
    'ring.lib': '函式庫資料',
    'ring.user': '使用者資料',
    'diagram.label':
      '四層同心的 protection ring。中間的 ring 0 特權最高。標示的那一 ring 是程式碼目前所在的 ring。',
    'state.stack': 'Domain stack（最上面＝執行中）',
    'state.entry': 'ring {ring} · euid {euid} · {name}',
    'state.creds': '真實 uid {ruid} · 有效 uid {euid}',
    'state.faults': '錯誤與拒絕次數：{n}',
    'target.kmem': '核心',
    'target.drv': '驅動程式',
    'target.lib': '函式庫',
    'target.user': '使用者',
    'gate.syscall': 'syscall gate',
    'gate.driver': '驅動程式 gate',
    'name.shell': 'shell',
    'name.syscall': 'syscall gate',
    'name.driver': '驅動程式 gate',
    'name.passwd': 'passwd（setuid root）',
    'name.ls': 'ls',
    'file.shadow': 'shadow（僅 root）',
    'file.notes': 'notes.txt（alice）',
    'act.touch': '存取資料',
    'act.target': '資料',
    'act.call': 'Call gate',
    'act.gate': 'Gate',
    'act.jump': '跳到 ring 0',
    'act.ret': '返回',
    'act.exec': '執行程式',
    'act.prog': '程式',
    'act.read': '開啟檔案',
    'act.file': '檔案',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
