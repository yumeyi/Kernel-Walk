import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'impl.label': 'Implementation',
    'impl.global': 'Global table',
    'impl.acl': 'Access-control lists',
    'impl.caps': 'Capability lists',
    'impl.lock': 'Lock and key',
    'impl.global.desc':
      'One list of ⟨domain, object, rights⟩ triples for the whole system. Simple, but every lookup scans it.',
    'impl.acl.desc':
      'Each object keeps a list of ⟨domain, rights⟩: the matrix cut into columns. The list lives with the object.',
    'impl.caps.desc':
      'Each domain keeps a list of ⟨object, rights⟩: the matrix cut into rows. Holding the entry (a capability) is the permission, so the system must keep it unforgeable.',
    'impl.lock.desc':
      'Each object has locks (a pattern plus rights); each domain holds keys. Access works when a key fits a lock — a compromise between the two lists.',
    'q.label': 'Question',
    'q.who': 'Who can access F2?',
    'q.what': 'What can D2 access?',
    'q.revoke': 'Revoke all access to F2',
    'q.hint': 'The highlighted lists are the ones this design has to read.',
    'cost.summary': 'Entries to examine: {n} of {total}.',
    'group.global': 'Global table',
    'diagram.label':
      'The same access matrix stored in the chosen way. Highlighted groups must be read to answer the question.',
    'matrix.title': 'The matrix being stored',
    'panel.tour': 'Questions',
    'panel.compare': 'Side by side',
    'tour.intro': 'Each question selects an implementation and a question.',
    'cmp.aspect': 'Aspect',
  },
  'zh-TW': {
    'impl.label': '實作方式',
    'impl.global': '全域表',
    'impl.acl': 'ACL',
    'impl.caps': 'Capability list',
    'impl.lock': '鎖與鑰匙',
    'impl.global.desc': '整個系統一份 ⟨domain, 物件, 權利⟩ 的清單。簡單，但每次查詢都要掃描它。',
    'impl.acl.desc': '每個物件各自保存 ⟨domain, 權利⟩ 的清單：把矩陣按欄切開。清單跟著物件走。',
    'impl.caps.desc':
      '每個 domain 各自保存 ⟨物件, 權利⟩ 的清單：把矩陣按列切開。每一項 capability 本身就是許可，所以系統必須讓它無法偽造。',
    'impl.lock.desc':
      '每個物件有鎖（一個樣式加上權利），每個 domain 持有鑰匙。鑰匙對得上鎖就能存取——介於兩種清單之間的折衷。',
    'q.label': '問題',
    'q.who': '誰能存取 F2？',
    'q.what': 'D2 能存取什麼？',
    'q.revoke': '撤銷所有人對 F2 的存取權利',
    'q.hint': '標示出來的清單，就是這種設計必須讀取的部分。',
    'cost.summary': '必須檢查的項目：{n} / {total}。',
    'group.global': '全域表',
    'diagram.label': '用所選方式儲存的同一個存取矩陣。標示出來的群組是回答問題必須讀取的部分。',
    'matrix.title': '被儲存的矩陣',
    'panel.tour': '問題',
    'panel.compare': '並排比較',
    'tour.intro': '點選問題，會選定一種實作方式與一個問題。',
    'cmp.aspect': '面向',
  },
});

export type StringKey = keyof (typeof strings)['en'];
