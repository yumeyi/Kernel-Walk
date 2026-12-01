import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'An attacker has stolen the server’s database of {n} accounts. What the table holds depends on how the server stores passwords — compare the “Stored in the database” column for each scheme.',
    'step.plain':
      'The passwords are stored as they were typed. Reading the table is the whole attack: all {n} accounts are exposed, with no computation at all — and since people reuse passwords, other sites are exposed too.',
    'step.dups':
      'Alice and Bob have the same stored value, so they have the same password. An unsalted hash leaks that fact, and cracking one cracks both.',
    'step.tableBuild':
      'The attacker hashes every word of the {n}-word dictionary once and keeps the pairs (hash → word) in a table. This costs {n} hash computations, and the table can be reused against any database that hashes the same way.',
    'step.tableHit':
      '{user}: the stored hash is in the table, so the password is “{pw}”. A lookup costs nothing.',
    'step.tableAbsent':
      '{user}: the stored hash is not in the table, because the password is not in the dictionary. The table cannot help here.',
    'step.tableSalt':
      '{user}: the stored value contains a random salt, so it is the hash of salt + password, not of the bare password. The precomputed table has no matching entry — it would have to be rebuilt for each salt.',
    'step.tableSaltSlow':
      '{user}: the stored value contains a random salt, so it is the hash of salt + password, repeated {rounds} times, not the hash of the bare password. The precomputed table has no matching entry — it would have to be rebuilt for each salt, at {rounds} times the cost.',
    'step.guessHit':
      '{user}: the attacker hashes dictionary words with {user}’s own salt until one matches. It takes {tries} guesses and {cost} hash computations. The password is “{pw}”.',
    'step.guessHitShared':
      '{user}: with no salt the same word always gives the same hash, so one hashed copy of the dictionary serves every account. A match is found after comparing {tries} words; new hash computations in this step: {cost}. The password is “{pw}”.',
    'step.guessFailShared':
      '{user}: none of the {tries} dictionary words matches (new hash computations in this step: {cost} — the hashed dictionary is shared by all accounts). The password is not in the word list.',
    'step.guessFail':
      '{user}: all {tries} dictionary words fail ({cost} hash computations). The password is not in the word list, so this account survives this attack.',
    'step.summary':
      '{cracked} of {total} accounts cracked, using {hashes} hash computations in total.',
    'step.login': 'With {cracked} passwords the attacker can log in to {n} accounts.',
    'step.login.one': 'With {cracked} passwords the attacker can log in to 1 account.',
    'step.loginNone': 'No password was cracked, so the attacker cannot log in to any account.',
    'step.loginMfaNone':
      'No password was cracked — and even a cracked one would not be enough: every login also asks for a second factor, a code from the owner’s phone or a hardware key. Accounts the attacker can log in to: 0.',
    'step.loginMfa':
      'The attacker knows {cracked} passwords, but every login also asks for a second factor — a code from the owner’s phone or a hardware key — which the stolen password table does not contain. Accounts the attacker can log in to: {n}.',
    'scheme.label': 'Password storage',
    'scheme.plain': 'Plaintext',
    'scheme.hash': 'Hash',
    'scheme.salted': 'Salted hash',
    'scheme.slow': 'Salted + slow hash',
    'attack.label': 'Attack',
    'attack.plainNote':
      'With plain-text storage there is nothing to crack: both attacks simply read the file, so they give the same result.',
    'attack.table': 'Precomputed table',
    'attack.guess': 'Guess per account',
    'mfa.label': 'Second factor required at login',
    'col.account': 'Account',
    'col.stored': 'Stored in the database',
    'col.result': 'Result',
    'status.pending': 'not attacked yet',
    'status.cracked': 'cracked: {pw}',
    'status.safe': 'not cracked',
    'metric.hashes': 'Hash computations',
    'metric.cracked': 'Accounts cracked',
    'metric.accessible': 'Accounts the attacker can log in to',
    'note.toy':
      'The hash used here is a tiny toy function so that the numbers can be shown; it is not secure. Real systems use bcrypt, scrypt, Argon2 or PBKDF2.',
    'panel.presets': 'Scenarios',
  },
  'zh-TW': {
    'step.init':
      '攻擊者偷走了伺服器上含有 {n} 個帳號的資料庫。表裡存的是什麼，取決於伺服器如何儲存密碼——請比較各種方式下的「資料庫中儲存的內容」欄。',
    'step.plain':
      '密碼就是照輸入時的樣子儲存。讀取資料表就是整個攻擊：全部 {n} 個帳號都洩漏了，完全不需要計算——而且因為人們會重複使用密碼，其他網站也跟著暴露。',
    'step.dups':
      'Alice 與 Bob 儲存的值相同，所以他們的密碼相同。沒有加 salt 的雜湊會洩漏這件事，而且破解一個就等於破解兩個。',
    'step.tableBuild':
      '攻擊者把 {n} 個字的字典中的每個字各雜湊一次，並把（雜湊 → 字）的配對存進一張表。這花了 {n} 次雜湊運算，而且這張表可以重複用在任何以相同方式雜湊的資料庫上。',
    'step.tableHit': '{user}：儲存的雜湊在表中，所以密碼是「{pw}」。查表不花任何運算。',
    'step.tableAbsent': '{user}：儲存的雜湊不在表中，因為密碼不在字典裡。這張表在這裡幫不上忙。',
    'step.tableSalt':
      '{user}：儲存的值含有隨機的 salt，所以它是「salt + 密碼」的雜湊，不是單純密碼的雜湊。預先計算的表沒有符合的項目——每一種 salt 都得重建一張表。',
    'step.tableSaltSlow':
      '{user}：儲存的值含有隨機的 salt，所以它是「salt + 密碼」重複雜湊 {rounds} 次的結果，不是單純密碼的雜湊。預先計算的表沒有符合的項目——每一種 salt 都得重建一張表，成本還是 {rounds} 倍。',
    'step.guessHit':
      '{user}：攻擊者用 {user} 自己的 salt 去雜湊字典中的字，直到某一個吻合。花了 {tries} 次猜測、{cost} 次雜湊運算。密碼是「{pw}」。',
    'step.guessHitShared':
      '{user}：沒有 salt 時，同一個字永遠得到同一個雜湊值，所以只要雜湊一份字典，就能拿來比對所有帳號。比對了 {tries} 個字後吻合；這一步新增的雜湊運算：{cost} 次。密碼是「{pw}」。',
    'step.guessFailShared':
      '{user}：字典中的 {tries} 個字都不吻合（這一步新增的雜湊運算：{cost} 次——雜湊過的字典由所有帳號共用）。密碼不在字表中。',
    'step.guessFail':
      '{user}：字典中的 {tries} 個字全都失敗（{cost} 次雜湊運算）。密碼不在字表中，所以這個帳號撐過了這次攻擊。',
    'step.summary': '{total} 個帳號中有 {cracked} 個被破解，總共用了 {hashes} 次雜湊運算。',
    'step.login': '有了 {cracked} 組密碼，攻擊者可以登入 {n} 個帳號。',
    'step.loginNone': '沒有任何密碼被破解，攻擊者無法登入任何帳號。',
    'step.loginMfaNone':
      '沒有任何密碼被破解——而且就算破解了也不夠：每次登入還要求第二個因素，也就是來自擁有者手機的驗證碼或硬體金鑰。攻擊者能登入的帳號：0。',
    'step.loginMfa':
      '攻擊者知道 {cracked} 組密碼，但每次登入還要求第二個因素——來自擁有者手機的驗證碼或硬體金鑰——而被偷走的密碼表裡沒有它。攻擊者能登入的帳號：{n}。',
    'scheme.label': '密碼儲存方式',
    'scheme.plain': '明文',
    'scheme.hash': '雜湊',
    'scheme.salted': '加 salt 的雜湊',
    'scheme.slow': '加 salt＋慢速雜湊',
    'attack.label': '攻擊方式',
    'attack.plainNote':
      '密碼以明文儲存時不需要破解：兩種攻擊方式都只是直接讀取檔案，所以結果相同。',
    'attack.table': '預先計算的表',
    'attack.guess': '逐一帳號猜測',
    'mfa.label': '登入時要求第二個因素',
    'col.account': '帳號',
    'col.stored': '資料庫中儲存的內容',
    'col.result': '結果',
    'status.pending': '尚未攻擊',
    'status.cracked': '已破解：{pw}',
    'status.safe': '未被破解',
    'metric.hashes': '雜湊運算次數',
    'metric.cracked': '被破解的帳號',
    'metric.accessible': '攻擊者能登入的帳號',
    'note.toy':
      '這裡使用的雜湊是一個很小的玩具函式，為了能顯示數字；它並不安全。真實的系統使用 bcrypt、scrypt、Argon2 或 PBKDF2。',
    'panel.presets': '情境',
  },
});

export type StringKey = keyof (typeof strings)['en'];
