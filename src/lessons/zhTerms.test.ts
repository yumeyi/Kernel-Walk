import { describe, expect, it } from 'vitest';
import { TERM_ALLOWED, type TermAllow } from './zhTerms.allow';
import { formatFinding, scanZhTerms, type TermFinding } from './zhTerms.scan';

/** zh text across the app: lessons, System in Motion, app shell, components, i18n (CONTENT_GUIDE §2). */
const sources = import.meta.glob<string>(
  [
    '/src/**/*.{ts,tsx}',
    '/src/**/*.zh-TW.mdx',
    '/src/i18n/zh-TW.json',
    '!/src/**/*.test.*',
    '!/src/**/*.d.ts',
    '!/src/**/_templates/**',
    // The rule table and the allow-list quote the flagged terms themselves.
    '!/src/lessons/zhTerms.{scan,allow}.ts',
  ],
  { query: '?raw', import: 'default', eager: true },
);

const findings = Object.entries(sources).flatMap(([path, src]) => scanZhTerms(path.slice(1), src));

const allows = (a: TermAllow, f: TermFinding) =>
  a.file === f.file && a.rule === f.rule && f.snippet.includes(a.snippet);

describe('zh-TW terminology (zhTerms.scan.ts)', () => {
  it('scans the zh text of lessons, System in Motion, the app and i18n', () => {
    const files = Object.keys(sources);
    for (const dir of ['lessons', 'system', 'app', 'i18n'])
      expect(files.some((f) => f.startsWith(`/src/${dir}/`))).toBe(true);
    expect(files).toContain('/src/i18n/zh-TW.json');
    expect(files).toContain('/src/i18n/glossary.ts');
    expect(files.some((f) => f.endsWith('.zh-TW.mdx'))).toBe(true);
  });

  it('finds no old or competing term (fix the text, or `// term-ok: <reason>` / zhTerms.allow.ts)', () => {
    const bad = findings.filter((f) => !TERM_ALLOWED.some((a) => allows(a, f)));
    expect(bad.map(formatFinding)).toEqual([]);
  });

  it('every allow-listed entry has a reason and still matches a finding (remove it once fixed)', () => {
    expect(TERM_ALLOWED.filter((a) => !a.reason.trim())).toEqual([]);
    expect(TERM_ALLOWED.filter((a) => !findings.some((f) => allows(a, f)))).toEqual([]);
  });
});

describe('scanZhTerms', () => {
  const mdx = (text: string, file = 'src/lessons/memory/x/content.zh-TW.mdx') =>
    scanZhTerms(file, text).map((f) => f.rule);
  const ts = (src: string) =>
    scanZhTerms('src/lessons/memory/x/strings.ts', src).map((f) => f.rule);

  it('flags old forms', () => {
    expect(mdx('查頁表找到 frame。')).toEqual(['page-頁表']);
    expect(mdx('檔案的中繼資料存在 inode。')).toEqual(['metadata']);
    expect(mdx('換出的 page 寫進置換區。')).toEqual(['swap-置換']);
    expect(mdx('等待的執行緒在迴圈裡空轉。')).toEqual(['spin-空轉']);
    expect(mdx('行程被擋住，直到 I/O 完成。')).toEqual(['blocked-被擋住']);
    expect(mdx('每個行程在自己的保護網域執行。')).toEqual(['domain-網域']);
    expect(mdx('發生分頁錯誤時')).toEqual(['page-分頁錯誤']);
    expect(mdx('由檔案支撐的 page')).toEqual(['backed-支撐']);
  });

  it('does not flag the allowed forms', () => {
    expect(mdx('第一次出現寫 page（分頁），之後寫 page。')).toEqual([]);
    expect(mdx('ISR（interrupt service routine，中斷處理常式）先執行。')).toEqual([]);
    expect(mdx('用互斥鎖（mutex）保護臨界區。')).toEqual([]);
    expect(mdx('一頁 4 KiB，每頁一個 PTE，第 3 頁不在記憶體。')).toEqual([]);
    expect(mdx('切到「比較」頁籤；這個網頁。')).toEqual([]);
    expect(mdx('等待時 CPU 閒置空轉。')).toEqual([]);
    expect(mdx('呼叫 `mutex_lock()` 查 `頁表`。')).toEqual([]);
    expect(mdx('```c\n// 頁表\n```\n<Term id="頁表" first />')).toEqual([]);
    expect(mdx('記憶體管理方式；中文稱記憶體分頁。')).toEqual([]); // Fix10 X1-2
  });

  it('a 中文稱 prefix exempts only a short compound right after it (Fix10 X1-2)', () => {
    expect(mdx('中文稱記憶體分頁')).toEqual([]);
    expect(mdx('中文稱這個機制為一種分頁')).toEqual(['page-分頁']);
  });

  it('applies per-file skips (flash pages in nvm-ssd)', () => {
    expect(mdx('寫進新的實體頁', 'src/lessons/storage/nvm-ssd/content.zh-TW.mdx')).toEqual([]);
    expect(mdx('寫進新的實體頁')).toEqual(['page-實體分頁']);
  });

  it('reads zh literals and zh-TW blocks in .ts, not keys, English or zhGloss', () => {
    expect(ts(`const s = { en: { a: 'page table' }, 'zh-TW': { a: '查頁表' } };`)).toEqual([
      'page-頁表',
    ]);
    expect(ts(`const s = { 'zh-TW': { a: 'mutex' } };`)).toEqual(['mutex']);
    expect(ts(`const e = { 'zh-TW': 'page table', zhGloss: '頁表' };`)).toEqual([]);
    expect(ts(`const en = 'pipe and mutex';`)).toEqual([]);
  });

  it('skips term-ok lines and the line after a lone term-ok comment', () => {
    expect(ts(`const a = '查頁表'; // term-ok: quoted old term`)).toEqual([]);
    expect(ts(`// term-ok: quoted old term\nconst a = '查頁表';`)).toEqual([]);
    expect(ts(`// term-ok: next line only\nconst a = '查頁表';\nconst b = '查頁表';`)).toEqual([
      'page-頁表',
    ]);
  });

  it('reports file, line, rule, snippet and suggestion', () => {
    const [f] = scanZhTerms('src/i18n/zh-TW.json', '{\n  "a": "x",\n  "b": "發生分頁錯誤"\n}');
    expect(f && formatFinding(f)).toBe(
      'src/i18n/zh-TW.json:3: page-分頁錯誤 發生分頁錯誤  → page fault（soft／hard page fault）',
    );
  });
});

describe('zh-TW glosses', () => {
  it('no English term is glossed with itself, e.g. "monitor（monitor，" (Fix5)', () => {
    const self = /([A-Za-z][A-Za-z -]{2,40}?)[*_`]*（\s*([A-Za-z][A-Za-z -]{2,40}?)\s*[；，）]/g;
    const bad = Object.entries(sources)
      .filter(([path]) => path.endsWith('.zh-TW.mdx'))
      .flatMap(([path, src]) =>
        [...src.matchAll(self)]
          .filter(([, a, b]) => {
            const [x, y] = [(a ?? '').trim().toLowerCase(), (b ?? '').trim().toLowerCase()];
            return x === y || x.endsWith(` ${y}`);
          })
          .map(([m]) => `${path}: ${m}`),
      );
    expect(bad).toEqual([]);
    expect('**monitor**（monitor，'.match(self)).not.toBeNull();
  });
});
