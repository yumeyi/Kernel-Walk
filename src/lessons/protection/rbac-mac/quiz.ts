import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A web server process is compromised and runs as root. With SELinux enforcing, why can it still not read `/etc/shadow`?',
      'zh-TW':
        '網頁伺服器行程被入侵，並以 root 執行。在 SELinux 強制模式下，為什麼它仍然讀不了 `/etc/shadow`？',
    },
    options: [
      {
        en: 'No policy rule lets its type read the shadow type, and being root does not change that',
        'zh-TW': '沒有任何政策規則允許它的型別讀取 shadow 型別，而 root 身分也改變不了',
      },
      { en: 'root cannot read files in `/etc`', 'zh-TW': 'root 不能讀 `/etc` 中的檔案' },
      {
        en: 'The file mode is 0000, and SELinux makes root obey mode bits like everyone else',
        'zh-TW': '檔案權限是 0000，而 SELinux 讓 root 也必須和其他人一樣遵守權限位元',
      },
      { en: 'SELinux deletes the process', 'zh-TW': 'SELinux 會刪除該行程' },
    ],
    answer: 0,
    explanation: {
      en: 'Root passes the DAC (discretionary access control) check (mode 0000 does not stop it), but type enforcement is a separate layer that only looks at the process’s domain and the file’s type. See the second scenario.',
      'zh-TW':
        'root 能通過 DAC（discretionary access control，自由選定存取控制）檢查（模式 0000 擋不住它），但型別強制是獨立的一層，只看行程的 domain（域）與檔案的型別。請看第二個情境。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between discretionary (DAC) and mandatory (MAC) access control?',
      'zh-TW': '自由選定（DAC）與強制（MAC）存取控制有什麼差別？',
    },
    options: [
      {
        en: 'DAC lets owners grant access; MAC applies a system policy that owners cannot override',
        'zh-TW': 'DAC 由擁有者授權；MAC 套用擁有者無法推翻的全系統政策',
      },
      { en: 'DAC is faster than MAC', 'zh-TW': 'DAC 比 MAC 快' },
      { en: 'MAC only applies to the network', 'zh-TW': 'MAC 只適用於網路' },
      {
        en: 'DAC checks the user’s roles, while MAC checks the password used to log in',
        'zh-TW': 'DAC 檢查使用者的角色，MAC 則檢查登入時使用的密碼',
      },
    ],
    answer: 0,
    explanation: {
      en: 'With `chmod` an owner can hand out access at will (DAC). Under MAC even the owner of a file cannot grant what the policy forbids.',
      'zh-TW':
        '用 `chmod`，擁有者可以隨意分發存取權利（DAC）。在 MAC 之下，即使是檔案的擁有者，也無法授予政策（policy）所禁止的事。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In the simulator, Bob (user_u) requests the admin role (sysadm_r). Which layer rejects his claim to that role?',
      'zh-TW':
        '在模擬器中，Bob（user_u）要求使用管理員角色（sysadm_r）。哪一層會駁回他對該角色的要求？',
    },
    options: [
      {
        en: 'RBAC: user_u is not authorized for sysadm_r',
        'zh-TW': 'RBAC：user_u 未被授權使用 sysadm_r',
      },
      {
        en: 'Type enforcement: no rule for sysadm_t',
        'zh-TW': '型別強制：政策中沒有任何針對 sysadm_t 的規則',
      },
      { en: 'Nothing stops him', 'zh-TW': '沒有東西能擋住他' },
      { en: 'The firewall', 'zh-TW': '防火牆' },
    ],
    answer: 0,
    explanation: {
      en: 'For the shadow file DAC denies as well (mode 0000 for non-root), but only RBAC (role-based access control) rejects the role itself. That check makes it impossible to impersonate a more powerful role, even though type enforcement alone would have let sysadm_t read the file.',
      'zh-TW':
        '對 shadow 檔來說 DAC 也會拒絕（非 root 對模式 0000），但只有 RBAC（role-based access control，以角色為基礎的存取控制）駁回角色本身。這個檢查讓人無法冒用更強大的角色，即使單看型別強制，sysadm_t 本來是可以讀取該檔案的。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'blp-write-down' },
    prompt: {
      en: 'Under Bell–LaPadula, a process cleared for top secret tries to write to an unclassified file. Why is that denied?',
      'zh-TW':
        '在 Bell–LaPadula 模型之下，許可等級為極機密的行程試圖寫入公開等級的檔案。為什麼會被拒絕？',
    },
    options: [
      {
        en: 'Writing down could copy top-secret data to a level where more people can read it',
        'zh-TW': '往下寫可能把極機密資料複製到更多人讀得到的等級',
      },
      {
        en: 'A subject may only write to objects below its own level, never at or above',
        'zh-TW': '主體只能寫入低於自己等級的物件，不能寫入同級或更高的',
      },
      {
        en: 'Biba forbids it: low-integrity files must never be modified',
        'zh-TW': 'Biba 禁止這件事：低完整性的檔案永遠不能被修改',
      },
      {
        en: 'The file’s owner has not granted write permission to that process',
        'zh-TW': '檔案擁有者沒有把寫入權限授予那個行程',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The star property (no write down) stops information from flowing to a lower level, even through a Trojan horse running with the subject’s clearance. The rule is mandatory: the owner’s permission bits play no part. Writing at the same level or above is allowed; Biba, the integrity model, has the opposite rule (no write up).',
      'zh-TW':
        '星號性質（不下寫）阻止資訊流向較低的等級，即使是以主體許可等級執行的特洛伊木馬也不行。這條規則是強制的，與擁有者設定的權限位元無關。寫入同級或更高的等級是允許的；保護完整性的 Biba 模型規則正好相反（不上寫）。',
    },
  },
];

export default quiz;
