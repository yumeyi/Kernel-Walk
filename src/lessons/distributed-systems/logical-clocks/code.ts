import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of Lamport and vector clocks; not meant to compile. */
export const code = parseMarkedCode(`
every process keeps L = 0 and a vector V of one counter per process   //@init

local event:                                       //@local
    L = L + 1;   V[me] = V[me] + 1

send message m:                                    //@send
    L = L + 1;   V[me] = V[me] + 1
    attach (L, V) to m

receive message m:                                 //@recv
    L = max(L, m.L) + 1
    V = componentwise max(V, m.V);   V[me] = V[me] + 1

total order of events:                             //@order
    sort by (L, process id)
    a happened before b  <=>  V(a) <= V(b) and V(a) != V(b)
`);
