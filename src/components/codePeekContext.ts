import { createContext, useContext } from 'react';
import type { CodeLang } from './highlightC';

/** What a `CodePanel` reports to its `Workbench` so phones can show the current lines inline. */
export interface CodePeekData {
  /** The side-panel tab the listing lives in. */
  panel: string;
  title?: string;
  lang: CodeLang;
  /** Current lines as [line number, source text]. */
  lines: [number, string][];
}

export interface CodePeekApi {
  /** Report (serialized `CodePeekData`, so unchanged reports are cheap no-ops) or clear (null). */
  report: (key: string, data: string | null) => void;
}

export const CodePeekContext = createContext<CodePeekApi | null>(null);
/** Id of the Workbench tab a component is rendered in. */
export const PanelIdContext = createContext<string | null>(null);

export const useCodePeek = () => useContext(CodePeekContext);
export const usePanelId = () => useContext(PanelIdContext);
