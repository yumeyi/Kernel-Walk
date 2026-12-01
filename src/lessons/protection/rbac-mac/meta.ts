import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'rbac-mac',
  chapter: 'protection',
  order: 60,
  type: 'sim',
  level: 2,
  title: {
    en: 'Role-Based and Mandatory Access Control',
    'zh-TW': '以角色為基礎與強制存取控制',
  },
  summary: {
    en: 'Send one access request through three independent checks — classic UNIX permissions, role assignment, and SELinux-style type enforcement — and see why a compromised root process can still be denied. Then try multilevel security: Bell–LaPadula’s no read up, no write down, and its Biba mirror.',
    'zh-TW':
      '讓一次存取要求依序通過三道獨立的檢查——傳統 UNIX 權限、角色指派，以及 SELinux 風格的型別強制——並看出為什麼被入侵的 root 行程仍然可能被拒絕。再試試多層級安全：Bell–LaPadula 的不上讀、不下寫，以及它的鏡像 Biba。',
  },
  tags: [
    'RBAC',
    'MAC',
    'DAC',
    'SELinux',
    'type enforcement',
    'role',
    'mandatory access control',
    'MLS',
    'Bell–LaPadula',
    'Biba',
    '以角色為基礎的存取控制',
    '強制存取控制',
  ],
  prerequisites: ['access-matrix-implementation', 'file-permissions'],
  references: [
    'Red Hat — Using SELinux (Red Hat Enterprise Linux documentation); Ferraiolo & Kuhn — Role-Based Access Controls (NIST, 1992)',
    'Bell & LaPadula — Secure Computer System: Unified Exposition and Multics Interpretation (MITRE MTR-2997, 1976); Biba — Integrity Considerations for Secure Computer Systems (MITRE MTR-3153, 1977)',
  ],
};

export default meta;
