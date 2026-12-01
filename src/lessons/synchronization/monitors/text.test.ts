import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';

describe('monitors lesson text', () => {
  it('Fix5: zh-TW glosses monitor in Chinese, not English', () => {
    expect(content_zh).toContain('**monitor**（監視器，');
    expect(content_zh).not.toContain('**monitor**（monitor，');
  });
});
