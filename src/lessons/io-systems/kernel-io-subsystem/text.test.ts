import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { strings } from './strings';
import quiz from './quiz?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { compareAll } from './engine';
import { PRESETS } from './presets';

describe('kernel-io-subsystem lesson text', () => {
  it('Fix5: sense keys are SCSI; NVMe reports status codes', () => {
    expect(content_en).toContain('completion-queue entry');
    expect(content_en).not.toContain('SCSI/NVMe drivers decode');
  });

  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('鎖定，後面排隊的行程都得苦苦阻塞（block）直到整份文件');
    expect(content_zh).not.toContain('鎖定，後面排隊的行程都得苦苦阻塞（blocking）直到整份文件');
    expect(quiz).toContain('ooling，行程必須長時間阻塞（block）等待慢速印表');
    expect(quiz).not.toContain('ooling，行程必須長時間阻塞（blocking）等待慢速印表');
  });

  it('Fix7: conventions name things as on screen, with no simulator variables', () => {
    for (const text of [conventions_en, conventions_zh])
      expect(text).not.toMatch(/totalTime|maxRetries/);
  });

  it('Fix7: conventions say the spool disk writes one job at a time', () => {
    expect(conventions_en).toContain('The spool disk writes one job at a time');
    expect(conventions_zh).toContain('spool 磁碟一次只寫一個工作');
  });

  it('Fix7: zh has the singular EIO narration for zero retries', () => {
    expect(strings['zh-TW']['step.ec.eio.one']).toContain('不允許重試');
  });

  it('Fix10 U09-2: a failed attempt is a sense error, not called transient (the fault may be permanent)', () => {
    expect(strings.en['step.ec.readFail']).not.toContain('transient');
    expect(strings['zh-TW']['step.ec.readFail']).not.toContain('暫時性');
  });
  it('Fix10 L-gap-08: device power states and batching I/O so devices can sleep', () => {
    expect(content_en).toContain('**Device power management**');
    expect(content_en).toContain('the device can stay asleep longer');
    expect(content_zh).toContain('**裝置電源管理**');
    expect(content_zh).toContain('裝置就能睡得更久');
  });

  it('Fix13 M-io-interface-01: the conventions say the millisecond copy times are illustrative', () => {
    expect(conventions_en).toContain(
      'a real system call costs a few hundred nanoseconds and copying a 4 KiB buffer about a microsecond',
    );
    expect(conventions_zh).toContain('真實的系統呼叫約數百奈秒，複製 4 KiB 緩衝區約一微秒');
  });
  it('Fix14 M-kernel-io-subsystem-01: Q2 explains 36 ms as 5 × 6 + 3 + 3, not prime + 5 × 6', () => {
    expect(quiz).not.toContain('ms prime +');
    expect(quiz).not.toContain('起始讀取 `6 ms` 加上');
    expect(quiz).toContain('`30 + 3 + 3 = 36 ms`');
    // the formula that the old text implied (prime + n × device) fails on the classic preset
    const classic = compareAll(PRESETS.find((p) => p.id === 'classic')!.input);
    expect(classic.buffering.timelines.double.summary.totalTime).toBe(41);
    const copyHeavy = compareAll(PRESETS.find((p) => p.id === 'double-wins')!.input);
    expect(copyHeavy.buffering.timelines.double.summary.totalTime).toBe(5 * 6 + 3 + 3);
  });

  it('Fix14 L-kernel-io-subsystem-02: Linux drivers retry or fail; the drive reallocates bad sectors', () => {
    expect(content_en).not.toContain('remap a sector');
    expect(content_zh).not.toContain('重映壞區');
    expect(content_en).toContain('reallocating a bad sector is left to the drive’s own firmware');
    expect(content_zh).toContain('壞磁區的重新配置交由磁碟機韌體自己處理');
  });
});
