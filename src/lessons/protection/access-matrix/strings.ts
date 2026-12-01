import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'The matrix has a row per domain and a column per object — files, a printer, and the domains themselves. You run in D1. An empty cell means no rights.',
    'step.accessOk': 'In {dom}, {right} {obj}: the cell holds “{held}”, so the access is allowed.',
    'step.accessDenied':
      'In {dom}, {right} {obj}: the cell does not hold “{right}”. Anything the matrix does not grant is denied.',
    'step.switchOk':
      'switch {from} → {to}: the cell (row {from}, column {to}) holds “switch”, so the process now runs in {to} with that row’s rights.',
    'step.switchDenied':
      'switch {from} → {to}: no “switch” right in that cell, so the domain cannot be entered from here.',
    'step.switchSelf': 'Already in {dom}: nothing to switch.',
    'step.copyOk':
      '{dom} copies {right} on {obj} to {to}. The source cell holds “{right}*”, so the copy is allowed; {to} gets plain “{right}” (a limited copy), so it cannot lend it onward.',
    'step.copyDenied':
      '{dom} tries to copy {right} on {obj} to {to}, but its cell has no “{right}*”. Having a right is not the same as being allowed to pass it on.',
    'step.copyHeld':
      '{to} already holds “{held}” on {obj}, so copying {right} changes nothing in the matrix.',
    'step.grantHeld':
      '{to} already holds “{held}” on {obj}, so adding “{right}” changes nothing in the matrix.',
    'step.grantOk': '{dom} owns {obj}, so it may add “{right}” to {to}’s cell for that object.',
    'step.grantDenied':
      '{dom} does not own {obj}, so it cannot add rights to that column. Only “owner” allows that.',
    'step.deleteOk':
      '{dom} removes {right} on {obj} from {from} — allowed through {via}. Revoking is immediate here, because the matrix is a single table.',
    'step.deleteDenied':
      '{dom} tries to remove {right} on {obj} from {from}, but it neither owns {obj} nor has “control” over {from}.',
    'step.nothing': '{from} has no “{right}” on {obj}, so there is nothing to remove.',
    'step.badRight': '“{right}” is not an operation on {obj}; the request is ignored.',
    'step.toSelf': 'The target is the same domain as the source: choose a different target domain.',
    'col.matrix': 'Access matrix',
    'matrix.label':
      'Access matrix: rows are domains, columns are objects and domains. The current domain’s row is highlighted.',
    'matrix.domain': 'Domain',
    'matrix.current': 'running here',
    'matrix.denied': 'Refused requests: {n}',
    'matrix.legend':
      '* = may be copied · owner = may add or remove rights in this column · control = may remove rights from this row · switch = may enter this domain',
    'obj.printer': 'printer',
    'act.access': 'Access',
    'act.right': 'Operation',
    'act.obj': 'Object',
    'act.switch': 'Switch to',
    'act.dom': 'Domain',
    'act.copy': 'Copy right to',
    'act.grant': 'Grant (owner)',
    'act.delete': 'Delete from {dom} (owner / control)',
    'act.copyable': 'copyable (*)',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init':
      '矩陣的每一列是一個 domain、每一欄是一個物件——檔案、印表機，以及 domain 本身。你在 D1 中執行。空白格代表沒有任何權利。',
    'step.accessOk': '在 {dom} 中對 {obj} 做 {right}：該格有「{held}」，所以允許。',
    'step.accessDenied':
      '在 {dom} 中對 {obj} 做 {right}：該格沒有「{right}」。矩陣沒有授予的，一律拒絕。',
    'step.switchOk':
      'switch {from} → {to}：（列 {from}、欄 {to}）這格有「switch」，所以行程現在在 {to} 中執行，使用那一列的權利。',
    'step.switchDenied':
      'switch {from} → {to}：該格沒有「switch」權利，所以無法從這裡進入那個 domain。',
    'step.switchSelf': '已經在 {dom} 中：不需要切換。',
    'step.copyOk':
      '{dom} 把 {obj} 的 {right} 複製給 {to}。來源格有「{right}*」，所以允許複製；{to} 得到的是不帶星號的「{right}」（受限複製），無法再轉借出去。',
    'step.copyDenied':
      '{dom} 想把 {obj} 的 {right} 複製給 {to}，但它的格子沒有「{right}*」。擁有某個權利，不等於被允許轉交它。',
    'step.copyHeld': '{to} 對 {obj} 已經有「{held}」，所以複製 {right} 不會改變矩陣。',
    'step.grantHeld': '{to} 對 {obj} 已經有「{held}」，所以加入「{right}」不會改變矩陣。',
    'step.grantOk': '{dom} 擁有 {obj}，所以可以在 {to} 對該物件的格子中加入「{right}」。',
    'step.grantDenied': '{dom} 並不擁有 {obj}，所以不能在那一欄加入權利。只有「owner」才能這麼做。',
    'step.deleteOk':
      '{dom} 把 {from} 對 {obj} 的 {right} 移除——經由 {via} 權利而被允許。這裡的撤銷是立即的，因為矩陣只是一張表。',
    'step.deleteDenied':
      '{dom} 想移除 {from} 對 {obj} 的 {right}，但它既不擁有 {obj}，也沒有對 {from} 的「control」。',
    'step.nothing': '{from} 對 {obj} 沒有「{right}」，所以沒有可移除的東西。',
    'step.badRight': '「{right}」不是 {obj} 的操作；忽略這個要求。',
    'step.toSelf': '目標 domain 就是來源 domain 本身：請選擇其他目標 domain。',
    'col.matrix': '存取矩陣',
    'matrix.label': '存取矩陣：列是 domain，欄是物件與 domain。目前所在 domain 的那一列有標示。',
    'matrix.domain': 'Domain',
    'matrix.current': '目前在此執行',
    'matrix.denied': '被拒絕的要求：{n}',
    'matrix.legend':
      '* = 可複製 · owner = 可新增或移除這一欄的權利 · control = 可移除這一列的權利 · switch = 可進入這個 domain',
    'obj.printer': 'printer',
    'act.access': '存取',
    'act.right': '操作',
    'act.obj': '物件',
    'act.switch': '切換到',
    'act.dom': 'Domain',
    'act.copy': '複製權利給',
    'act.grant': '授予（owner）',
    'act.delete': '從 {dom} 移除（owner／control）',
    'act.copyable': '可複製（*）',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
