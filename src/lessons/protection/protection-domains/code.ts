import { parseMarkedCode } from '@/engine/code';

/** Pseudocode for what the hardware and the kernel check; not meant to compile. */
export const code = parseMarkedCode(`
state: ring (CPL) = 3, euid = 1000                  //@init

touch(object):                                      //@touch
    if ring <= object.ring: allow                   //@touch
    else: raise protection fault (#GP / #PF)        //@fault-touch

call_gate(gate):                                    //@call
    if gate.ring > ring: reject (gates lead inward) //@outward
    push (ring, euid); ring = gate.ring             //@call

jump(target_ring):
    if target_ring < ring: raise fault              //@fault-jump

return():                                           //@ret
    (ring, euid) = pop()                            //@ret

exec(program):                                      //@exec
    if program.setuid: euid = program.owner         //@exec-setuid
    ring stays 3                                    //@exec

open(file):
    if euid == 0 or euid == file.owner: allow       //@file
    else: fail with EACCES                          //@file-denied
`);
