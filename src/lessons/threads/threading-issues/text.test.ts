import { describe, expect, it } from 'vitest';
import { strings } from './strings';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';
import { codeFor } from './code';

describe('threading-issues lesson text', () => {
  it('Fix8: narration names the child as the screen does (Process 2), not P2', () => {
    for (const loc of ['en', 'zh-TW'] as const)
      for (const [k, v] of Object.entries(strings[loc]))
        expect(v, `${loc}:${k}`).not.toMatch(/\bP[12]\b/);
    expect(strings.en['proc.title']).toBe('Process {n}');
    expect(strings['zh-TW']['proc.title']).toBe('行程 {n}');
  });
  it('Fix10 L-threading-issues-01: TLS is not claimed to be safe from other threads’ writes', () => {
    // other threads can still reach a TLS variable through a pointer (Q4 explanation)
    const q = JSON.stringify(quiz);
    expect(q).not.toContain('other threads cannot overwrite');
    expect(q).not.toContain('其他執行緒不會覆寫它');
    expect(content_en).not.toContain('cannot be overwritten by another thread');
    expect(content_zh).not.toContain('它不會被其他執行緒覆寫');
  });

  it('Fix11 L: the forked child of a threaded process execs with an async-signal-safe call', () => {
    const { code, marks } = codeFor('fork');
    const exec = marks['exec']!.map((n) => code.split('\n')[n - 1]!).join('\n');
    expect(exec).not.toMatch(/\bexec[lv]p\(/);
    expect(exec).toContain('execl("/bin/echo"');
  });

  it('Fix14 L-threading-issues-01: POSIX allows only three async-cancel-safe calls', () => {
    expect(content_en).toContain(
      'call only `pthread_cancel()`, `pthread_setcancelstate()` and `pthread_setcanceltype()`',
    );
    expect(content_en).toContain('The example breaks this rule on purpose by taking a mutex.');
    expect(content_zh).toContain(
      '只能呼叫 `pthread_cancel()`、`pthread_setcancelstate()` 與 `pthread_setcanceltype()`',
    );
    expect(strings.en['async.hang']).not.toContain(
      'almost never safe unless the thread holds no resources',
    );
    expect(strings.en['async.hang']).toContain(
      'only safe for code that calls no library functions',
    );
    expect(strings['zh-TW']['async.hang']).toContain('只適用於不呼叫函式庫函式的程式碼');
  });
  it('Fix14 L-threading-issues-02: asynchronous cancellation is usually, not always, immediate', () => {
    expect(content_en).not.toContain('terminates the target at once');
    expect(content_en).toContain('usually immediately');
    expect(content_zh).not.toContain('會立刻終止目標');
    expect(content_zh).toContain('通常是立刻');
    expect(codeFor('async').code).toContain('/* usually takes effect immediately */');
    expect(strings.en['async.cancel']).toContain('usually terminated on the spot');
    expect(strings['zh-TW']['async.cancel']).toContain('通常會當場被終止');
  });
});
