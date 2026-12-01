import type { MessageKind } from '@/system/engine';

/** Message colors: control flow, data movement, interrupts (shared by the stage and its caption). */
export const KIND_COLOR: Record<MessageKind, string> = {
  control: 'rgb(var(--accent))',
  data: 'rgb(var(--text))',
  interrupt: 'rgb(var(--warn))',
};
