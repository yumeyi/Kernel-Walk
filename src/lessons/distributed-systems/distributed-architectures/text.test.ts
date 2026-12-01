import { strings } from './strings';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('distributed-architectures lesson text', () => {
  it('Fix5: introduce fencing next to split brain', () => {
    expect(content_en).toContain('**fencing**');
  });
  it('Fix8: the prose names the tick button exactly as on screen', () => {
    expect(content_en).toContain(`**${strings.en['act.tick']}** button`);
  });
});
