import { createContext, useContext, type ReactNode } from 'react';

/**
 * The lesson's conventions (the rules its model follows) (from `conventions.<locale>.mdx`), provided by the
 * lesson page so every `Workbench` can show it as a side tab without each lesson wiring it in.
 */
export const ConventionsContext = createContext<ReactNode>(null);

export const useConventions = () => useContext(ConventionsContext);
