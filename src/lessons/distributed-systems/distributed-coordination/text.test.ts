import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { code } from './code';
import journaling from '../../fs-implementation/journaling/meta';

describe('distributed-coordination lesson text', () => {
  it('Fix5: 記錄 is the verb', () => {
    expect(content_zh).toContain('記錄決定');
    expect(content_zh).not.toContain('紀錄決定');
  });
  it('Fix9: Ricart–Agrawala says a process in the section defers', () => {
    const src = code.code.split('\n');
    const defer = code.marks['ra-defer']!.map((n) => src[n - 1]!);
    expect(defer.join('\n')).toContain('I am in the section');
    expect(content_en).toContain('including while it is in the section');
    expect(content_zh).toContain('包括自己正在臨界區中時');
  });

  it('Fix11 M2: a request during the section ranks after the holder’s, not later in real time', () => {
    expect(content_en).not.toContain('simply made later');
    expect(content_zh).not.toContain('本來就較晚提出');
    expect(content_en).toContain('the same timestamp and a larger process id');
    expect(content_en).toContain('a request that ranks later may have been sent first');
    expect(content_zh).toContain('時間戳記相同而行程編號較大');
    expect(content_zh).toContain('排序較後的要求可能較早送出');
  });

  it('Fix10 L-x3-04: the journaling link uses that lesson’s title', () => {
    for (const [text, title] of [
      [content_en, journaling.title.en],
      [content_zh, journaling.title['zh-TW']],
    ] as const) {
      const label = /<LessonLink id="journaling">([^<]+)<\/LessonLink>/.exec(text)![1]!;
      expect(title.startsWith(label)).toBe(true);
    }
  });

  it('Fix13 L-distributed-coordination-01: ZooKeeper uses Zab, not Paxos or Raft', () => {
    expect(content_en).toContain('(Paxos in Chubby, Zab in ZooKeeper, Raft in etcd)');
    expect(content_zh).toContain('（Chubby 用 Paxos、ZooKeeper 用 Zab、etcd 用 Raft）');
  });

  it('Fix14 L-distributed-coordination-01: zh matches en (write the log before acting, no replay claim)', () => {
    expect(content_en).toContain('persist decisions to an append-only log before acting on them');
    expect(content_zh).toContain('也會先在只能附加的持久化日誌中記錄決定，再依決定行動');
    expect(content_zh).not.toContain('重播尚未落實的狀態');
  });
});
