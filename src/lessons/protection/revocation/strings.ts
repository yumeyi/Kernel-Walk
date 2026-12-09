import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'D1 owns an object and holds the only capability for it. Pick a revocation method above; the same actions can be replayed under each one.',
    'step.grantOwner.indirect':
      '{from} gives {to} a new capability. It gets a fresh table entry of its own.',
    'step.grantOwner.key':
      '{from} gives {to} a new capability, stamped with the object’s current master key.',
    'step.grantOwner.back':
      '{from} gives {to} a new capability, and the system records a back-pointer to it so it can be found and deleted later.',
    'step.grantOwner.reacq':
      '{from} gives {to} a new capability. It works until it expires; after that {to} must reacquire it.',
    'step.grantOwnerUndeny':
      '{from} gives {to} a new capability. Re-issuing it directly takes back the earlier revocation: {to} is off the denied list. It works until it expires; after that {to} must reacquire it.',
    'step.grantCopy.indirect':
      '{from} passes a copy of its capability to {to}. The copy shares {from}’s table entry, and the owner has no say in this hand-over.',
    'step.grantCopy.key':
      '{from} passes a copy of its capability to {to}. The copy carries the same key, and the owner has no say in this hand-over.',
    'step.grantCopy.back':
      '{from} passes a copy of its capability to {to}. The system adds a back-pointer for the copy, but the owner has no say in this hand-over.',
    'step.grantCopy.reacq':
      '{from} passes a copy of its capability to {to}. The copy expires like any other, and the owner has no say in this hand-over.',
    'step.grantNoCap': '{from} has no usable capability, so it has nothing to hand over.',
    'step.grantSelf': 'A domain cannot grant to itself.',
    'step.hasCap': '{to} already holds a capability; nothing to add.',
    'step.useOk': '{dom} presents its capability and the access succeeds.',
    'step.usePending':
      '{dom} presents its capability and the access still succeeds: the owner asked for revocation, but {dom}’s capability has not expired yet. This is the “delayed” part of reacquisition.',
    'step.useStale': '{dom}’s capability has expired, so the access fails until it is reacquired.',
    'step.useStaleDenied':
      '{dom}’s capability has expired, and {dom} is on the denied list: the owner will not re-issue it, so the access fails and reacquiring will be refused too.',
    'step.useDead':
      '{dom}’s capability carries an old key that no longer matches the object’s master key: access denied.',
    'step.useNone': '{dom} holds no capability: access denied.',
    'step.tick':
      'Time passes and every capability except the owner’s expires. Holders must now ask the owner for a new one before they can use it.',
    'step.tickNothing':
      'Time passes, but every capability except the owner’s has already expired (or none was issued), so nothing changes.',
    'step.tickNoop':
      'Time passes. With this method capabilities do not expire, so nothing changes.',
    'step.reacqOk':
      '{dom} asks the owner again and gets a fresh capability: the owner’s policy allows {dom} to hold this right.',
    'step.reacqRefused':
      '{dom} asks the owner again, but is on the denied list: the request is refused and the capability is gone. The revocation finally took effect.',
    'step.reacqNothing': '{dom} has no expired capability to renew.',
    'step.reacqNA': 'Only the reacquisition method has expiring capabilities.',
    'step.revokeReacq':
      'The owner adds {target} to the denied list. Nothing changes yet: existing capabilities keep working until they expire. Delayed, but cheap — no bookkeeping about copies.',
    'step.revokeReacqAll':
      'The owner adds every other domain to the denied list. Nothing changes yet: existing capabilities keep working until they expire. Delayed, but cheap — no bookkeeping about copies.',
    'step.revokeReacqIdle':
      'The owner adds {target} to the denied list. {target} holds no working capability right now, so nothing is waiting to expire: the owner will simply refuse to re-issue one.',
    'step.revokeReacqIdleAll':
      'The owner adds every other domain to the denied list. None of them holds a working capability right now, so nothing is waiting to expire: the owner will simply refuse to re-issue one.',
    'step.revokeReacqAgain': '{target} is already on the denied list; nothing changes.',
    'step.revokeReacqAgainAll':
      'Every other domain is already on the denied list; nothing changes.',
    'step.revokeBack':
      'Following the object’s back-pointer list, the system finds and deletes every capability held by {target}: lost = {lost}. Immediate and selective, at the cost of keeping a pointer to every copy; copies held by other domains, even ones {target} handed on, stay valid.',
    'step.revokeBackAll':
      'Following the object’s back-pointer list, the system finds and deletes every capability except the owner’s: lost = {lost}. Immediate, at the cost of keeping a pointer to every copy.',
    'step.revokeNone': 'Nothing to revoke: {target} holds no capability in this method.',
    'step.revokeNoneAll': 'Nothing to revoke: no other domain holds a capability in this method.',
    'step.revokeIndirect':
      'The system deletes the table entry behind {target}’s capability. Everything that points through that entry dies at once: lost = {lost}. Immediate, but selectivity stops at the entry — copies cannot be separated.',
    'step.revokeIndirectAll':
      'The system deletes every table entry except the owner’s: {entries}. Every capability that points through a deleted entry dies at once: lost = {lost}. Immediate; the capabilities themselves are never touched.',
    'step.revokeKey':
      'The owner replaces the object’s master key. Every capability stamped with the old key fails at once — not only the revoked holder’s: lost = {lost}. Immediate, but general: nobody can be spared except by reissuing.',
    'step.revokeKeyIdle':
      'The owner replaces the object’s master key. {target} holds no working capability, but a single master key cannot single anyone out, so every capability stamped with the old key fails anyway: lost = {lost}. Immediate, but general: nobody can be spared except by reissuing.',
    'step.revokeKeyOnly':
      'The owner replaces the object’s master key. Every capability stamped with the old key fails at once; right now only {target} holds one, so lost = {lost}. Immediate, but general: any other domain holding one would have lost access too.',
    'step.revokeKeyAll':
      'The owner replaces the object’s master key. Every capability stamped with the old key fails at once: lost = {lost}. Only the owner’s own capability is re-stamped with the new key. Immediate, but general.',
    'step.revokeKeyNobody':
      'The owner replaces the object’s master key. {target} holds no working capability, and neither does any other domain, so nobody loses access now; only the owner’s own capability is re-stamped with the new key.',
    'step.revokeKeyIdleAll':
      'The owner replaces the object’s master key. No other domain holds a working capability, so nobody loses access now; only the owner’s own capability is re-stamped with the new key.',
    'step.revokeOwner': 'The owner cannot revoke itself in this demo.',
    'method.label': 'Revocation method',
    'method.reacq': 'Reacquisition',
    'method.back': 'Back-pointers',
    'method.indirect': 'Indirection',
    'method.key': 'Keys',
    'method.reacq.desc':
      'Capabilities expire periodically; holders must reacquire them, and the owner simply stops re-issuing to revoked domains. Delayed, selective by policy.',
    'method.back.desc':
      'Each object keeps a list of pointers to every capability for it, so the system can find and delete them. Immediate and selective, with heavy bookkeeping.',
    'method.indirect.desc':
      'Capabilities point to a global table entry, which points to the object. Deleting an entry revokes all capabilities through it. Immediate; selective only per entry.',
    'method.key.desc':
      'Each capability carries a key that must match the object’s master key. Replacing the master key revokes every outstanding capability. Immediate, general.',
    'col.holders': 'Domains and their capabilities',
    'dom.owner': 'owner',
    'status.none': 'no capability',
    'status.valid': 'valid',
    'status.pending': 'valid — revocation pending',
    'status.stale': 'expired — must reacquire',
    'status.staleDenied': 'expired — will not be re-issued',
    'status.dead': 'dead — old key',
    'info.group': 'entry #{group}',
    'info.key': 'key {key}',
    'info.master': 'Object master key: {key}',
    'info.denied': 'Denied list: {list}',
    'act.who': 'Domain',
    'act.to': 'To / target',
    'act.all': 'all',
    'act.grant': 'Grant',
    'act.use': 'Use',
    'act.revoke': 'Revoke',
    'act.tick': 'Time passes',
    'act.reacquire': 'Reacquire',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init':
      'D1 擁有一個物件，並持有唯一的 capability。在上方選擇一種撤銷方法；同一串動作可以在每種方法下重播。',
    'step.grantOwner.indirect': '{from} 發給 {to} 一個新的 capability。它得到屬於自己的新表項目。',
    'step.grantOwner.key': '{from} 發給 {to} 一個新的 capability，蓋上物件目前的主鑰匙。',
    'step.grantOwner.back':
      '{from} 發給 {to} 一個新的 capability，系統記錄一個指向它的反向指標，之後才找得到並刪除它。',
    'step.grantOwner.reacq':
      '{from} 發給 {to} 一個新的 capability。它在到期前有效；到期後 {to} 必須重新取得。',
    'step.grantOwnerUndeny':
      '{from} 親自發給 {to} 一個新的 capability，等於撤回先前的撤銷：{to} 已移出拒絕名單。它在到期前有效；到期後 {to} 必須重新取得。',
    'step.grantCopy.indirect':
      '{from} 把自己的 capability 複製一份交給 {to}。副本與 {from} 共用同一個表項目，而擁有者對這次轉手毫無置喙餘地。',
    'step.grantCopy.key':
      '{from} 把自己的 capability 複製一份交給 {to}。副本帶著相同的鑰匙，而擁有者對這次轉手毫無置喙餘地。',
    'step.grantCopy.back':
      '{from} 把自己的 capability 複製一份交給 {to}。系統為副本加上反向指標，但擁有者對這次轉手毫無置喙餘地。',
    'step.grantCopy.reacq':
      '{from} 把自己的 capability 複製一份交給 {to}。副本和其他 capability 一樣會到期，而擁有者對這次轉手毫無置喙餘地。',
    'step.grantNoCap': '{from} 沒有可用的 capability，沒有東西可交出去。',
    'step.grantSelf': 'domain 不能授予自己。',
    'step.hasCap': '{to} 已經持有 capability，不需再加。',
    'step.useOk': '{dom} 出示它的 capability，存取成功。',
    'step.usePending':
      '{dom} 出示它的 capability，存取仍然成功：擁有者已經要求撤銷，但 {dom} 的 capability 還沒到期。這就是重新取得法的「延遲」。',
    'step.useStale': '{dom} 的 capability 已到期，重新取得之前存取會失敗。',
    'step.useStaleDenied':
      '{dom} 的 capability 已到期，而且 {dom} 在拒絕名單上：擁有者不會再發給它，所以存取失敗，重新取得也會被拒。',
    'step.useDead': '{dom} 的 capability 帶著舊鑰匙，與物件的主鑰匙不再相符：拒絕存取。',
    'step.useNone': '{dom} 沒有 capability：拒絕存取。',
    'step.tick':
      '時間經過，除了擁有者以外的 capability 都到期了。持有者現在必須向擁有者重新要一個，才能使用。',
    'step.tickNothing':
      '時間經過，但除了擁有者以外的 capability 都已到期（或從未發出），所以什麼都沒變。',
    'step.tickNoop': '時間經過。這種方法的 capability 不會到期，所以什麼都沒變。',
    'step.reacqOk':
      '{dom} 再向擁有者要一次並拿到新的 capability：擁有者的政策允許 {dom} 持有這項權利。',
    'step.reacqRefused':
      '{dom} 再向擁有者要一次，但它在拒絕名單上：要求被拒絕，capability 也消失了。撤銷終於生效。',
    'step.reacqNothing': '{dom} 沒有已到期、需要更新的 capability。',
    'step.reacqNA': '只有重新取得法的 capability 會到期。',
    'step.revokeReacq':
      '擁有者把 {target} 加入拒絕名單。目前什麼都沒變：現有的 capability 在到期前仍然有效。延遲，但很便宜——不必記錄副本在哪裡。',
    'step.revokeReacqAll':
      '擁有者把其他所有 domain 加入拒絕名單。目前什麼都沒變：現有的 capability 在到期前仍然有效。延遲，但很便宜——不必記錄副本在哪裡。',
    'step.revokeReacqIdle':
      '擁有者把 {target} 加入拒絕名單。{target} 目前沒有仍然有效的 capability，所以沒有東西要等它到期：擁有者只是不會再發給它。',
    'step.revokeReacqIdleAll':
      '擁有者把其他所有 domain 加入拒絕名單。它們目前都沒有仍然有效的 capability，所以沒有東西要等它到期：擁有者只是不會再發給它們。',
    'step.revokeReacqAgain': '{target} 已經在拒絕名單上，什麼都沒變。',
    'step.revokeReacqAgainAll': '其他所有 domain 都已經在拒絕名單上，什麼都沒變。',
    'step.revokeBack':
      '系統沿著物件的反向指標清單，找出並刪除 {target} 持有的所有 capability：失去的有 {lost}。立即而且具選擇性，代價是要為每一份副本維護一個指標；其他 domain 持有的副本（即使是 {target} 轉交出去的）仍然有效。',
    'step.revokeBackAll':
      '系統沿著物件的反向指標清單，找出並刪除除了擁有者以外的每一份 capability：失去的有 {lost}。立即生效，代價是要為每一份副本維護一個指標。',
    'step.revokeNone': '沒有東西可撤銷：在這種方法中 {target} 沒有持有 capability。',
    'step.revokeNoneAll': '沒有東西可撤銷：在這種方法中，沒有其他 domain 持有 capability。',
    'step.revokeIndirect':
      '系統刪除 {target} 的 capability 背後的表項目。所有經過這個項目的 capability 同時失效：失去的有 {lost}。立即，但選擇性只到項目為止——副本無法被區分。',
    'step.revokeIndirectAll':
      '系統刪除除了擁有者以外的所有表項目：{entries}。所有經過被刪除項目的 capability 同時失效：失去的有 {lost}。立即生效，而且完全不必碰 capability 本身。',
    'step.revokeKey':
      '擁有者替換物件的主鑰匙。所有蓋著舊鑰匙的 capability 立刻失效——不只是被撤銷者的：失去的有 {lost}。立即，但屬於全面撤銷：除非重新發放，否則沒有人能倖免。',
    'step.revokeKeyIdle':
      '擁有者替換物件的主鑰匙。{target} 並沒有可用的 capability，但只有一把主鑰匙時無法只針對某一方，所以所有蓋著舊鑰匙的 capability 仍然同時失效：失去的有 {lost}。立即，但屬於全面撤銷：除非重新發放，否則沒有人能倖免。',
    'step.revokeKeyOnly':
      '擁有者替換物件的主鑰匙。所有蓋著舊鑰匙的 capability 立刻失效；目前只有 {target} 持有，所以失去的有 {lost}。立即，但屬於全面撤銷：若還有其他 domain 持有 capability，也會一起失去。',
    'step.revokeKeyAll':
      '擁有者替換物件的主鑰匙。所有蓋著舊鑰匙的 capability 立刻失效：失去的有 {lost}。只有擁有者自己的 capability 改蓋上新鑰匙。立即，但屬於全面撤銷。',
    'step.revokeKeyNobody':
      '擁有者替換物件的主鑰匙。{target} 沒有可用的 capability，其他 domain 也沒有，所以這次沒有人失去存取；只有擁有者自己的 capability 改蓋上新鑰匙。',
    'step.revokeKeyIdleAll':
      '擁有者替換物件的主鑰匙。沒有其他 domain 持有可用的 capability，所以這次沒有人失去存取；只有擁有者自己的 capability 改蓋上新鑰匙。',
    'step.revokeOwner': '在這個示範中，擁有者不能撤銷自己。',
    'method.label': '撤銷方法',
    'method.reacq': '重新取得',
    'method.back': '反向指標',
    'method.indirect': '間接參照',
    'method.key': '鑰匙',
    'method.reacq.desc':
      'capability 會定期到期；持有者必須重新取得，擁有者只要不再發給被撤銷的 domain 即可。延遲，選擇性依政策而定。',
    'method.back.desc':
      '每個物件保存一份指向它所有 capability 的指標清單，系統就能找出並刪除它們。立即，具選擇性，但簿記成本高。',
    'method.indirect.desc':
      'capability 指向全域表中的一個項目，該項目再指向物件。刪除項目就撤銷所有經過它的 capability。立即；選擇性只能到項目為止。',
    'method.key.desc':
      '每個 capability 帶有一把鑰匙，必須與物件的主鑰匙相符。替換主鑰匙就撤銷所有已發出的 capability。立即，屬於全面撤銷。',
    'col.holders': 'Domain 與它們的 capability',
    'dom.owner': '擁有者',
    'status.none': '沒有 capability',
    'status.valid': '有效',
    'status.pending': '有效——撤銷尚未生效',
    'status.stale': '已到期——必須重新取得',
    'status.staleDenied': '已到期——不會再發',
    'status.dead': '失效——舊鑰匙',
    'info.group': '項目 #{group}',
    'info.key': '鑰匙 {key}',
    'info.master': '物件的主鑰匙：{key}',
    'info.denied': '拒絕名單：{list}',
    'act.who': 'Domain',
    'act.to': '對象／目標',
    'act.all': '全部',
    'act.grant': '授予',
    'act.use': '使用',
    'act.revoke': '撤銷',
    'act.tick': '時間經過',
    'act.reacquire': '重新取得',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
