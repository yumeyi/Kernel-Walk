import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.none':
      'We append one block to a file. Three on-disk structures must change: the inode (new size and block pointer), the free-space bitmap (mark the block used) and the data block itself. Without a journal each is written in place.',
    'init.journal':
      'The same append, but with a write-ahead journal: first describe the whole update in the log, commit it with one record, and only then copy it to the home locations (the checkpoint). This full journal logs the data block too, like ext4’s (now deprecated) data=journal.',
    'init.ordered':
      'Ordered mode (ext4’s default data=ordered): only the inode and the bitmap go through the journal. The rule is to write the data block to its home location first, before the transaction that points at it commits.',
    'init.writeback':
      'Writeback mode (ext4’s data=writeback): only the inode and the bitmap go through the journal, and nothing orders the data block. Here the flusher writes it after the commit and checkpoint, which is allowed.',
    'step.w.inode': 'Write the new inode to its home location.',
    'step.w.bitmap': 'Write the updated bitmap: the new block is now marked used.',
    'step.w.data': 'Write the data block.',
    'step.j.begin': 'Journal: write the transaction-begin record.',
    'step.j.inode': 'Journal: write a copy of the new inode into the log.',
    'step.j.bitmap': 'Journal: write a copy of the new bitmap into the log.',
    'step.j.data': 'Journal: write a copy of the data block into the log.',
    'step.j.commit':
      'Journal: after a barrier, write the commit record in a single block write. From now on the transaction is guaranteed to survive a crash.',
    'step.o.data':
      'Ordered: write the data block to its home location first. Nothing points at it yet (the bitmap still calls it free), so a crash now is harmless.',
    'step.wb.data':
      'Writeback: the flusher writes the data block to its home location only now. Until this step the inode already pointed at a block holding old contents.',
    'step.c.inode': 'Checkpoint: copy the inode to its home location.',
    'step.c.bitmap': 'Checkpoint: copy the bitmap to its home location.',
    'step.c.data': 'Checkpoint: copy the data block to its home location.',
    'step.j.free': 'The transaction is fully checkpointed, so its space in the log is released.',
    'step.crash':
      'CRASH after {crash} of {total} steps. Memory is gone; only what reached the disk remains.',
    'fsck.scan':
      'Recovery without a journal: fsck must scan the whole disk ({blocks} blocks) — every inode and the bitmap — to find inconsistencies. This takes time proportional to the disk size.',
    'fsck.dangling':
      'fsck finds an inode pointing at a block the bitmap calls free. It marks the block used. The structures agree now, but the block still holds stale data.',
    'fsck.leak': 'fsck finds a block marked used that no inode owns (a leak) and frees it.',
    'fsck.garbage':
      'Inode and bitmap agree, so fsck sees nothing wrong. It cannot know the data block was never written: the file now contains garbage.',
    'fsck.clean': 'fsck finds the metadata consistent (the crash only lost the update).',
    'rec.scan': 'Recovery with a journal: read only the log ({n} records), not the whole disk.',
    'rec.scan.one': 'Recovery with a journal: read only the log (1 record), not the whole disk.',
    'rec.replay':
      'A commit record exists, so the transaction is complete: replay (redo) it to the home locations. Replaying is idempotent, so it is safe even if the checkpoint had partly finished.',
    'rec.replayOrdered':
      'A commit record exists: replay the logged inode and bitmap to their home locations. The data block was not logged, but ordered mode wrote it before the commit, so it is already there.',
    'rec.replayWriteback':
      'A commit record exists: replay the logged inode and bitmap to their home locations. The data block was not logged and had not reached the disk, so replay cannot write it.',
    'rec.replayWritebackOk':
      'A commit record exists: replay the logged inode and bitmap to their home locations. The data block was not logged, but this time the flusher had already written it.',
    'rec.discard':
      'No commit record: the transaction never became durable, so discard it. The file system is exactly as before the append.',
    'end.complete':
      'No crash: all updates reached the disk. The file system is consistent and the file has its new block.',
    'end.new': 'Result: consistent, and the append survived.',
    'end.old':
      'Result: consistent, as if the append never happened (the update is lost, the file system is not damaged).',
    'end.dangling':
      'Result: INCONSISTENT — the inode owns a block that the bitmap says is free, so another file could be given the same block.',
    'end.leak': 'Result: a leaked block (marked used, owned by nobody).',
    'end.garbage':
      'Result: metadata is consistent but the file contains garbage — a problem no metadata scan can detect.',
    'end.garbageWriteback':
      'Result: the journal made the metadata consistent, but the new inode points at a block whose data was never written: the file shows whatever the block held before, perhaps another file’s old data. Ordered mode prevents this by writing the data before the commit.',
    'end.garbageAfterFsck':
      'Result: fsck fixed the dangling pointer by marking the block used, but the data never reached the disk, so the file now contains garbage — the structural problem became one no metadata scan can detect.',
    'mode.label': 'Protection',
    'mode.none': 'None + fsck',
    'mode.journal': 'Full journal',
    'mode.ordered': 'Ordered',
    'mode.writeback': 'Writeback',
    'in.crash': 'Crash after step',
    'in.crashHint': '0 = before anything is written; maximum = no crash.',
    'preset.label': 'Scenarios',
    'home.title': 'Home locations',
    'home.inode': 'Inode',
    'home.bitmap': 'Bitmap',
    'home.data': 'Data block',
    'home.old': 'old',
    'home.new': 'new',
    'log.title': 'Journal',
    'log.empty': 'empty',
    'log.begin': 'TxBegin',
    'log.inode': 'inode',
    'log.bitmap': 'bitmap',
    'log.data': 'data',
    'log.commit': 'TxEnd (commit)',
    'verdict.title': 'State of the disk',
    'verdict.old': 'consistent (old)',
    'verdict.new': 'consistent (new)',
    'verdict.dangling': 'inconsistent: inode points to a “free” block',
    'verdict.leak': 'leaked block',
    'verdict.garbage': 'file holds garbage',
    'verdict.redoable': 'only temporarily: the committed transaction in the log can redo it',
    'verdict.redoMeta':
      'the committed log can redo the inode and bitmap, but not the data block, which it never held',
    'cost.title': 'Recovery reads',
    'cost.none': 'not needed yet',
    'cost.blocks': '{n} blocks',
    'cost.blocks.one': '1 block',
    'panel.compare': 'fsck vs journal',
    'cmp.aspect': 'Aspect',
    'cmp.fsck': 'fsck',
    'cmp.journal': 'Journal',
    'cmp.time': 'Recovery time',
    'cmp.time.f': 'proportional to disk size (minutes to hours)',
    'cmp.time.j': 'proportional to the log size (seconds)',
    'cmp.guarantee': 'Guarantee',
    'cmp.guarantee.f':
      'metadata made consistent again, but updates can be lost and file data may be garbage',
    'cmp.guarantee.j':
      'each metadata update is all-or-nothing; file data too only in full-journal mode (see the next row)',
    'cmp.data': 'File data after a crash',
    'cmp.data.f': 'may be garbage, and fsck cannot tell',
    'cmp.data.j':
      'full journal and ordered: never garbage; writeback: a committed file may show a block’s old contents',
    'cmp.cost': 'Normal-operation cost',
    'cmp.cost.f': 'none',
    'cmp.cost.j': 'writes go to the log first (cheaper if only metadata is journaled)',
  },
  'zh-TW': {
    'init.none':
      '我們在檔案後面附加一個區塊。磁碟上有三個結構必須改變：inode（新的大小與區塊指標）、空閒空間 bitmap（把區塊標為已使用）與資料區塊本身。沒有日誌時，每一個都直接就地寫入。',
    'init.journal':
      '同樣的附加操作，但使用預寫式日誌：先把整個更新描述在日誌裡，用一筆記錄提交，之後才複製到原本的位置（檢查點）。這種完整日誌連資料區塊也記錄，就像 ext4 的 data=journal（已棄用）。',
    'init.ordered':
      '有序模式（ordered，ext4 預設的 data=ordered）：只有 inode 與 bitmap 經過日誌。規則是先把資料區塊寫到原本的位置，指向它的交易才能提交。',
    'init.writeback':
      '寫回模式（writeback，ext4 的 data=writeback）：只有 inode 與 bitmap 經過日誌，資料區塊的寫入不受任何順序約束。這裡由 flusher 在提交與檢查點之後才寫入資料，這是允許的。',
    'step.w.inode': '把新的 inode 寫到它原本的位置。',
    'step.w.bitmap': '寫入更新後的 bitmap：新區塊現在被標為已使用。',
    'step.w.data': '寫入資料區塊。',
    'step.j.begin': '日誌：寫入交易開始記錄。',
    'step.j.inode': '日誌：把新 inode 的副本寫進日誌。',
    'step.j.bitmap': '日誌：把新 bitmap 的副本寫進日誌。',
    'step.j.data': '日誌：把資料區塊的副本寫進日誌。',
    'step.j.commit':
      '日誌：經過屏障之後，用一次區塊寫入寫下提交記錄。從這一刻起，這筆交易保證能撐過當機。',
    'step.o.data':
      '有序模式：先把資料區塊寫到原本的位置。目前還沒有東西指向它（bitmap 仍說它是空閒的），所以這時當機也無害。',
    'step.wb.data':
      '寫回模式：flusher 直到現在才把資料區塊寫到原本的位置。在這一步之前，inode 早已指向一個還是舊內容的區塊。',
    'step.c.inode': '檢查點：把 inode 複製到原本的位置。',
    'step.c.bitmap': '檢查點：把 bitmap 複製到原本的位置。',
    'step.c.data': '檢查點：把資料區塊複製到原本的位置。',
    'step.j.free': '交易已完整完成檢查點，所以釋放它在日誌中占用的空間。',
    'step.crash':
      '當機！在 {total} 個步驟中完成 {crash} 個之後。記憶體消失了，只有已寫到磁碟的東西留下來。',
    'fsck.scan':
      '沒有日誌的復原：fsck 必須掃描整個磁碟（{blocks} 個區塊），檢查每個 inode 與 bitmap，才能找出不一致。所需時間與磁碟大小成正比。',
    'fsck.dangling':
      'fsck 發現有 inode 指向 bitmap 認為是空閒的區塊，於是把該區塊標為已使用。結構現在一致了，但那個區塊裡仍是舊資料。',
    'fsck.leak': 'fsck 發現有區塊被標為已使用、卻沒有任何 inode 擁有它（洩漏），於是把它釋放。',
    'fsck.garbage':
      'Inode 與 bitmap 互相一致，fsck 看不出任何問題。它無從得知資料區塊從未被寫入：檔案現在含有垃圾資料。',
    'fsck.clean': 'fsck 發現 metadata 是一致的（當機只是讓這次更新消失了）。',
    'rec.scan': '有日誌的復原：只讀日誌（{n} 筆記錄），不必讀整個磁碟。',
    'rec.replay':
      '有提交記錄，代表交易是完整的：把它重做（redo）到原本的位置。重做是冪等的，所以即使檢查點已經做了一部分也安全。',
    'rec.replayOrdered':
      '有提交記錄：把日誌中的 inode 與 bitmap 重做到原本的位置。資料區塊沒有記在日誌裡，但有序模式在提交前就寫好了，所以它已經在那裡。',
    'rec.replayWriteback':
      '有提交記錄：把日誌中的 inode 與 bitmap 重做到原本的位置。資料區塊沒有記在日誌裡，也還沒寫到磁碟，所以重做無法寫入它。',
    'rec.replayWritebackOk':
      '有提交記錄：把日誌中的 inode 與 bitmap 重做到原本的位置。資料區塊沒有記在日誌裡，但這次 flusher 已經先寫好了。',
    'rec.discard': '沒有提交記錄：這筆交易從未成為耐久的，所以丟棄它。檔案系統與附加之前完全一樣。',
    'end.complete': '沒有當機：所有更新都已到達磁碟。檔案系統一致，檔案也有了新的區塊。',
    'end.new': '結果：一致，而且這次附加保留下來了。',
    'end.old': '結果：一致，就像附加從未發生（更新遺失了，但檔案系統沒有受損）。',
    'end.dangling':
      '結果：不一致！inode 擁有一個 bitmap 說是空閒的區塊，所以別的檔案可能被配置到同一個區塊。',
    'end.leak': '結果：有一個洩漏的區塊（標為已使用，卻沒有人擁有）。',
    'end.garbage':
      '結果：metadata 一致，但檔案含有垃圾資料，這是任何 metadata 掃描都偵測不到的問題。',
    'end.garbageWriteback':
      '結果：日誌讓 metadata 恢復一致，但新的 inode 指向一個資料從未寫入的區塊：檔案顯示的是這個區塊原本的內容，可能是別的檔案的舊資料。有序模式在提交前先寫資料，就能避免這種情形。',
    'end.garbageAfterFsck':
      '結果：fsck 把區塊標為已用，修好了懸空指標；但資料從未寫到磁碟，所以檔案現在含有垃圾資料。結構上的問題變成了任何 metadata 掃描都偵測不到的問題。',
    'mode.label': '保護方式',
    'mode.none': '沒有保護 + fsck',
    'mode.journal': '完整日誌',
    'mode.ordered': '有序（ordered）',
    'mode.writeback': '寫回（writeback）',
    'in.crash': '在第幾步之後當機',
    'in.crashHint': '0 = 什麼都還沒寫；最大值 = 不當機。',
    'preset.label': '情境',
    'home.title': '原本的位置',
    'home.inode': 'Inode',
    'home.bitmap': 'Bitmap',
    'home.data': '資料區塊',
    'home.old': '舊',
    'home.new': '新',
    'log.title': '日誌',
    'log.empty': '空',
    'log.begin': 'TxBegin',
    'log.inode': 'inode',
    'log.bitmap': 'Bitmap',
    'log.data': '資料',
    'log.commit': 'TxEnd（提交）',
    'verdict.title': '磁碟狀態',
    'verdict.old': '一致（舊）',
    'verdict.new': '一致（新）',
    'verdict.dangling': '不一致：inode 指向「空閒」的區塊',
    'verdict.leak': '區塊洩漏',
    'verdict.garbage': '檔案含有垃圾資料',
    'verdict.redoable': '只是暫時的：日誌中已提交的交易可以重做',
    'verdict.redoMeta': '已提交的日誌可以重做 inode 與 bitmap，但無法重做它從未記錄的資料區塊',
    'cost.title': '復原時讀取的區塊',
    'cost.none': '尚不需要',
    'cost.blocks': '{n} 個區塊',
    'panel.compare': 'fsck 與日誌',
    'cmp.aspect': '項目',
    'cmp.fsck': 'fsck',
    'cmp.journal': '日誌',
    'cmp.time': '復原時間',
    'cmp.time.f': '與磁碟大小成正比（數分鐘到數小時）',
    'cmp.time.j': '與日誌大小成正比（數秒）',
    'cmp.guarantee': '保證',
    'cmp.guarantee.f': 'metadata 會恢復一致，但更新可能遺失、檔案資料可能是垃圾',
    'cmp.guarantee.j':
      '每次 metadata 更新都是全有或全無；只有完整日誌模式連檔案資料也是（見下一列）',
    'cmp.data': '當機後的檔案資料',
    'cmp.data.f': '可能是垃圾資料，而且 fsck 看不出來',
    'cmp.data.j': '完整日誌與有序模式：不會是垃圾；寫回模式：已提交的檔案可能顯示區塊的舊內容',
    'cmp.cost': '正常運作時的成本',
    'cmp.cost.f': '無',
    'cmp.cost.j': '寫入要先寫到日誌（只對 metadata 做日誌時比較便宜）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
