import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'The host has 8192 MB of RAM and room for four VMs, each configured with 3072 MB. The host promises memory but backs only what a guest actually touches — so the promises can add up to more than the host owns.',
    'step.start':
      'VM {vm} starts with a promise of {size} MB and a 512 MB working set. Promised memory in total is now {ratio} % of the host’s RAM; actually used on the host: {used} MB.',
    'step.stop':
      'VM {vm} stops and all its memory returns to the host. Host memory in use: {used} MB.',
    'step.demandUp':
      'VM {vm}’s working set grows to {demand} MB; the host backs the newly touched pages. Backed memory for this VM is now {touched} MB; the host uses {used} MB in total.',
    'step.demandUpReuse':
      'VM {vm}’s working set grows to {demand} MB, but the guest reuses pages the host already backs: backed memory for this VM stays {touched} MB and host use is unchanged ({used} MB).',
    'step.demandSwap':
      'VM {vm}’s working set grows to {demand} MB, but the balloon leaves the guest only {avail} MB. The host backs {touched} MB for this VM and the guest swaps the other {gswap} MB itself; the host uses {used} MB in total.',
    'step.demandDown':
      'VM {vm}’s working set shrinks to {demand} MB, but the host still backs {touched} MB: the guest freed those pages internally and the host cannot tell. This is why idle VMs keep holding memory. Host memory in use: {used} MB.',
    'step.demandDownSwap':
      'VM {vm}’s working set shrinks to {demand} MB, but the balloon still leaves the guest only {avail} MB: the host backs {touched} MB and the guest now swaps the other {gswap} MB itself. No freed page is left backed. Host memory in use: {used} MB.',
    'step.demandDownFit':
      'VM {vm}’s working set shrinks to {demand} MB, exactly what the balloon leaves the guest: the host backs {touched} MB and the guest no longer needs to swap. Host memory in use: {used} MB.',
    'step.balloonUp':
      'The balloon driver in VM {vm} grabs pages inside the guest (balloon = {balloon} MB), and the host takes back the backing of any of them it was providing. The guest can still use {avail} MB, at least its working set, so it does not suffer. Host memory in use: {used} MB.',
    'step.balloonSwap':
      'VM {vm}’s balloon is now {balloon} MB, leaving the guest {avail} MB — less than its working set. The guest has to swap {gswap} MB of it itself. That is still better than the host swapping blindly, but it is slower for this VM.',
    'step.balloonDown':
      'VM {vm}’s balloon deflates to {balloon} MB: the guest gets memory back. Host memory in use: {used} MB (the simulator counts the returned pages as backed again at once; a real host backs them only when the guest touches them).',
    'step.balloonDownNoBacking':
      'VM {vm}’s balloon deflates to {balloon} MB: the guest can use {avail} MB again. The pages handed back are memory the guest never used, so nothing new is backed and host memory in use stays {used} MB.',
    'step.balloonDownSwap':
      'VM {vm}’s balloon deflates to {balloon} MB, giving the guest {avail} MB — still less than its working set, so the guest still has to swap {gswap} MB itself. Host memory in use: {used} MB (returned pages are counted as backed at once).',
    'step.ksmOn':
      'KSM scans memory and merges pages with identical contents (the same OS image, zero pages) into single copy-on-write host pages. Saved: {saved} MB. Host memory in use: {used} MB.',
    'step.ksmOnAlone':
      'KSM is switched on, but fewer than two VMs are running: this simulation merges only identical pages across different VMs, so nothing is saved yet. Host memory in use: {used} MB.',
    'step.ksmOff':
      'KSM is switched off: shared pages are copied back. Host memory in use: {used} MB.',
    'step.cow':
      'VM {vm} writes to merged pages. A write to a shared page makes a private copy (copy-on-write), so {mb} MB of the saving is lost. Host memory in use: {used} MB.',
    'step.cowNoLoss':
      'VM {vm} writes to merged pages and gets private copies (copy-on-write). The other VMs had already copied those pages for themselves, so this was the only copy left and the saving does not change. Host memory in use: {used} MB.',
    'step.hostSwapStarts':
      'The host’s RAM is now full: it starts swapping {swap} MB of guest memory to disk, blindly.',
    'step.hostSwapStops': 'The host no longer swaps: everything fits in its RAM again.',
    'step.hostSwapNow': 'The host now swaps {swap} MB.',
    'step.noop': 'Nothing changes.',
    'step.badvm': 'There is no such VM.',
    'step.running': 'VM {vm} is already running.',
    'step.stopped': 'VM {vm} is not running.',
    'step.limit':
      'VM {vm} cannot go further in that direction (limits: working set 256–3072 MB, balloon below the configured size).',
    'step.nocow':
      'Nothing to un-share: turn KSM on and pick a running VM that still has merged pages.',
    'col.host': 'Host memory',
    'col.vms': 'Virtual machines',
    'host.label': '{used} of {total} MB of RAM in use',
    'host.promised': 'Promised to VMs: {promised} MB ({ratio} % of the host)',
    'host.saved': 'Saved by KSM: {saved} MB',
    'host.swap':
      'Host is swapping {swap} MB — every guest is slowed down, and nobody chose which pages to evict.',
    'host.ok': 'No host swapping.',
    'vm.title': 'VM {n}',
    'vm.stopped': 'stopped',
    'vm.detail': 'working set {demand} MB · backed {touched} MB · balloon {balloon} MB',
    'vm.gswap': 'guest swaps {n} MB',
    'act.vm': 'VM',
    'act.start': 'Start',
    'act.stop': 'Stop',
    'act.demandUp': 'Working set +256',
    'act.demandDown': 'Working set −256',
    'act.balloonUp': 'Balloon +256',
    'act.balloonDown': 'Balloon −256',
    'act.ksmOn': 'KSM on',
    'act.ksmOff': 'KSM off',
    'act.cow': 'Guest writes shared page',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init':
      '主機有 8192 MB 的 RAM，可容納四台 VM，每台都被設定為 3072 MB。主機承諾了記憶體，卻只為客體實際碰過的部分配置實體記憶體——所以承諾的總和可以超過主機擁有的量。',
    'step.start':
      'VM {vm} 啟動，被承諾 {size} MB，工作集為 512 MB。承諾的總量現在是主機 RAM 的 {ratio} %；主機上實際使用：{used} MB。',
    'step.stop': 'VM {vm} 停止，它的所有記憶體都還給主機。主機使用中的記憶體：{used} MB。',
    'step.demandUp':
      'VM {vm} 的工作集成長到 {demand} MB；主機為新碰到的 page 配置實體記憶體。這台 VM 已配置的實體記憶體現在是 {touched} MB；主機總共使用 {used} MB。',
    'step.demandUpReuse':
      'VM {vm} 的工作集成長到 {demand} MB，但客體重新使用主機早已配置的 page：這台 VM 已配置的量仍是 {touched} MB，主機用量不變（{used} MB）。',
    'step.demandSwap':
      'VM {vm} 的工作集成長到 {demand} MB，但 balloon 只留給客體 {avail} MB。主機為這台 VM 配置了 {touched} MB，其餘 {gswap} MB 由客體自己交換；主機總共使用 {used} MB。',
    'step.demandDown':
      'VM {vm} 的工作集縮小到 {demand} MB，但主機仍然為它保留 {touched} MB：客體在內部釋放了那些 page，主機卻看不出來。這就是為什麼閒置的 VM 仍占著記憶體。主機使用中的記憶體：{used} MB。',
    'step.demandDownSwap':
      'VM {vm} 的工作集縮小到 {demand} MB，但 balloon 仍只留給客體 {avail} MB：主機配置了 {touched} MB，其餘 {gswap} MB 現在由客體自己交換。沒有已釋放、主機卻仍保留實體記憶體的 page。主機使用中的記憶體：{used} MB。',
    'step.demandDownFit':
      'VM {vm} 的工作集縮小到 {demand} MB，正好等於 balloon 留給客體的量：主機配置了 {touched} MB，客體不必再交換。主機使用中的記憶體：{used} MB。',
    'step.balloonUp':
      'VM {vm} 中的 balloon 驅動程式在客體內抓取 page（balloon = {balloon} MB），主機收回其中原本有配置實體記憶體的部分。客體仍可使用 {avail} MB，至少有工作集那麼多，所以不受影響。主機使用中的記憶體：{used} MB。',
    'step.balloonSwap':
      'VM {vm} 的 balloon 現在是 {balloon} MB，客體只剩 {avail} MB——比它的工作集小。客體必須自己交換其中 {gswap} MB。這仍比主機盲目地交換好，但對這台 VM 來說比較慢。',
    'step.balloonDown':
      'VM {vm} 的 balloon 縮小到 {balloon} MB：客體拿回了記憶體。主機使用中的記憶體：{used} MB（模擬器把還回的 page 立刻算成已配置；真實的主機要等客體碰到時才配置）。',
    'step.balloonDownNoBacking':
      'VM {vm} 的 balloon 縮小到 {balloon} MB：客體又可使用 {avail} MB。還回的是客體從未用過的記憶體，所以沒有新增配置，主機使用中的記憶體仍是 {used} MB。',
    'step.balloonDownSwap':
      'VM {vm} 的 balloon 縮小到 {balloon} MB，客體可用 {avail} MB——仍比工作集小，所以客體仍需自己交換 {gswap} MB。主機使用中的記憶體：{used} MB（還回的 page 立刻算成已配置）。',
    'step.ksmOn':
      'KSM 掃描記憶體，把內容相同的 page（相同的作業系統映像、全零 page）合併成單一份寫入時複製的主機 page。節省：{saved} MB。主機使用中的記憶體：{used} MB。',
    'step.ksmOnAlone':
      'KSM 已開啟，但執行中的 VM 不到兩台：本模擬只合併不同 VM 之間內容相同的 page，所以還沒有節省。主機使用中的記憶體：{used} MB。',
    'step.ksmOff': 'KSM 關閉：共用的 page 被複製回去。主機使用中的記憶體：{used} MB。',
    'step.cow':
      'VM {vm} 寫入已合併的 page。對 shared page 的寫入會產生私有副本（寫入時複製），所以節省的量少了 {mb} MB。主機使用中的記憶體：{used} MB。',
    'step.cowNoLoss':
      'VM {vm} 寫入已合併的 page，得到私有副本（寫入時複製）。其他 VM 早已各自複製出這些 page，這原本就是僅剩的一份，所以節省的量沒有改變。主機使用中的記憶體：{used} MB。',
    'step.hostSwapStarts':
      '主機的 RAM 已經用滿：主機開始把 {swap} MB 的客體記憶體交換到磁碟，而且是盲目地交換。',
    'step.hostSwapStops': '主機不再交換：所有內容又放得進它的 RAM。',
    'step.hostSwapNow': '主機現在交換 {swap} MB。',
    'step.noop': '什麼都沒有改變。',
    'step.badvm': '沒有這台 VM。',
    'step.running': 'VM {vm} 已經在執行。',
    'step.stopped': 'VM {vm} 沒有在執行。',
    'step.limit':
      'VM {vm} 在那個方向上已經到極限（上限：工作集 256–3072 MB，balloon 要小於設定的大小）。',
    'step.nocow': '沒有可取消共用的東西：請先開啟 KSM，並選一台仍有合併 page 的執行中 VM。',
    'col.host': '主機記憶體',
    'col.vms': '虛擬機器',
    'host.label': 'RAM 使用 {used} / {total} MB',
    'host.promised': '承諾給 VM 的量：{promised} MB（主機的 {ratio} %）',
    'host.saved': 'KSM 節省：{saved} MB',
    'host.swap': '主機正在交換 {swap} MB——每個客體都被拖慢，而且沒有人選擇該逐出哪些 page。',
    'host.ok': '主機沒有在交換。',
    'vm.title': 'VM {n}',
    'vm.stopped': '已停止',
    'vm.detail': '工作集 {demand} MB · 已配置 {touched} MB · balloon {balloon} MB',
    'vm.gswap': '客體交換 {n} MB',
    'act.vm': 'VM',
    'act.start': '啟動',
    'act.stop': '停止',
    'act.demandUp': '工作集 +256',
    'act.demandDown': '工作集 −256',
    'act.balloonUp': 'Balloon +256',
    'act.balloonDown': 'Balloon −256',
    'act.ksmOn': '開啟 KSM',
    'act.ksmOff': '關閉 KSM',
    'act.cow': '客體寫入 shared page',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
