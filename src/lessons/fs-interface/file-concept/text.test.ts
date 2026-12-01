import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { FIELDS } from './model';
import permissionsMeta from '../file-permissions/meta';

describe('file-concept lesson text', () => {
  it('Fix10 L-file-concept-01: links to file-permissions use its current title', () => {
    const title = permissionsMeta.title.en;
    expect(title).toBe('Permissions and ACLs');
    expect(content_en).toContain(`<LessonLink id="file-permissions">${title}</LessonLink>`);
    expect(content_en).not.toContain('File Permissions');
    expect(JSON.stringify(FIELDS)).toContain(`(full treatment in ${title})`);
    expect(JSON.stringify(FIELDS)).not.toContain('File Permissions');
  });
});
