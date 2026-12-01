import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { FILE, READ_SIZE } from './engine';

describe('fs-open-read-path lesson text', () => {
  it('Fix6: conventions give the file the two data blocks the model has', () => {
    expect(FILE.blocks).toHaveLength(2);
    expect(READ_SIZE).toBe(100);
    expect(conventionsEn).toContain(`The file is ${FILE.size} bytes in two data blocks`);
    expect(conventionsEn).not.toContain('the file’s data is one block');
    expect(conventionsZh).toContain(`檔案有 ${FILE.size} 位元組、占兩個資料區塊`);
    expect(conventionsZh).not.toContain('檔案資料也只有一個區塊');
  });

  it('Fix13 L-fs-open-read-path-01: every directory on the path needs search (x) permission', () => {
    expect(contentEn).toContain(
      'the caller has search permission on it, the `x` bit, or `open()` fails with `EACCES`',
    );
    expect(contentEn).toContain('show only this final check');
    expect(contentZh).toContain(
      '核心也會檢查呼叫者對它有搜尋權限，即 `x` 位元，否則 `open()` 以 `EACCES` 失敗',
    );
    expect(contentZh).toContain('只呈現這最後一次檢查');
  });
});
