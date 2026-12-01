import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { strings } from './strings';

describe('sockets lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('**阻塞**（block）到有用戶端');
    expect(content_zh).not.toContain('**阻塞**（blocking）到有用戶端');
  });
  it('Fix10 L-sockets-01: since 6.5, 5 SYN retries 1 s apart and 10 retries (~131 s) before ETIMEDOUT', () => {
    // ip-sysctl: tcp_syn_linear_timeouts = 4 gives RTOs 1, 1, 1, 1, 1, 2, 4, …; tcp_write_timeout()
    // adds the linear timeouts to tcp_syn_retries (6)
    expect(strings.en['backlog.retry']).toContain('the first 5 retries come 1 s apart');
    expect(strings.en['backlog.retry']).toContain('after 10 retries, about 131 s');
    expect(strings['zh-TW']['backlog.retry']).toContain('前 5 次重送都相隔 1 秒');
    expect(strings['zh-TW']['backlog.retry']).toContain('共重送 10 次、約 131 秒');
  });

  it('Fix13 L-sockets-01: a connected UDP socket also accepts datagrams only from its peer', () => {
    expect(content_en).toContain('datagrams go there by default and are accepted only from it');
    expect(content_zh).toContain('預設送往它，也只接收它送來的資料報');
    expect(content_en).not.toContain('only sets a default peer');
    expect(content_zh).not.toContain('只是設定預設的對端');
  });

  it('Fix14 L-sockets-01: the states are RFC 9293 names; ss abbreviates `ESTABLISHED` to ESTAB', () => {
    expect(content_en).not.toContain('by the names `ss -t` prints');
    expect(content_en).toContain('abbreviates `ESTABLISHED` to `ESTAB`');
    expect(content_zh).not.toContain('名稱和 `ss -t` 印出的相同');
    expect(content_zh).toContain('只把 `ESTABLISHED` 縮寫成 `ESTAB`');
  });
});
