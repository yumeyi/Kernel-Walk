import type { Localized } from '@/i18n/locales';

export type Impl = 'global' | 'acl' | 'caps' | 'lock';
export const IMPLS: Impl[] = ['global', 'acl', 'caps', 'lock'];
export type Question = 'who' | 'what' | 'revoke';
export const QUESTIONS: Question[] = ['who', 'what', 'revoke'];

export const DOMAINS = ['D1', 'D2', 'D3'] as const;
export const OBJECTS = ['F1', 'F2', 'F3', 'printer'] as const;
export type Dom = (typeof DOMAINS)[number];
export type Obj = (typeof OBJECTS)[number];

/** The one matrix every implementation stores. Rights: r, w, x, p (print). */
export const MATRIX: Record<Dom, Partial<Record<Obj, string>>> = {
  D1: { F1: 'rw', F3: 'r' },
  D2: { F1: 'r', F2: 'rw', printer: 'p' },
  D3: { F2: 'r', F3: 'rwx', printer: 'p' },
};

/** Subject of the three questions. */
export const FOCUS = { obj: 'F2', dom: 'D2' } as const;

export interface Group {
  id: string;
  title: string;
  entries: string[];
}

/** Lock ids are assigned in object order, then by first appearance of a rights string. */
function locks(): { id: string; obj: Obj; rights: string }[] {
  const out: { id: string; obj: Obj; rights: string }[] = [];
  for (const o of OBJECTS) {
    for (const d of DOMAINS) {
      const r = MATRIX[d][o];
      if (r && !out.some((l) => l.obj === o && l.rights === r)) {
        out.push({ id: `L${out.length + 1}`, obj: o, rights: r });
      }
    }
  }
  return out;
}

/** The storage of each implementation, split into the groups a lookup may have to read. */
export function groupsOf(impl: Impl): Group[] {
  if (impl === 'global') {
    const entries = DOMAINS.flatMap((d) =>
      OBJECTS.filter((o) => MATRIX[d][o]).map((o) => `⟨${d}, ${o}, ${MATRIX[d][o]}⟩`),
    );
    return [{ id: 'table', title: 'table', entries }];
  }
  if (impl === 'acl') {
    return OBJECTS.map((o) => ({
      id: `acl:${o}`,
      title: o,
      entries: DOMAINS.filter((d) => MATRIX[d][o]).map((d) => `${d}: ${MATRIX[d][o]}`),
    }));
  }
  if (impl === 'caps') {
    return DOMAINS.map((d) => ({
      id: `caps:${d}`,
      title: d,
      entries: OBJECTS.filter((o) => MATRIX[d][o]).map((o) => `${o}: ${MATRIX[d][o]}`),
    }));
  }
  const ls = locks();
  const lockGroups = OBJECTS.map((o) => ({
    id: `lock:${o}`,
    title: o,
    entries: ls.filter((l) => l.obj === o).map((l) => `${l.id}: ${l.rights}`),
  }));
  const keyGroups = DOMAINS.map((d) => ({
    id: `keys:${d}`,
    title: d,
    entries: OBJECTS.filter((o) => MATRIX[d][o]).map(
      (o) => ls.find((l) => l.obj === o && l.rights === MATRIX[d][o])!.id,
    ),
  }));
  return [...lockGroups, ...keyGroups];
}

/** Ids of the groups an implementation must read to answer a question about FOCUS. */
export function examined(impl: Impl, q: Question): string[] {
  const all = groupsOf(impl).map((g) => g.id);
  const where = (prefix: string) => all.filter((id) => id.startsWith(prefix));
  const { obj, dom } = FOCUS;
  switch (impl) {
    case 'global':
      return ['table'];
    case 'acl':
      return q === 'what' ? where('acl:') : [`acl:${obj}`];
    case 'caps':
      return q === 'what' ? [`caps:${dom}`] : where('caps:');
    case 'lock':
      if (q === 'who') return [`lock:${obj}`, ...where('keys:')];
      if (q === 'what') return [`keys:${dom}`, ...where('lock:')];
      return [`lock:${obj}`];
  }
}

export function cost(impl: Impl, q: Question): { examined: number; total: number } {
  const groups = groupsOf(impl);
  const ids = new Set(examined(impl, q));
  const count = (gs: Group[]) => gs.reduce((n, g) => n + g.entries.length, 0);
  return { examined: count(groups.filter((g) => ids.has(g.id))), total: count(groups) };
}

export interface CompareRow {
  id: string;
  label: Localized;
  global: Localized;
  acl: Localized;
  caps: Localized;
  lock: Localized;
}

export const COMPARE: CompareRow[] = [
  {
    id: 'stored',
    label: { en: 'Stored with', 'zh-TW': '存放在' },
    global: { en: 'one system-wide table', 'zh-TW': '一張全系統的表' },
    acl: { en: 'each object (columns)', 'zh-TW': '每個物件（欄）' },
    caps: { en: 'each domain (rows)', 'zh-TW': '每個 domain（列）' },
    lock: { en: 'locks on objects, keys in domains', 'zh-TW': '鎖在物件上、鑰匙在 domain 中' },
  },
  {
    id: 'check',
    label: { en: 'Access check', 'zh-TW': '存取檢查' },
    global: { en: 'search the table for ⟨domain, object⟩', 'zh-TW': '在表中搜尋 ⟨domain, 物件⟩' },
    acl: { en: 'search the object’s list for the caller', 'zh-TW': '在物件的清單中搜尋呼叫者' },
    caps: { en: 'present the capability — no search', 'zh-TW': '出示 capability——不必搜尋' },
    lock: { en: 'compare each key with the locks', 'zh-TW': '把鑰匙與每個鎖比對' },
  },
  {
    id: 'revoke',
    label: { en: 'Revoking access to an object', 'zh-TW': '撤銷某物件的存取權利' },
    global: { en: 'find and delete its entries', 'zh-TW': '找出並刪除它的項目' },
    acl: { en: 'edit one list — immediate', 'zh-TW': '編輯一份清單——立即生效' },
    caps: { en: 'hard: copies are scattered', 'zh-TW': '困難：副本散落各處' },
    lock: { en: 'change or delete the lock', 'zh-TW': '更換或刪除鎖' },
  },
  {
    id: 'size',
    label: { en: 'Size', 'zh-TW': '大小' },
    global: {
      en: 'large; cannot group rights (e.g. “all users”)',
      'zh-TW': '很大；無法把權利分組（例如「所有使用者」）',
    },
    acl: { en: 'compact with groups and defaults', 'zh-TW': '搭配群組與預設值後很精簡' },
    caps: { en: 'small per process', 'zh-TW': '每個行程很小' },
    lock: { en: 'compact; keys are short', 'zh-TW': '精簡；鑰匙很短' },
  },
  {
    id: 'real',
    label: { en: 'Seen in', 'zh-TW': '實例' },
    global: { en: 'mostly a teaching model', 'zh-TW': '大多只是教學模型' },
    acl: {
      en: 'UNIX permission bits (3-entry ACL), POSIX ACLs, Windows DACLs',
      'zh-TW': 'UNIX 權限位元（三項的 ACL）、POSIX ACL、Windows DACL',
    },
    caps: {
      en: 'UNIX file descriptors, Capsicum, seL4, Fuchsia handles',
      'zh-TW': 'UNIX 檔案描述子、Capsicum、seL4、Fuchsia handle',
    },
    lock: {
      en: 'lock-and-key schemes in the textbook model; cryptographic tokens and tickets (e.g. Kerberos) work by analogy, though a ticket behaves more like a capability',
      'zh-TW':
        '教科書模型中的鎖與鑰匙機制；密碼學權杖（cryptographic token）與票證（例如 Kerberos）是類比，不過票證其實更像 capability',
    },
  },
];

export interface Tour {
  id: string;
  question: Localized;
  impl: Impl;
  q: Question;
}

export const TOURS: Tour[] = [
  {
    id: 'who-acl',
    question: {
      en: 'Who can touch F2? Which design answers fastest?',
      'zh-TW': '誰能存取 F2？哪種設計回答得最快？',
    },
    impl: 'acl',
    q: 'who',
  },
  {
    id: 'what-caps',
    question: {
      en: 'What can D2 touch? Which design answers fastest?',
      'zh-TW': 'D2 能存取什麼？哪種設計回答得最快？',
    },
    impl: 'caps',
    q: 'what',
  },
  {
    id: 'revoke-caps',
    question: {
      en: 'Take F2 away from everyone: why is it expensive with capabilities?',
      'zh-TW': '把 F2 從所有人手上收回：為什麼用 capability 很貴？',
    },
    impl: 'caps',
    q: 'revoke',
  },
];
