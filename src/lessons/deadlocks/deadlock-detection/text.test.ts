import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { GLOSSARY } from '@/i18n/glossary';
import quiz from './quiz?raw';
import { strings } from './strings';
import ragStrings from '../resource-allocation-graph/strings?raw';

describe('deadlock-detection lesson text', () => {
  it('Fix7: conventions state how an impossible Request is capped', () => {
    expect(conventions_en).toContain('is cut down to that amount');
    expect(conventions_zh).toContain('會被截到這個上限');
  });

  it('Fix13 U06-2: databases do not all abort the cheapest transaction', () => {
    expect(content_en).not.toContain('abort the cheapest transaction');
    expect(content_en).toContain('abort one transaction in the cycle (InnoDB picks a small one)');
    expect(content_zh).not.toContain('成本最低的交易');
    expect(content_zh).toContain('並中止環中的一筆交易（InnoDB 會挑較小的）');
  });
});

// Fix16 L-U12-13 (D5): the Request matrix is 請求 (as in bankers and the RAG lesson), not 要求; the
// assignment edge is 配置邊 (the RAG lesson's term), which the glossary now defines.
describe('deadlock terms (D5)', () => {
  it('names the Request matrix 請求', () => {
    const zh = strings['zh-TW'];
    expect(zh['mx.request']).toBe('Request（請求）');
    expect(zh['in.reqShort']).toBe('請求');
    expect(zh['in.reqCell']).toBe('{p} 對 {r} 的請求');
    expect(quiz).toContain('P3 的請求是空的');
    expect(ragStrings).not.toContain('要求數');
  });
  it('the glossary calls the edges 請求邊 and 配置邊', () => {
    expect(GLOSSARY['request-edge']!['zh-TW']).toBe('請求邊');
    expect(GLOSSARY['assignment-edge']!['zh-TW']).toBe('配置邊');
    expect(JSON.stringify(GLOSSARY)).not.toContain('指派邊');
  });
});
