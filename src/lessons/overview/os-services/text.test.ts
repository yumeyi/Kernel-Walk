import { describe, expect, it } from 'vitest';
import * as fix8_model_ts from './model';

describe('os-services lesson text', () => {
  it('Fix8: expand IPC', () => {
    expect(JSON.stringify(fix8_model_ts)).toContain(
      'Kernel: IPC (interprocess communication) and the network stack.',
    );
    expect(JSON.stringify(fix8_model_ts)).toContain(
      '核心：IPC（interprocess communication，行程間通訊）與網路協定 stack。',
    );
  });
});
