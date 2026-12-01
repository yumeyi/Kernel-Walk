import type { Localized } from '@/i18n/locales';

export type Group = 'tools' | 'trust';
export const GROUPS: Group[] = ['tools', 'trust'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  /** What it does. */
  a: Localized;
  /** In practice. */
  b: Localized;
  /** Pitfall. */
  c: Localized;
}

export const ITEMS: Item[] = [
  // ------------------------------------------------------------ tools
  {
    id: 'symmetric',
    group: 'tools',
    tone: 'accent',
    name: { en: 'Symmetric encryption', 'zh-TW': '對稱式加密' },
    sub: { en: 'one shared secret key', 'zh-TW': '一把共用的秘密金鑰' },
    a: {
      en: 'The same key encrypts and decrypts. Fast enough to protect gigabytes of data, so it does the bulk work.',
      'zh-TW': '同一把金鑰負責加密與解密。速度快到足以保護數 GB 的資料，所以大量的工作由它負責。',
    },
    b: {
      en: 'AES (128- or 256-bit keys) and ChaCha20, used in authenticated modes such as AES-GCM and ChaCha20-Poly1305. Full-disk encryption (for example LUKS, BitLocker, FileVault) uses AES, usually in XTS mode, which provides no authentication.',
      'zh-TW':
        'AES（128 或 256 位元金鑰）與 ChaCha20，搭配 AES-GCM、ChaCha20-Poly1305 這類帶驗證的模式。整顆磁碟加密（例如 LUKS、BitLocker、FileVault）使用 AES，通常是 XTS 模式，它不提供驗證。',
    },
    c: {
      en: 'Both sides must already share the key — how do they get it safely? Also, ECB leaks patterns (equal blocks encrypt to equal blocks), and modes that only encrypt, such as CBC, CTR and XTS, hide the patterns but cannot detect tampering; use an authenticated mode where you can.',
      'zh-TW':
        '雙方必須已經共用金鑰——要怎麼安全地取得？此外，ECB 會洩漏規律（相同的區塊加密後仍相同）；CBC、CTR、XTS 這類只加密的模式雖然藏得住規律，卻無法偵測竄改。能用帶驗證的模式就用。',
    },
  },
  {
    id: 'asymmetric',
    group: 'tools',
    tone: 'ok',
    name: { en: 'Public-key encryption', 'zh-TW': '公開金鑰加密' },
    sub: { en: 'a key pair: public + private', 'zh-TW': '一對金鑰：公開與私密' },
    a: {
      en: 'Each party has a key pair. Anyone may use the public key to encrypt a message that only the private key can decrypt — no shared secret needed beforehand.',
      'zh-TW':
        '每一方有一對金鑰。任何人都能用公開金鑰加密訊息，而只有私密金鑰能解密——事先不必共用任何秘密。',
    },
    b: {
      en: 'RSA (2048 bits or more; RSA-OAEP for encryption) and elliptic-curve schemes (ECDSA and Ed25519 for signatures, X25519 for key agreement). To send Bob a secret you encrypt with *Bob’s public key*; only Bob’s private key opens it.',
      'zh-TW':
        'RSA（2048 位元以上；加密用 RSA-OAEP）與橢圓曲線方案（簽章用 ECDSA、Ed25519，金鑰協商用 X25519）。要傳秘密給 Bob，你用 *Bob 的公開金鑰*加密；只有 Bob 的私密金鑰打得開。',
    },
    c: {
      en: 'Hundreds to thousands of times slower than symmetric encryption, so it protects small things (keys). You must also be sure the public key really belongs to Bob.',
      'zh-TW':
        '比對稱式加密慢數百到數千倍，所以只用來保護小東西（金鑰）。你還必須確定這把公開金鑰真的屬於 Bob。',
    },
  },
  {
    id: 'hybrid',
    group: 'tools',
    tone: 'warn',
    name: { en: 'Hybrid: key exchange', 'zh-TW': '混合式：金鑰交換' },
    sub: { en: 'agree on a key, then go symmetric', 'zh-TW': '先約定金鑰，再改用對稱式' },
    a: {
      en: 'Use public-key mathematics to agree on a fresh symmetric session key, then encrypt the actual data symmetrically, because public-key operations are far too slow for bulk data.',
      'zh-TW':
        '用公開金鑰的數學方法約定一把全新的對稱式 session key，再用對稱式加密實際的資料，因為公開金鑰運算對大量資料而言太慢了。',
    },
    b: {
      en: 'TLS 1.3 does an ephemeral Diffie–Hellman exchange (X25519), derives session keys, and encrypts the traffic with AES-GCM or ChaCha20-Poly1305. Each party combines its own secret with the other’s public value; an eavesdropper who sees only public values cannot compute the key. Because the keys are ephemeral, stealing the server’s long-term key later does not decrypt recorded traffic (forward secrecy).',
      'zh-TW':
        'TLS 1.3 做一次臨時的 Diffie–Hellman 交換（X25519）、導出 session key，再以 AES-GCM 或 ChaCha20-Poly1305 加密流量。雙方各自把自己的秘密與對方的公開值結合；只看得到公開值的竊聽者算不出金鑰。因為金鑰是臨時的，事後偷到伺服器的長期金鑰也無法解開錄下來的流量（前向保密）。',
    },
    c: {
      en: 'An unauthenticated exchange can be intercepted by a man in the middle, who runs one exchange with each side and relays the traffic — hence signatures and certificates.',
      'zh-TW':
        '沒有驗證的交換可能被中間人攔截：他分別和雙方各做一次交換，再轉送流量——所以需要簽章與憑證。',
    },
  },
  {
    id: 'hash',
    group: 'tools',
    tone: 'muted',
    name: { en: 'Hash and MAC', 'zh-TW': '雜湊與訊息鑑別碼' },
    sub: { en: 'fingerprints of data', 'zh-TW': '資料的指紋' },
    a: {
      en: 'A hash maps any input to a short fixed-size digest; it should be infeasible to find two inputs with the same digest or to invert it. A MAC (such as HMAC) adds a shared key, so only someone with the key can produce a valid tag.',
      'zh-TW':
        '雜湊把任何輸入對應到短而固定大小的摘要；要找出兩個摘要相同的輸入，或反推輸入，都應該不可行。MAC（例如 HMAC）加入共用金鑰，所以只有持有金鑰的人能產生有效的標籤。',
    },
    b: {
      en: 'SHA-256 and SHA-3 for file checksums and package manifests; HMAC-SHA-256 to authenticate messages; hashes also sit inside signatures and password storage.',
      'zh-TW':
        'SHA-256 與 SHA-3 用於檔案檢查碼與套件清單；HMAC-SHA-256 用來驗證訊息；雜湊也用在簽章與密碼儲存中。',
    },
    c: {
      en: 'MD5 and SHA-1 have practical collision attacks — do not use them for security. A hash is not encryption: it cannot be undone, and without a key it does not prove who made the data.',
      'zh-TW':
        'MD5 與 SHA-1 已有實用的碰撞攻擊——不要用在安全用途。雜湊不是加密：它無法還原，而且沒有金鑰就無法證明資料是誰做的。',
    },
  },
  // ------------------------------------------------------------ trust
  {
    id: 'signature',
    group: 'trust',
    tone: 'accent',
    name: { en: 'Digital signature', 'zh-TW': '數位簽章' },
    sub: { en: 'sign with private, verify with public', 'zh-TW': '用私密金鑰簽、用公開金鑰驗' },
    a: {
      en: 'The signer hashes the message and transforms the hash with their private key. Anyone with the public key can verify that the message is unchanged and came from the key’s owner.',
      'zh-TW':
        '簽署者先把訊息雜湊，再以私密金鑰轉換雜湊值。任何有公開金鑰的人都能驗證訊息沒被改動，且來自該金鑰的擁有者。',
    },
    b: {
      en: 'Package managers verify signed updates; secure boot verifies the bootloader and kernel; code-signing protects installers. Algorithms include RSA-PSS, ECDSA and Ed25519.',
      'zh-TW':
        '套件管理員驗證有簽章的更新；安全開機驗證開機載入程式與核心；程式碼簽章保護安裝程式。演算法包括 RSA-PSS、ECDSA 與 Ed25519。',
    },
    c: {
      en: 'Encryption and signing run in opposite directions: you encrypt to someone with their *public* key, but sign with your *own private* key. A signature does not hide the message.',
      'zh-TW':
        '加密與簽章的方向相反：你用對方的*公開*金鑰加密給他，卻用*自己的私密*金鑰簽章。簽章不會隱藏訊息。',
    },
  },
  {
    id: 'certificate',
    group: 'trust',
    tone: 'ok',
    name: { en: 'Certificate', 'zh-TW': '憑證' },
    sub: { en: 'a signed binding of name to key', 'zh-TW': '簽章過的「名稱—金鑰」綁定' },
    a: {
      en: 'A certificate (X.509) states: “this public key belongs to this name, valid from … to …”, and is signed by an issuer. It answers “is this really Bob’s key?”.',
      'zh-TW':
        '憑證（X.509）宣告：「這把公開金鑰屬於這個名稱，有效期間從……到……」，並由簽發者簽章。它回答「這真的是 Bob 的金鑰嗎？」。',
    },
    b: {
      en: 'A web server presents its certificate during the TLS handshake. The client checks the name matches the site, the dates are valid, and the signature verifies.',
      'zh-TW':
        '網頁伺服器在 TLS 交握時出示它的憑證。用戶端檢查名稱與網站相符、日期有效、簽章驗證成功。',
    },
    c: {
      en: 'A valid certificate proves the *name*, not that the site is honest. Certificates can be revoked or expire, which clients must check.',
      'zh-TW': '有效的憑證證明的是*名稱*，不是網站誠實。憑證可能被撤銷或過期，用戶端必須檢查。',
    },
  },
  {
    id: 'chain',
    group: 'trust',
    tone: 'warn',
    name: { en: 'Chain of trust', 'zh-TW': '信任鏈' },
    sub: { en: 'leaf → intermediate → root', 'zh-TW': '終端 → 中繼 → 根' },
    a: {
      en: 'The client does not know the server’s key, but it does know a limited set of root certificate authorities (typically a hundred or more). The server sends its certificate plus intermediates; each is signed by the next, ending at a root the client already trusts.',
      'zh-TW':
        '用戶端並不認識伺服器的金鑰，但它認得一組有限的根憑證授權單位（通常一百多個）。伺服器送來自己的憑證與中繼憑證；每一張都由下一張簽章，最後落在用戶端本來就信任的根。',
    },
    b: {
      en: 'The operating system or browser ships a trust store of root certificates. `openssl verify` and `update-ca-certificates` work with it on Linux.',
      'zh-TW':
        '作業系統或瀏覽器內建一份根憑證的信任儲存區。在 Linux 上，`openssl verify` 與 `update-ca-certificates` 會用到它。',
    },
    c: {
      en: 'Trust is transitive and rests on the root store: a compromised or careless authority can issue false certificates. Defenses include certificate transparency logs and short-lived certificates.',
      'zh-TW':
        '信任是可傳遞的，並建立在根儲存區上：被入侵或粗心的授權單位可能簽發偽造的憑證。防禦包括憑證透明度日誌與短效憑證。',
    },
  },
  {
    id: 'os',
    group: 'trust',
    tone: 'muted',
    name: { en: 'Where the OS uses it', 'zh-TW': '作業系統在哪裡用到它' },
    sub: { en: 'boot, updates, disks, randomness', 'zh-TW': '開機、更新、磁碟、亂數' },
    a: {
      en: 'Secure boot checks a chain of signatures from firmware to kernel. Package managers verify signed repositories. Disks and file systems use symmetric encryption. The kernel supplies cryptographic random numbers (`getrandom()`).',
      'zh-TW':
        '安全開機檢查從韌體到核心的簽章鏈。套件管理員驗證有簽章的軟體庫。磁碟與檔案系統使用對稱式加密。核心提供密碼學等級的亂數（`getrandom()`）。',
    },
    b: {
      en: 'Every key above starts as random bytes from the kernel. Since Linux 5.6, `getrandom()` and `/dev/random` block only until the kernel’s pool is first initialized at boot, then never again, so programs should take their keys from there.',
      'zh-TW':
        '上面每一把金鑰都從核心提供的亂數位元組開始。自 Linux 5.6 起，`getrandom()` 與 `/dev/random` 只在開機後亂數池第一次初始化完成之前會阻塞，之後就不再阻塞，所以程式應該從這裡取得金鑰。',
    },
    c: {
      en: 'A predictable generator breaks everything built on it: a 2006 change to Debian’s OpenSSL, found in 2008, left the process ID as practically its only seed, so only about 32,767 keys per key type, key size and CPU architecture could ever be generated. Home-made cryptography fails in the same quiet way — use the vetted algorithms and libraries your platform provides.',
      'zh-TW':
        '可預測的亂數產生器會讓建立在其上的一切失效：Debian 的 OpenSSL 在 2006 年的一次修改（2008 年才被發現）讓行程 ID 幾乎成了唯一的種子，每種金鑰類型、長度與 CPU 架構只可能產生約 32,767 把。自製的密碼學也會這樣默默失敗——請使用平台提供、經過檢驗的演算法與函式庫。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'send-secret',
    question: {
      en: 'Alice wants to send Bob a secret. Which key does she encrypt with?',
      'zh-TW': 'Alice 想傳秘密給 Bob。她該用哪把金鑰加密？',
    },
    group: 'tools',
    select: 'asymmetric',
  },
  {
    id: 'why-hybrid',
    question: {
      en: 'Why does TLS not simply use public-key encryption for the whole connection?',
      'zh-TW': '為什麼 TLS 不直接用公開金鑰加密整個連線？',
    },
    group: 'tools',
    select: 'hybrid',
  },
  {
    id: 'browser-trust',
    question: {
      en: 'How does a browser decide to trust a site’s key it has never seen?',
      'zh-TW': '瀏覽器怎麼決定要信任一把它從沒見過的網站金鑰？',
    },
    group: 'trust',
    select: 'chain',
  },
];
