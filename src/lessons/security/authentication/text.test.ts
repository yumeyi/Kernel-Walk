import quiz from './quiz';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { ACCOUNTS, DICTIONARY, simulate } from './engine';
import { strings } from './strings';

describe('authentication lesson text', () => {
  it('Fix9: conventions state that unsalted guessing hashes the dictionary once', () => {
    const t = simulate({ scheme: 'hash', attack: 'guess', mfa: false });
    expect(t.at(-1)!.state.hashes).toBe(DICTIONARY.length);
    expect(conventions_en).toContain(
      `hashes the dictionary once (${DICTIONARY.length} hash computations)`,
    );
    expect(conventions_zh).toContain(`只把字典雜湊一次（${DICTIONARY.length} 次雜湊運算）`);
  });
  it('Fix9: the first step names the column as the table header does', () => {
    expect(strings.en['step.init']).toContain(`“${strings.en['col.stored']}” column`);
    expect(strings['zh-TW']['step.init']).toContain(`「${strings['zh-TW']['col.stored']}」欄`);
  });

  it('Fix10 L-authentication-01, U12-2: “neither” names the attacks; Dave’s password is not in the word list', () => {
    expect(content_en).toContain('Neither attack works against a password that is not guessable');
    expect(content_zh).toContain('兩種攻擊都破不了猜不到的密碼');
    const dave = ACCOUNTS.find((u) => u.name === 'dave')!;
    expect(DICTIONARY).not.toContain(dave.password);
    expect(content_en).not.toContain('long random password');
    expect(content_zh).not.toContain('長隨機密碼');
  });

  it('Fix10 L-authentication-02: NIST (dated, -4) and OWASP are cited separately', () => {
    expect(meta.references.join('; ')).toContain('NIST SP 800-63B-4 (2025)');
    expect(content_en).toContain('NIST Special Publication 800-63B-4 (2025) requires a salted');
    expect(content_en).toContain('OWASP recommends a memory-hard');
    expect(content_zh).toContain('NIST Special Publication 800-63B-4（2025）要求');
    expect(content_zh).toContain('OWASP 則建議使用耗記憶體的雜湊');
    for (const t of [content_en, content_zh]) expect(t).not.toMatch(/\(NIST SP 800-63B[,、]/);
  });

  it('Fix13 L-authentication-01/02: a real slow-hash login costs tens to hundreds of ms; zh says a billion too', () => {
    expect(content_en).not.toContain('One login costs the server a few milliseconds');
    expect(content_en).toContain('tens to hundreds of milliseconds');
    expect(content_zh).not.toContain('只花幾毫秒');
    expect(content_zh).not.toContain('數十億次猜測');
    expect(content_zh).toContain('一次登入只花伺服器數十到數百毫秒；十億次猜測');
  });

  it('Fix14 D11 (R2 doubt 2): Q2 does not call 1000 toy hashes “a few milliseconds”', () => {
    const all = JSON.stringify(quiz);
    expect(all).not.toContain('a few milliseconds');
    expect(all).not.toContain('約數毫秒');
    expect(all).toContain('well under a millisecond in this toy model');
    expect(all).toContain('在這個玩具模型中遠不到 1 毫秒');
  });
});
