import { createContext } from 'react';

/**
 * Brings the lesson's interactive area into view. Provided by the lesson page so the try-it
 * callouts (`<Note kind="tip">`) in the prose below can send the reader back up to act on them.
 */
export const TryItJumpContext = createContext<(() => void) | null>(null);
