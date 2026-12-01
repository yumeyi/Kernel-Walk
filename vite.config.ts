/// <reference types="vitest/config" />
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import { fileURLToPath, URL } from 'node:url';

const LESSONS_DIR = fileURLToPath(new URL('./src/lessons', import.meta.url));

/** lesson id → ids captured by `pattern` across both locales' MDX prose and conventions (folder name = lesson id). */
function scanMdx(ctx: { addWatchFile(file: string): void }, pattern: RegExp) {
  const out = new Map<string, Set<string>>();
  for (const chapter of readdirSync(LESSONS_DIR)) {
    const chapterDir = join(LESSONS_DIR, chapter);
    if (chapter.startsWith('_') || !statSync(chapterDir).isDirectory()) continue;
    for (const lesson of readdirSync(chapterDir)) {
      const ids = new Set<string>();
      for (const name of ['content', 'conventions'])
        for (const locale of ['en', 'zh-TW']) {
          const file = join(chapterDir, lesson, `${name}.${locale}.mdx`);
          if (!existsSync(file)) continue;
          ctx.addWatchFile(file);
          for (const m of readFileSync(file, 'utf8').matchAll(pattern)) ids.add(m[1]!);
        }
      if (ids.size > 0) out.set(lesson, ids);
    }
  }
  return out;
}

/** A virtual module whose default export is computed once from the lesson MDX at build time. */
function virtualMdxIndex(
  id: string,
  pattern: RegExp,
  shape: (byLesson: Map<string, Set<string>>) => Record<string, string[]>,
): Plugin {
  const resolved = `\0${id}`;
  return {
    name: id.replace(/^virtual:/, ''),
    resolveId: (source) => (source === id ? resolved : undefined),
    load(source) {
      if (source !== resolved) return;
      return `export default ${JSON.stringify(shape(scanMdx(this, pattern)))};`;
    },
  };
}

/**
 * `virtual:lesson-links`: lesson id → lesson ids its prose links to via `<LessonLink id="..." />`
 * (both locales). Computed at build time so the course map does not download every MDX source.
 * Checked against the raw MDX by src/lessons/lessonGraph.test.ts.
 */
const lessonLinks = () =>
  virtualMdxIndex('virtual:lesson-links', /<LessonLink\s[^>]*?id="([^"]+)"/g, (byLesson) =>
    Object.fromEntries([...byLesson].map(([lesson, ids]) => [lesson, [...ids].sort()])),
  );

/**
 * `virtual:term-index`: glossary term id → lesson ids whose prose (either locale) uses it via
 * `<Term id="..." />`, so the glossary page does not download every MDX source.
 * Checked against the raw MDX by src/lessons/termIndex.test.ts.
 */
const termIndex = () =>
  virtualMdxIndex('virtual:term-index', /<Term\s[^>]*?id="([^"]+)"/g, (byLesson) => {
    const out: Record<string, string[]> = {};
    for (const [lesson, terms] of byLesson) for (const t of terms) (out[t] ??= []).push(lesson);
    for (const list of Object.values(out)) list.sort();
    return out;
  });

/**
 * @mdx-js/rollup strips the query before matching the extension, so `content.mdx?raw` (used by the
 * registry and index tests) would be compiled to a component instead of staying text.
 * Vitest 4's module runner runs plugin transforms on such ids, so skip any id that carries a query.
 */
function mdxSource(): Plugin {
  const inner = mdx({ remarkPlugins: [remarkGfm] });
  return {
    ...(inner as Plugin),
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('?')) return undefined;
      return inner.transform(code, id);
    },
  };
}

const FONT_PACKAGE_PREFIX = 'node_modules/@fontsource-variable/';
const LICENSE_FILENAMES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE'];
/**
 * Dev dependencies whose own code is copied into the build output, with what they contribute.
 * tailwindcss: the Preflight base styles in the CSS bundle; vite: the module-preload polyfill
 * and `__vitePreload` helper in the JS bundle. Vite's LICENSE.md also lists the licenses of
 * Vite's own bundled tools, which never reach the site, so only its core section is kept.
 */
const BUNDLED_BUILD_PACKAGES: Record<string, { note: string; section?: (text: string) => string }> =
  {
    'node_modules/tailwindcss': { note: 'Preflight base styles in the CSS bundle' },
    'node_modules/vite': {
      note: 'module-preload polyfill and preload helper in the JS bundle',
      section: (text) => text.split(/^# Licenses of bundled dependencies/m)[0],
    },
  };

function buildThirdPartyLicenses(rootDir: string): string {
  const lockPath = join(rootDir, 'package-lock.json');
  const lock = JSON.parse(readFileSync(lockPath, 'utf8')) as {
    packages?: Record<string, { dev?: boolean }>;
  };
  const dirs = Object.entries(lock.packages ?? {})
    .filter(
      ([k, v]) =>
        k.startsWith('node_modules/') &&
        (!v.dev || k.startsWith(FONT_PACKAGE_PREFIX) || k in BUNDLED_BUILD_PACKAGES),
    )
    .map(([k]) => k);

  const entries: {
    name: string;
    version: string;
    license: string;
    source: string;
    note?: string;
    text: string;
  }[] = [];

  for (const relDir of dirs) {
    const pkgDir = join(rootDir, relDir);
    const pkgJsonPath = join(pkgDir, 'package.json');
    if (!existsSync(pkgJsonPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8')) as {
      name?: string;
      version?: string;
      license?: string;
      homepage?: string;
      repository?: string | { url?: string };
    };
    const licFile = LICENSE_FILENAMES.map((f) => join(pkgDir, f)).find((p) => existsSync(p));
    if (!licFile) continue;
    const build = BUNDLED_BUILD_PACKAGES[relDir];
    const licText = readFileSync(licFile, 'utf8');
    const repo = typeof pkg.repository === 'string' ? pkg.repository : (pkg.repository?.url ?? '');
    entries.push({
      name: pkg.name ?? relDir.replace(/^node_modules\//, ''),
      version: pkg.version ?? '',
      license: pkg.license ?? 'Unknown',
      source: pkg.homepage || repo,
      note: build?.note,
      text: (build?.section ? build.section(licText) : licText).trim(),
    });
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));

  const header = [
    'Kernel Walk — Third-Party Software & Font Licenses',
    '==================================================',
    '',
    'The production build of Kernel Walk bundles the open-source runtime libraries',
    '(MIT), code emitted by the build tools (Tailwind CSS base styles, Vite loader',
    'helpers; MIT) and self-hosted variable fonts (SIL Open Font License 1.1)',
    'listed below.',
    '',
  ].join('\n');

  const body = entries
    .map((e) => {
      const lines = [`=== ${e.name}@${e.version} (${e.license}) ===`];
      if (e.source) lines.push(`Source: ${e.source}`);
      if (e.note) lines.push(`Included: ${e.note}`);
      lines.push('', e.text);
      return lines.join('\n');
    })
    .join('\n\n---------------------------------------------------------------------------\n\n');

  return `${header}\n${body}\n`;
}

/**
 * Emit `THIRD_PARTY_LICENSES.txt` alongside the production bundle (and serve it in dev) so
 * MIT runtime dependencies, build-tool code copied into the bundle (BUNDLED_BUILD_PACKAGES) and
 * SIL OFL 1.1 self-hosted fonts carry their required notices.
 */
function thirdPartyLicenses(): Plugin {
  const rootDir = fileURLToPath(new URL('.', import.meta.url));
  let cached: string | null = null;
  const getText = () => (cached ??= buildThirdPartyLicenses(rootDir));

  return {
    name: 'third-party-licenses',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        if (pathname === '/THIRD_PARTY_LICENSES.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(getText());
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'THIRD_PARTY_LICENSES.txt',
        source: getText(),
      });
    },
  };
}

export default defineConfig({
  // Relative base + hash routing lets the build run from any GitHub Pages sub-path.
  base: './',
  plugins: [
    mdxSource(),
    react({ include: /\.(mdx|tsx?)$/ }),
    lessonLinks(),
    termIndex(),
    thirdPartyLicenses(),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        // React and the router change far less often than lessons: a separate chunk stays cached
        // across content deploys and keeps the entry chunk under the 500 kB warning.
        manualChunks: (id) =>
          /\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)\//.test(
            id,
          )
            ? 'vendor'
            : undefined,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
