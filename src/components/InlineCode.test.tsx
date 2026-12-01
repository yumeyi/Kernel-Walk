import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlineCode } from './InlineCode';
import { parseInline } from './inlineMarkup';

const html = (text: string) => render(<InlineCode text={text} />).container.innerHTML;

describe('parseInline', () => {
  it('splits code spans and bold runs', () => {
    expect(parseInline('a `x` **b** c')).toEqual([
      { text: 'a ', code: false, bold: false, italic: false },
      { text: 'x', code: true, bold: false, italic: false },
      { text: ' ', code: false, bold: false, italic: false },
      { text: 'b', code: false, bold: true, italic: false },
      { text: ' c', code: false, bold: false, italic: false },
    ]);
  });

  it('keeps ** inside code literal and allows code inside bold', () => {
    expect(parseInline('`char **argv`')).toEqual([
      { text: 'char **argv', code: true, bold: false, italic: false },
    ]);
    expect(parseInline('**see `fork()`**')).toEqual([
      { text: 'see ', code: false, bold: true, italic: false },
      { text: 'fork()', code: true, bold: true, italic: false },
    ]);
  });

  it('leaves unclosed markers as text', () => {
    expect(parseInline('a ** b')).toEqual([
      { text: 'a ** b', code: false, bold: false, italic: false },
    ]);
    expect(parseInline('**a** b **c')).toEqual([
      { text: 'a', code: false, bold: true, italic: false },
      { text: ' b **c', code: false, bold: false, italic: false },
    ]);
    expect(parseInline('2 ` 3')).toEqual([
      { text: '2 ` 3', code: false, bold: false, italic: false },
    ]);
  });

  it('marks *single asterisks* as italic but keeps arithmetic and pointers literal', () => {
    expect(parseInline('the *other* one')).toEqual([
      { text: 'the ', code: false, bold: false, italic: false },
      { text: 'other', code: false, bold: false, italic: true },
      { text: ' one', code: false, bold: false, italic: false },
    ]);
    for (const lit of ['a * b * c', 'x*y*z', '2 *3', '`char *p`']) {
      expect(parseInline(lit).some((seg) => seg.italic)).toBe(false);
    }
    expect(parseInline('**a *b* c**').map((seg) => [seg.text, seg.bold, seg.italic])).toEqual([
      ['a ', true, false],
      ['b', true, true],
      [' c', true, false],
    ]);
  });
});

describe('InlineCode', () => {
  it('renders strong and code elements, never raw HTML', () => {
    expect(html('**bold** and `code`')).toBe(
      '<strong>bold</strong> and <code class="rounded bg-text/[0.08] px-1 font-mono text-[0.92em]">code</code>',
    );
    expect(html('**<img src=x>**')).toBe('<strong>&lt;img src=x&gt;</strong>');
  });

  it('renders italic runs, including CJK text', () => {
    expect(html('only *you* can')).toBe('only <em>you</em> can');
    expect(html('*位置*（名稱）')).toBe('<em>位置</em>（名稱）');
  });

  it('handles CJK bold next to full-width punctuation', () => {
    expect(html('**保護**控制行程；**安全**則')).toBe(
      '<strong>保護</strong>控制行程；<strong>安全</strong>則',
    );
  });
});
