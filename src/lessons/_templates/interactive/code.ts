import { parseMarkedCode } from '@/engine/code';

export const code = parseMarkedCode(`
int counter = 0;                //@init
void inc(void) { counter++; }   //@inc
void dec(void) { counter--; }   //@dec
`);
