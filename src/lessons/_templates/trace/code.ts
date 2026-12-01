import { parseMarkedCode } from '@/engine/code';

// Tag lines with //@mark; engine steps list the marks to highlight.
export const code = parseMarkedCode(`
int sum = 0;                    //@init
for (int i = 0; i < n; i++)
    sum += a[i];                //@add
`);
