declare module 'virtual:lesson-links' {
  /** lesson id → lesson ids its prose links to (see `lessonLinks` in vite.config.ts). */
  const links: Record<string, string[]>;
  export default links;
}

declare module 'virtual:term-index' {
  /** glossary term id → lesson ids whose prose uses it (see `termIndex` in vite.config.ts). */
  const index: Record<string, string[]>;
  export default index;
}
