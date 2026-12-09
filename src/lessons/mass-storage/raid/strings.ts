import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      '{level} on {n} disks, {stripes} stripes, {blocks} logical blocks (small numbers 0–15 so parity is easy to check). Each column is a disk; each row is a stripe.',
    'step.done': 'No more operations.',
    'step.readReq': 'Read logical block {lbn}: it lives on disk {d} in stripe {st}.',
    'step.readOk': 'Disk {d} is healthy: one read returns {v}.',
    'step.readMirror':
      'The disk holding block {lbn} has failed, but its mirror has the same data: {r} read returns {v}.',
    'step.readDegraded':
      'The disk holding block {lbn} has failed. The block is reconstructed from the other {r} blocks of the stripe (XOR of the survivors, plus Q if needed): it is {v}. Degraded reads cost more I/O.',
    'step.readLost':
      'Block {lbn} cannot be reconstructed: too many disks have failed. The data is lost.',
    'step.writeReq': 'Write {v} to logical block {lbn} (disk {d}, stripe {st}).',
    'step.write0':
      'RAID 0 writes the single block to disk {d}. One I/O, but there is no redundancy.',
    'step.writeMirror':
      'The block is written to every healthy copy (writes: {w}). Mirrors need no reads for a write.',
    'step.writeLost':
      'Block {lbn} cannot be written safely: every copy of it is gone, or its stripe can no longer be kept consistent. The write is refused.',
    'step.rmwRead':
      'Small write, read-modify-write: read the old data ({old}) and the old parity (reads: {r}). The parity needs the old values because the other data blocks are not read.',
    'step.rmwCompute':
      'New parity = old parity XOR old data XOR new data = {oldP} XOR {old} XOR {v} = {p}.',
    'step.rmwCompute6':
      'P is updated the same way (old P {oldP}, new P = {p}); Q is updated with the Galois-field weights of this column. Q is why RAID 6 needs one more read and one more write.',
    'step.rmwCompute6Q':
      'The P parity disk has failed, so only Q is updated using the Galois-field weight of this column (old Q {oldQ}, old data {old}, new data {v} → new Q = {q}).',
    'step.rmwWrite':
      'Write the new data and the new parity (writes: {w}). In total {total} I/Os for one small write: this is the small-write penalty of parity RAID.',
    'step.degRead':
      'The disk that holds this block has failed. To keep the parity correct, the surviving blocks needed for the stripe are read (reads: {r}).',
    'step.degCompute':
      'New parity computed from the new data {v} and the surviving blocks: P = {p}.',
    'step.degWrite':
      'Write the blocks that are still on healthy disks (writes: {w}). If the target disk is the failed one, the new value lives only in the parity until the disk is rebuilt.',
    'step.fail': 'Disk {d} fails. The array is degraded: it keeps working, using redundancy.',
    'step.failLost': 'Disk {d} fails and this array cannot reconstruct everything: data is lost.',
    'step.alreadyFailed': 'Disk {d} has already failed.',
    'step.notFailed': 'Disk {d} has not failed, so there is nothing to replace.',
    'step.replace': 'Disk {d} is replaced by a blank disk. Every stripe now has to be rebuilt.',
    'step.rebuildDone':
      'Disk {d} is rebuilt: every stripe has its block again, so the array has its full redundancy back.',
    'step.rebuildDoneLost':
      'Disk {d} is rebuilt: its mirror pair has both copies again. Another pair has lost both of its copies, so that pair’s data stays lost.',
    'step.rebuildDoneDegraded':
      'Disk {d} is rebuilt: every stripe has its block on it again. Disk {f} is still failed, so the array is still degraded; replace it to get the full redundancy back.',
    'step.rebuildDoneDegradedMany':
      'Disk {d} is rebuilt: every stripe has its block on it again. Disks {f} are still failed, so the array is still degraded; replace them to get the full redundancy back.',
    'step.rebuildXor':
      'Stripe {st}: read the {r} blocks needed and reconstruct the missing one (XOR of the others; RAID 6 uses P and, when two blocks are missing, Q as well): {v}. One write puts it on the new disk.',
    'step.rebuildCopy':
      'Stripe {st}: copy the mirror partner’s block ({v}) to the new disk: {r} read, 1 write.',
    'step.rebuildLost':
      'Stripe {st} cannot be rebuilt: the surviving blocks are not enough. The data is lost.',
    'step.dataOnly':
      'Every parity block of this stripe is on a failed disk, so only the data block is written: 1 I/O. The parity is recomputed when the failed disks are rebuilt.',
    'step.degCompute6Q':
      'The P parity disk has failed too, so only Q is recomputed from the new data {v} and the surviving blocks, using the Galois-field weights (Q = {q}).',
    'step.degCompute6':
      'New parity from the new data {v} and the surviving blocks: P = {p}, and Q is recomputed the same way from the weighted blocks (Q = {q}).',
    legend:
      'solid blue outline: being read · dashed outline: being written · shaded cells: parity · red column: failed disk',
    'level.group': 'RAID level',
    'level.raid0': 'RAID 0',
    'level.raid1': 'RAID 1',
    'level.raid5': 'RAID 5',
    'level.raid6': 'RAID 6',
    'level.raid10': 'RAID 10',
    'preset.label': 'Examples',
    'in.disks': 'Number of disks',
    'in.ops':
      'Operations (max {max}): w5=9 writes 9 to block 5, r3 reads, f2 fails disk 2, rb2 replaces and rebuilds disk 2',
    'in.apply': 'Apply',
    'in.clamped':
      'Some operations do not fit this array (a block, disk or value out of range): the simulation uses the nearest valid one.',
    'disk.label': 'Disk {d}',
    'disk.failed': 'FAILED',
    'disk.blank': 'unavailable',
    'cell.dash': '—',
    'cell.data': 'data',
    'cell.P': 'P',
    'cell.Q': 'Q',
    'stripe.label': 'Stripe {s}',
    'cell.label': 'Disk {d}, stripe {s}: {kind}{lbn} = {v}',
    'cell.short': 'B{lbn}',
    'array.status.ok': 'Healthy',
    'array.status.degraded': 'Degraded (still working)',
    'array.status.rebuilding': 'Rebuilding disk {d} (still vulnerable until done)',
    'array.status.lost': 'DATA LOST',
    'st.reads': 'Disk reads',
    'st.writes': 'Disk writes',
    'st.last': 'This step: reads {r}, writes {w}',
    'st.capacity': 'Usable capacity',
    'st.tolerance': 'Failures survived (guaranteed)',
    'st.small': 'I/Os per small write',
    'diagram.label': 'Disks as columns and stripes as rows, with data and parity blocks.',
  },
  'zh-TW': {
    'step.start':
      '{level}，{n} 顆磁碟、{stripes} 個條帶、{blocks} 個邏輯區塊（用 0–15 的小數字，方便驗算同位檢查）。每一欄是一顆磁碟，每一列是一個條帶。',
    'step.done': '沒有更多操作了。',
    'step.readReq': '讀取邏輯區塊 {lbn}：它在磁碟 {d} 的條帶 {st}。',
    'step.readOk': '磁碟 {d} 正常：一次讀取就得到 {v}。',
    'step.readMirror': '存放區塊 {lbn} 的磁碟已故障，但它的鏡像有相同的資料：讀 {r} 次就得到 {v}。',
    'step.readDegraded':
      '存放區塊 {lbn} 的磁碟已故障。這個區塊由同一條帶的其他 {r} 個區塊重建（倖存者的 XOR，必要時再加上 Q）：結果是 {v}。降級狀態下的讀取要花更多 I/O。',
    'step.readLost': '區塊 {lbn} 無法重建：故障的磁碟太多了。資料已經遺失。',
    'step.writeReq': '把 {v} 寫入邏輯區塊 {lbn}（磁碟 {d}、條帶 {st}）。',
    'step.write0': 'RAID 0 只把這個區塊寫到磁碟 {d}。只要一次 I/O，但沒有任何備援。',
    'step.writeMirror': '區塊寫到每一份正常的副本：{w} 次寫入。鏡像寫入不需要先讀。',
    'step.writeLost':
      '區塊 {lbn} 無法安全寫入：它的每一份副本都已遺失，或它的條帶已無法保持一致。拒絕這次寫入。',
    'step.rmwRead':
      '小型寫入，讀取—修改—寫入：讀出舊資料（{old}）與舊的同位檢查區塊：共 {r} 次讀取。因為不讀其他資料區塊，所以同位檢查要用到舊值。',
    'step.rmwCompute':
      '新同位檢查 = 舊同位檢查 XOR 舊資料 XOR 新資料 = {oldP} XOR {old} XOR {v} = {p}。',
    'step.rmwCompute6':
      'P 的更新方式相同（舊 P {oldP}，新的 P = {p}）；Q 則用這一欄的伽羅瓦體（Galois field）權重更新。RAID 6 就是因為 Q，所以多要一次讀取與一次寫入。',
    'step.rmwCompute6Q':
      'P 同位檢查磁碟已經故障，所以只以這一欄的伽羅瓦體（Galois field）權重更新 Q（舊 Q {oldQ}、舊資料 {old}、新資料 {v} → 新的 Q = {q}）。',
    'step.rmwWrite':
      '寫入新資料與新的同位檢查區塊：{w} 次寫入。一次小型寫入總共 {total} 次 I/O：這就是同位檢查型 RAID 的小型寫入代價。',
    'step.degRead':
      '存放這個區塊的磁碟已經故障。為了讓同位檢查保持正確，要讀取這個條帶中需要用到的倖存區塊：{r} 次讀取。',
    'step.degCompute': '由新資料 {v} 與倖存的區塊算出新的同位檢查：P = {p}。',
    'step.degWrite':
      '把仍在正常磁碟上的區塊寫入：{w} 次寫入。若目標磁碟就是故障的那顆，新的值在磁碟重建之前只存在同位檢查裡。',
    'step.fail': '磁碟 {d} 故障。陣列進入降級狀態：仍能運作，靠的是備援。',
    'step.failLost': '磁碟 {d} 故障，而這個陣列無法重建所有資料：資料遺失。',
    'step.alreadyFailed': '磁碟 {d} 已經故障了。',
    'step.notFailed': '磁碟 {d} 並沒有故障，所以沒有東西要更換。',
    'step.replace': '磁碟 {d} 被換成一顆空白的磁碟。現在每個條帶都必須重建。',
    'step.rebuildDone': '磁碟 {d} 重建完成：每個條帶都補回了它的區塊，陣列恢復完整的備援。',
    'step.rebuildDoneLost':
      '磁碟 {d} 重建完成：它的鏡像配對又有兩份副本了。另一對已失去兩份副本，那一對的資料仍然遺失。',
    'step.rebuildDoneDegraded':
      '磁碟 {d} 重建完成：每個條帶在它上面的區塊都補回來了。但磁碟 {f} 仍然故障，陣列仍處於降級狀態；更換它才能恢復完整的備援。',
    'step.rebuildDoneDegradedMany':
      '磁碟 {d} 重建完成：每個條帶在它上面的區塊都補回來了。但磁碟 {f} 仍然故障，陣列仍處於降級狀態；更換它們才能恢復完整的備援。',
    'step.rebuildXor':
      '條帶 {st}：讀取需要的 {r} 個區塊，重建遺失的那一個（其他區塊的 XOR；RAID 6 會用到 P，兩個區塊都遺失時還會用到 Q）：{v}。一次寫入把它放到新磁碟上。',
    'step.rebuildCopy': '條帶 {st}：把鏡像夥伴的區塊（{v}）複製到新磁碟：{r} 次讀取、1 次寫入。',
    'step.rebuildLost': '條帶 {st} 無法重建：倖存的區塊不夠。資料遺失。',
    'step.dataOnly':
      '這個條帶的同位檢查磁碟已經故障，所以只寫入資料區塊：1 次 I/O。同位檢查會在磁碟重建時重新計算。',
    'step.degCompute6Q':
      'P 同位檢查磁碟也已經故障，所以只用伽羅瓦體（Galois field）權重，由新資料 {v} 與倖存的區塊重算 Q（Q = {q}）。',
    'step.degCompute6':
      '由新資料 {v} 與倖存的區塊算出新的同位檢查：P = {p}，Q 也用加權後的區塊以同樣方式重算（Q = {q}）。',
    'level.group': 'RAID 層級',
    'level.raid0': 'RAID 0',
    'level.raid1': 'RAID 1',
    'level.raid5': 'RAID 5',
    'level.raid6': 'RAID 6',
    'level.raid10': 'RAID 10',
    'preset.label': '範例',
    'in.disks': '磁碟數量',
    'in.ops':
      '操作（最多 {max} 個）：w5=9 把 9 寫入區塊 5，r3 讀取，f2 讓磁碟 2 故障，rb2 更換並重建磁碟 2',
    'in.apply': '套用',
    'in.clamped': '有些操作超出這個陣列的範圍（區塊、磁碟或數值）：模擬改用最接近的有效值。',
    'disk.label': '磁碟 {d}',
    'disk.failed': '故障',
    'disk.blank': '無法讀取',
    'cell.dash': '—',
    'cell.data': '資料',
    'cell.P': 'P',
    'cell.Q': 'Q',
    'stripe.label': '條帶 {s}',
    'cell.label': '磁碟 {d}、條帶 {s}：{kind}{lbn} = {v}',
    'cell.short': 'B{lbn}',
    'array.status.ok': '正常',
    'array.status.degraded': '降級（仍可運作）',
    'array.status.rebuilding': '正在重建磁碟 {d}（完成前仍然脆弱）',
    'array.status.lost': '資料遺失',
    'st.reads': '磁碟讀取次數',
    'st.writes': '磁碟寫入次數',
    'st.last': '這一步：{r} 次讀取 + {w} 次寫入',
    'st.capacity': '可用容量',
    'st.tolerance': '保證可承受的故障數',
    'st.small': '一次小型寫入的 I/O 數',
    legend: '藍色實線框：正在讀取 · 虛線框：正在寫入 · 有底色的格子：同位檢查 · 紅色欄：故障的磁碟',
    'diagram.label': '磁碟為欄、條帶為列，顯示資料與同位檢查區塊。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
