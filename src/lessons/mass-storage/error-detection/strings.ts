import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'parity.start':
      'Data word {data}. An even-parity bit is added so that the number of 1s in the whole word is even.',
    'parity.encodeOdd':
      'The data has an odd number of 1s, so the parity bit is {p}: the codeword now has an even number of 1s.',
    'parity.encodeEven':
      'The data has an even number of 1s, so the parity bit is {p}: the codeword keeps an even number of 1s.',
    'parity.check':
      'The receiver counts the 1s: {ones}. An even count passes; an odd count means an error.',
    'noise.none': 'No bits are flipped in transit.',
    'noise.flip': '{n} bits are flipped in transit (the red cells).',
    'noise.flip.one': '1 bit is flipped in transit (the red cell).',
    'noise.flipOne': '{n} bit is flipped in transit (the red cell).',
    'crc.start':
      'Data word {data}. The generator polynomial is {poly} (bits of its coefficients). The CRC is the remainder of the data, followed by zeros, divided by the generator.',
    'crc.step':
      'Step {i}: shift in the bit {bit}. The bit shifted out was 0, so nothing is subtracted. Register: {reg}.',
    'crc.stepXor':
      'Step {i}: shift in the bit {bit}. The bit shifted out was 1, so the generator is subtracted (XOR). Register: {reg}.',
    'crc.done':
      'After the data and the appended zeros the register holds the CRC {crc}. It is appended to the data as the check bits.',
    'crc.verify': 'Receiver, bit {i} ({bit}): shift in, nothing subtracted. Register: {reg}.',
    'crc.verifyXor': 'Receiver, bit {i} ({bit}): shift in, generator subtracted. Register: {reg}.',
    'ham.start':
      'Data word {data}. Hamming(7,4) puts parity bits at positions 1, 2 and 4 and the data at 3, 5, 6 and 7. Each parity bit covers the positions whose number has that bit set.',
    'ham.encodeP':
      'Parity bit p{k} covers positions {covers}. It is set so that the number of 1s among them is even: p{k} = {v}.',
    'ham.encode0':
      'The extra overall parity bit P0 makes the number of 1s in the whole 8-bit word even: P0 = {v}. It turns the code into SEC-DED.',
    'ham.checkOk':
      'The receiver recomputes the check over positions {covers}: it is even, so this check passes.',
    'ham.checkBad':
      'The receiver recomputes the check over positions {covers}: it is odd, so this check fails (it counts {k} toward the syndrome).',
    'ham.syndrome':
      'Adding the parity positions of the failed checks gives the syndrome {s}. For a single flipped bit the syndrome is exactly its position (0 means no error in positions 1–7).',
    'ham.fix': 'The decoder flips position {pos}.',
    'crc.stepPad':
      'Appended zero {z}: shift in the bit 0 (the check bits are still to be found). The bit shifted out was 0, so nothing is subtracted. Register: {reg}.',
    'crc.stepPadXor':
      'Appended zero {z}: shift in the bit 0. The bit shifted out was 1, so the generator is subtracted (XOR). Register: {reg}.',
    'ham.overallOk':
      'Overall parity over all 8 bits: even. (The extra bit P0 checks the whole word.)',
    'ham.overallBad': 'Overall parity over all 8 bits: odd. An odd number of bits flipped.',
    'verdict.ok': 'No errors were introduced, and the check agrees: the word is accepted.',
    'verdict.detected':
      'The check fails: an error is detected, so the receiver knows the data is wrong (and asks for a retransmission or reads another copy).',
    'verdict.undetected':
      'The check passes although {n} bits were flipped: this error pattern is invisible to this code. It is accepted as correct data. (Silent corruption.)',
    'verdict.undetected.one':
      'The check passes although 1 bit was flipped: this error pattern is invisible to this code. It is accepted as correct data. (Silent corruption.)',
    'verdict.corrected': 'The flipped bit was repaired: the original word is recovered.',
    'verdict.miscorrected':
      'The decoder “repaired” the wrong bit: with more errors than the code can handle, the result is wrong data that looks valid.',
    'verdict.uncorrectable':
      'The overall parity is fine but the syndrome is not zero: an even number of bits flipped (2 or 4). SEC-DED detects the error but cannot correct it.',
    'mode.group': 'Code',
    'mode.parity': 'Parity bit',
    'mode.crc': 'CRC',
    'mode.hamming': 'Hamming code',
    'preset.label': 'Examples',
    'in.data': 'Data bits (click to toggle)',
    'in.poly': 'CRC generator polynomial',
    'poly.1011': 'x³ + x + 1 (3-bit CRC)',
    'poly.10011': 'x⁴ + x + 1 (4-bit CRC)',
    'in.secded': 'Add an overall parity bit (SEC-DED)',
    'in.flips': 'Click bits of the codeword to flip them in transit',
    'bits.sent': 'Codeword',
    'bits.label': 'Bit {i} ({name}): {v}{flipped}',
    'bits.flipped': ', flipped',
    'reg.title': 'CRC shift register',
    'syn.title': 'Syndrome',
    'repaired.title': 'After correction',
    'verdict.title': 'Result',
    'flips.full': 'At most {n} bits can be flipped; click a flipped bit to release it first.',
    'pos.label': 'position {p}',
    'diagram.label':
      'Data bits, the codeword with the bits flipped in transit, and the check state.',
  },
  'zh-TW': {
    'parity.start': '資料字 {data}。加上一個偶同位元，讓整個字中 1 的個數是偶數。',
    'parity.encodeOdd': '資料中 1 的個數是奇數，所以同位元是 {p}：現在整個碼字中 1 的個數是偶數。',
    'parity.encodeEven': '資料中 1 的個數是偶數，所以同位元是 {p}：整個碼字中 1 的個數仍是偶數。',
    'parity.check': '接收端計算 1 的個數：{ones}。偶數就通過；奇數表示有錯誤。',
    'noise.none': '傳輸過程中沒有任何位元翻轉。',
    'noise.flip': '傳輸過程中有 {n} 個位元翻轉（紅色的格子）。',
    'noise.flipOne': '傳輸過程中有 {n} 個位元翻轉（紅色的格子）。',
    'crc.start':
      '資料字 {data}。生成多項式是 {poly}（係數的位元）。CRC 就是把資料後面補上零之後，除以生成多項式的餘數。',
    'crc.step': '第 {i} 步：移入位元 {bit}。移出的位元是 0，所以不用減。暫存器：{reg}。',
    'crc.stepXor':
      '第 {i} 步：移入位元 {bit}。移出的位元是 1，所以要減去生成多項式（XOR）。暫存器：{reg}。',
    'crc.done': '處理完資料與補上的零之後，暫存器裡是 CRC {crc}。它會當作檢查位元接在資料後面。',
    'crc.verify': '接收端，位元 {i}（{bit}）：移入，不用減。暫存器：{reg}。',
    'crc.verifyXor': '接收端，位元 {i}（{bit}）：移入，減去生成多項式。暫存器：{reg}。',
    'ham.start':
      '資料字 {data}。漢明碼 (7,4) 把同位元放在位置 1、2、4，資料放在位置 3、5、6、7。每個同位元涵蓋編號中該位元為 1 的那些位置。',
    'ham.encodeP': '同位元 p{k} 涵蓋位置 {covers}。它的值讓這些位置中 1 的個數是偶數：p{k} = {v}。',
    'ham.encode0':
      '額外的整體同位元 P0 讓整個 8 位元字中 1 的個數是偶數：P0 = {v}。它把這個碼變成 SEC-DED。',
    'ham.checkOk': '接收端重新計算位置 {covers} 的檢查：結果是偶數，所以這項檢查通過。',
    'ham.checkBad':
      '接收端重新計算位置 {covers} 的檢查：結果是奇數，所以這項檢查失敗（它對 syndrome 貢獻 {k}）。',
    'ham.syndrome':
      '把失敗檢查的同位元位置相加，得到 syndrome（症狀值）{s}。對於單一位元的翻轉，syndrome 正好就是它的位置（0 表示位置 1–7 沒有錯誤）。',
    'ham.fix': '解碼器翻轉位置 {pos}。',
    'crc.stepPad':
      '補上的零 {z}：移入位元 0（檢查位元還待求出）。移出的位元是 0，所以不用減。暫存器：{reg}。',
    'crc.stepPadXor':
      '補上的零 {z}：移入位元 0。移出的位元是 1，所以要減去生成多項式（XOR）。暫存器：{reg}。',
    'ham.overallOk': '8 個位元的整體同位：偶數。（額外的位元 P0 檢查整個字。）',
    'ham.overallBad': '8 個位元的整體同位：奇數。有奇數個位元翻轉。',
    'verdict.ok': '沒有引入任何錯誤，檢查也一致：這個字被接受。',
    'verdict.detected':
      '檢查失敗：偵測到錯誤，接收端知道資料是錯的（並要求重傳，或改讀另一份副本）。',
    'verdict.undetected':
      '雖然有 {n} 個位元翻轉，檢查卻通過了：這種錯誤型態對這個碼是看不見的，會被當成正確的資料接受。（無聲的資料損毀。）',
    'verdict.corrected': '翻轉的位元被修好了：原本的字回來了。',
    'verdict.miscorrected':
      '解碼器「修」錯了位元：錯誤數超過這個碼能處理的範圍時，結果是看起來有效的錯誤資料。',
    'verdict.uncorrectable':
      '整體同位元沒問題，但 syndrome 不是零：翻轉的位元數是偶數（2 或 4 個）。SEC-DED 能偵測到這個錯誤，但無法更正。',
    'mode.group': '編碼',
    'mode.parity': '同位元',
    'mode.crc': 'CRC',
    'mode.hamming': '漢明碼',
    'preset.label': '範例',
    'in.data': '資料位元（點一下切換）',
    'in.poly': 'CRC 生成多項式',
    'poly.1011': 'x³ + x + 1（3 位元 CRC）',
    'poly.10011': 'x⁴ + x + 1（4 位元 CRC）',
    'in.secded': '加上整體同位元（SEC-DED）',
    'in.flips': '點選碼字中的位元，讓它在傳輸中翻轉',
    'bits.sent': '碼字',
    'bits.label': '位元 {i}（{name}）：{v}{flipped}',
    'bits.flipped': '，已翻轉',
    'reg.title': 'CRC 移位暫存器',
    'syn.title': 'Syndrome',
    'repaired.title': '更正之後',
    'verdict.title': '結果',
    'flips.full': '最多只能翻轉 {n} 個位元；先點選已翻轉的位元把它放開。',
    'pos.label': '位置 {p}',
    'diagram.label': '資料位元、傳輸中被翻轉位元的碼字，以及檢查的狀態。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
