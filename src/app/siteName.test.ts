import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import en from '@/i18n/en.json';
import zh from '@/i18n/zh-TW.json';
import { REPO_URL } from './LocaleLayout';

// The site was renamed from "OS Explorer" (a name used by an existing map brand) to "Kernel Walk".
// index.html is static, so its title and social tags must be kept in step with app.title by hand.
const NAME = en['app.title'];

describe('site name', () => {
  it('is the same in both locales, index.html and the repo URL', () => {
    expect(NAME).toBe('Kernel Walk');
    expect(zh['app.title']).toBe(NAME);
    expect(html).toContain(`<title>${NAME}</title>`);
    expect(html).toContain(`<meta property="og:site_name" content="${NAME}" />`);
    expect(html).toContain(`<meta property="og:title" content="${NAME}" />`);
    expect(REPO_URL).toBe('https://github.com/yumeyi/Kernel-Walk');
    for (const m of html.matchAll(/https:\/\/yumeyi\.github\.io\/([^/"]+)\//g))
      expect(m[1]).toBe('Kernel-Walk');
  });

  it('the old name does not come back', () => {
    for (const text of [html, JSON.stringify(en), JSON.stringify(zh), REPO_URL])
      expect(text).not.toMatch(/OS[ -]?Explorer/i);
  });
});
