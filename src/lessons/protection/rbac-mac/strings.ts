import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'A process (uid {uid}, domain {domain}) wants to {perm} a file of type {type}. Three independent checks will look at the request; all of them must say yes.',
    'step.dacRoot':
      'DAC: the process runs as uid 0. Root bypasses the permission bits (via the capabilities a root process carries), so DAC allows {perm}.',
    'step.dacOwner':
      'DAC: uid {uid} owns the file (mode {mode}) and the owner bits include {perm}, so DAC allows it.',
    'step.dacOther':
      'DAC: uid {uid} is not the owner (uid {owner}); the “other” bits of mode {mode} include {perm}, so DAC allows it.',
    'step.dacDeny':
      'DAC: with uid {uid} and mode {mode} (owner uid {owner}), the permission bits do not include {perm}. DAC denies.',
    'step.rbacOk':
      'RBAC: user {user} may enter role {role}, and role {role} may run in domain {domain}. The role assignment is valid.',
    'step.rbacRole':
      'RBAC: user {user} is not authorized for role {role}. A user can only take roles it was assigned, so this combination is denied.',
    'step.rbacDomain':
      'RBAC: role {role} is not allowed to run in domain {domain}, so the combination is denied.',
    'step.teAllow':
      'Type enforcement: policy contains “allow {domain} {type}:file {rule}”, so this domain may {perm} files of that type.',
    'step.teDeny':
      'Type enforcement: there is no rule allowing {domain} to {perm} {type}. Everything not explicitly allowed is denied — whoever the process runs as.',
    'step.finalAllow': 'Result: ALLOWED. DAC, RBAC and type enforcement all said yes.',
    'step.finalDeny':
      'Result: DENIED by {by}. One “no” is enough, because the layers add up — each can only take access away.',
    'col.request': 'Request',
    'col.layers': 'Checks',
    'req.proc': 'Process',
    'req.obj': 'File',
    'req.perm': 'Permission',
    'req.context': 'Context: {user}:{role}:{domain} · uid {uid}',
    'req.file': '{path} — type {type}, owner uid {owner}, mode {mode}',
    'layer.dac': 'DAC — UNIX permission bits',
    'layer.rbac': 'RBAC — roles',
    'layer.te': 'MAC — type enforcement',
    'layer.final': 'Decision',
    'verdict.allow': 'allow',
    'verdict.deny': 'deny',
    'verdict.pending': 'not checked yet',
    'detail.root': 'root bypass',
    'detail.owner': 'owner bits',
    'detail.other': '“other” bits',
    'detail.ok': 'valid user → role → domain (this check ignores the file)',
    'detail.role': 'user may not take this role',
    'detail.domain': 'role may not run in this domain',
    'detail.rule': 'matching allow rule found',
    'detail.norule': 'no allow rule (default deny)',
    'perm.read': 'read',
    'perm.write': 'write',
    'panel.presets': 'Scenarios',
    'mode.label': 'Policy model',
    'mode.te': 'Type enforcement (SELinux)',
    'mode.mls': 'Multilevel security (MLS)',
    'mls.model': 'Model',
    'mls.model.blp': 'Bell–LaPadula (confidentiality)',
    'mls.model.biba': 'Biba (integrity)',
    'mls.subj': 'Subject level',
    'mls.obj': 'Object level',
    'mls.levels': 'Levels, highest first',
    'mls.tag.subj': 'subject',
    'mls.tag.obj': 'object',
    'mls.flow.read': 'Reading moves information from the object to the subject.',
    'mls.flow.write': 'Writing moves information from the subject to the object.',
    'mls.check.cmp': 'Compare the levels',
    'mls.check.rule': 'Mandatory rule',
    'mls.short.above': 'subject is above the object',
    'mls.short.equal': 'same level',
    'mls.short.below': 'subject is below the object',
    'mls.rulename.blp.read': 'no read up',
    'mls.rulename.blp.write': 'no write down',
    'mls.rulename.biba.read': 'no read down',
    'mls.rulename.biba.write': 'no write up',
    'level.blp.0': 'unclassified',
    'level.blp.1': 'confidential',
    'level.blp.2': 'secret',
    'level.blp.3': 'top secret',
    'level.biba.0': 'low',
    'level.biba.1': 'medium',
    'level.biba.2': 'high',
    'level.biba.3': 'system',
    'mls.init.blp':
      'Bell–LaPadula protects confidentiality. A subject cleared for {subj} wants to {perm} an object classified {obj}. Only the two levels decide — not the owner, not the uid.',
    'mls.init.biba':
      'Biba protects integrity. A subject at integrity level {subj} wants to {perm} an object at level {obj}. Only the two levels decide — not the owner, not the uid.',
    'mls.cmp.above': 'Compare the levels: the subject ({subj}) is above the object ({obj}).',
    'mls.cmp.equal': 'Compare the levels: subject and object are both at {subj}.',
    'mls.cmp.below': 'Compare the levels: the subject ({subj}) is below the object ({obj}).',
    'mls.rule.blp.read.allow':
      'No read up: a subject may read only objects at or below its own level. The object ({obj}) is not above the subject ({subj}), so reading is allowed.',
    'mls.rule.blp.read.deny':
      'No read up: {obj} is above the subject’s clearance ({subj}), so reading is denied.',
    'mls.rule.blp.write.allow':
      'No write down: a subject may write only to objects at or above its own level. The object ({obj}) is not below the subject ({subj}), so writing is allowed.',
    'mls.rule.blp.write.deny': 'No write down: {obj} is below {subj}, so writing is denied.',
    'mls.rule.biba.read.allow':
      'No read down: a subject may read only objects at or above its own integrity level. The object ({obj}) is not below the subject ({subj}), so reading is allowed.',
    'mls.rule.biba.read.deny': 'No read down: {obj} is below {subj}, so reading is denied.',
    'mls.rule.biba.write.allow':
      'No write up: a subject may write only to objects at or below its own integrity level. The object ({obj}) is not above the subject ({subj}), so writing is allowed.',
    'mls.rule.biba.write.deny': 'No write up: {obj} is above {subj}, so writing is denied.',
    'mls.final.allow.blp':
      'Result: ALLOWED. Information moves only to an equal or higher level, so nothing can reach a level below the one it came from.',
    'mls.final.blindWrite':
      'Result: ALLOWED — a “blind” write up: the subject may write into the {obj} object although it could not read it back (no read up). Many systems, SELinux’s MLS policy among them, allow writes only at the subject’s own level.',
    'mls.final.allow.biba':
      'Result: ALLOWED. Information moves only to an equally or less trusted level, so less trustworthy data cannot corrupt more trusted data.',
    'mls.final.deny.blp.read':
      'Result: DENIED. Reading up would show {obj} data to a subject cleared only for {subj}. Neither the owner nor root can override a mandatory rule.',
    'mls.final.deny.blp.write':
      'Result: DENIED. Writing down would let {subj} information leak into an object classified {obj} — for example through a Trojan horse running with the subject’s clearance. Neither the owner nor root can override it.',
    'mls.final.deny.biba.read':
      'Result: DENIED. Reading down would let less trustworthy {obj} data influence a {subj} subject. Neither the owner nor root can override it.',
    'mls.final.deny.biba.write':
      'Result: DENIED. Writing up would let a {subj} subject corrupt more trusted {obj} data. Neither the owner nor root can override it.',
  },
  'zh-TW': {
    'step.init':
      '一個行程（uid {uid}、domain {domain}）想對型別為 {type} 的檔案做{perm}操作。三道獨立的檢查會審視這個要求；全部都必須說「可以」。',
    'step.dacRoot':
      'DAC：行程以 uid 0 執行。root 會繞過權限位元（透過 root 行程帶有的 Linux capabilities），所以 DAC 允許{perm}。',
    'step.dacOwner':
      'DAC：uid {uid} 是檔案擁有者（模式 {mode}），擁有者位元包含{perm}，所以 DAC 允許。',
    'step.dacOther':
      'DAC：uid {uid} 不是擁有者（擁有者是 uid {owner}）；模式 {mode} 的「其他人」位元包含{perm}，所以 DAC 允許。',
    'step.dacDeny':
      'DAC：uid {uid}、模式 {mode}（擁有者 uid {owner}），權限位元不包含{perm}。DAC 拒絕。',
    'step.rbacOk':
      'RBAC：使用者 {user} 可以進入角色 {role}，且角色 {role} 可以在 domain {domain} 中執行。這個角色指派有效。',
    'step.rbacRole':
      'RBAC：使用者 {user} 未被授權使用角色 {role}。使用者只能擔任被指派的角色，所以這個組合被拒絕。',
    'step.rbacDomain': 'RBAC：角色 {role} 不允許在 domain {domain} 中執行，所以這個組合被拒絕。',
    'step.teAllow':
      '型別強制：政策中有「allow {domain} {type}:file {rule}」，所以這個 domain 可以對該型別的檔案做{perm}操作。',
    'step.teDeny':
      '型別強制：沒有任何規則允許 {domain} 對 {type} 做{perm}操作。沒有明確允許的一律拒絕——不管行程是以誰的身分執行。',
    'step.finalAllow': '結果：允許。DAC、RBAC 與型別強制都說可以。',
    'step.finalDeny':
      '結果：被 {by} 拒絕。只要一個「不行」就夠了，因為各層是疊加的——每一層都只能拿走存取權利。',
    'col.request': '要求',
    'col.layers': '檢查',
    'req.proc': '行程',
    'req.obj': '檔案',
    'req.perm': '權限',
    'req.context': '安全脈絡：{user}:{role}:{domain} · uid {uid}',
    'req.file': '{path} — 型別 {type}、擁有者 uid {owner}、模式 {mode}',
    'layer.dac': 'DAC — UNIX 權限位元',
    'layer.rbac': 'RBAC — 角色',
    'layer.te': 'MAC — 型別強制',
    'layer.final': '決定',
    'verdict.allow': '允許',
    'verdict.deny': '拒絕',
    'verdict.pending': '尚未檢查',
    'detail.root': 'root 繞過檢查',
    'detail.owner': '擁有者位元',
    'detail.other': '「其他人」位元',
    'detail.ok': '「使用者 → 角色 → domain」皆有效（這道檢查與檔案無關）',
    'detail.role': '使用者不能擔任這個角色',
    'detail.domain': '角色不能在這個 domain 中執行',
    'detail.rule': '找到符合的 allow 規則',
    'detail.norule': '沒有 allow 規則（預設拒絕）',
    'perm.read': '讀取',
    'perm.write': '寫入',
    'panel.presets': '情境',
    'mode.label': '政策模型',
    'mode.te': '型別強制（SELinux）',
    'mode.mls': '多層級安全（MLS）',
    'mls.model': '模型',
    'mls.model.blp': 'Bell–LaPadula（機密性）',
    'mls.model.biba': 'Biba（完整性）',
    'mls.subj': '主體等級',
    'mls.obj': '物件等級',
    'mls.levels': '等級（由高到低）',
    'mls.tag.subj': '主體',
    'mls.tag.obj': '物件',
    'mls.flow.read': '讀取：資訊從物件流向主體。',
    'mls.flow.write': '寫入：資訊從主體流向物件。',
    'mls.check.cmp': '比較等級',
    'mls.check.rule': '強制規則',
    'mls.short.above': '主體高於物件',
    'mls.short.equal': '等級相同',
    'mls.short.below': '主體低於物件',
    'mls.rulename.blp.read': '不上讀',
    'mls.rulename.blp.write': '不下寫',
    'mls.rulename.biba.read': '不下讀',
    'mls.rulename.biba.write': '不上寫',
    'level.blp.0': '公開',
    'level.blp.1': '密',
    'level.blp.2': '機密',
    'level.blp.3': '極機密',
    'level.biba.0': '低',
    'level.biba.1': '中',
    'level.biba.2': '高',
    'level.biba.3': '系統',
    'mls.init.blp':
      'Bell–LaPadula 保護機密性。一個許可等級為「{subj}」的主體想{perm}機密等級為「{obj}」的物件。只有這兩個等級說了算——不看擁有者，也不看 uid。',
    'mls.init.biba':
      'Biba 保護完整性。一個完整性等級為「{subj}」的主體想{perm}等級為「{obj}」的物件。只有這兩個等級說了算——不看擁有者，也不看 uid。',
    'mls.cmp.above': '比較等級：主體（{subj}）高於物件（{obj}）。',
    'mls.cmp.equal': '比較等級：主體與物件同為「{subj}」。',
    'mls.cmp.below': '比較等級：主體（{subj}）低於物件（{obj}）。',
    'mls.rule.blp.read.allow':
      '不上讀：主體只能讀取等級不高於自己的物件。「{obj}」不高於「{subj}」，所以允許讀取。',
    'mls.rule.blp.read.deny': '不上讀：「{obj}」高於主體的許可等級「{subj}」，所以拒絕讀取。',
    'mls.rule.blp.write.allow':
      '不下寫：主體只能寫入等級不低於自己的物件。「{obj}」不低於「{subj}」，所以允許寫入。',
    'mls.rule.blp.write.deny': '不下寫：「{obj}」低於「{subj}」，所以拒絕寫入。',
    'mls.rule.biba.read.allow':
      '不下讀：主體只能讀取完整性等級不低於自己的物件。「{obj}」不低於「{subj}」，所以允許讀取。',
    'mls.rule.biba.read.deny': '不下讀：「{obj}」低於「{subj}」，所以拒絕讀取。',
    'mls.rule.biba.write.allow':
      '不上寫：主體只能寫入完整性等級不高於自己的物件。「{obj}」不高於「{subj}」，所以允許寫入。',
    'mls.rule.biba.write.deny': '不上寫：「{obj}」高於「{subj}」，所以拒絕寫入。',
    'mls.final.allow.blp':
      '結果：允許。資訊只會流向相同或更高的等級，所以不會流到比來源更低的等級。',
    'mls.final.blindWrite':
      '結果：允許——這是「盲目上寫」：主體可以寫入「{obj}」物件，卻無法把它讀回來（不上讀）。許多系統（包括 SELinux 的 MLS 政策）只允許在主體自己的等級寫入。',
    'mls.final.allow.biba':
      '結果：允許。資訊只會流向同樣可信或較不可信的等級，所以較不可信的資料無法汙染較可信的資料。',
    'mls.final.deny.blp.read':
      '結果：拒絕。上讀會讓許可等級為「{subj}」的主體看到它未獲許可的「{obj}」資料。擁有者與 root 都無法推翻強制規則。',
    'mls.final.deny.blp.write':
      '結果：拒絕。下寫會讓「{subj}」的資訊洩漏到「{obj}」物件中——例如由以主體許可等級執行的特洛伊木馬寫出去。擁有者與 root 都無法推翻它。',
    'mls.final.deny.biba.read':
      '結果：拒絕。下讀會讓較不可信的「{obj}」資料影響「{subj}」等級的主體。擁有者與 root 都無法推翻它。',
    'mls.final.deny.biba.write':
      '結果：拒絕。上寫會讓「{subj}」等級的主體竄改較可信的「{obj}」資料。擁有者與 root 都無法推翻它。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
