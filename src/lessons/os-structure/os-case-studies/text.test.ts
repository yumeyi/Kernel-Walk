import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import * as model from './model';
import quiz from './quiz';

describe('os-case-studies lesson text', () => {
  it('Fix7: expand HAL at its first use in the prose', () => {
    expect(fix7_content_en_mdx).toContain('**HAL** (hardware abstraction layer)');
    expect(fix7_content_zh_TW_mdx).toContain('**HAL**（hardware abstraction layer，硬體抽象層）');
  });
  it('Fix9: zh keeps “open-source kernels whose source you can read”; AIDL is expanded', () => {
    expect(fix7_content_zh_TW_mdx).toContain('是開放原始碼的核心，原始碼可以直接閱讀');
    const all = JSON.stringify(model);
    expect(all).toContain('AIDL (Android Interface Definition Language)');
    expect(all).toContain('AIDL（Android Interface Definition Language，Android 介面定義語言）');
  });
  it('Fix10 L-os-case-studies-01: the Mac move to Apple silicon began in 2020 and finished in 2023', () => {
    expect(fix7_content_en_mdx).toContain('the transition finished in 2023');
    expect(fix7_content_zh_TW_mdx).toContain('2023 年完成轉換');
    expect(fix7_content_en_mdx).not.toContain('from 2006 to 2020');
  });
  it('Fix10 U01-3 / Fix14 U01 doubt 2: Binder left staging for the main tree in 3.19', () => {
    const q = JSON.stringify(quiz);
    expect(q).toContain('in the main kernel tree (outside staging) since Linux 3.19');
    expect(q).not.toContain('in mainline Linux since 3.19');
    expect(q).toContain('自 Linux 3.19 起移出 staging、進入正式核心樹');
  });
});
