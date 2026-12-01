import { parseMarkedCode } from '@/engine/code';

/** Pseudocode for the four revocation schemes; not meant to compile. */
export const code = parseMarkedCode(`
cap = { holder, entry, key, stale };  master_key = 1;  denied = {}   //@init

grant(from, to):                                      //@grant
    new cap for "to"; copies share the entry/group of the source     //@grant

use(dom):                                             //@use
    ok = cap exists and not cap.stale                                //@use
         and (cap.key == master_key  when using keys)                //@use-key

tick():                                               //@tick
    reacquisition only: every capability except the owner's expires                //@tick

reacquire(dom):                                       //@reacquire
    if dom in denied: delete cap   else: cap.stale = false           //@reacquire

revoke(target):
    reacquisition:  denied.add(target)                // delayed     //@revoke-reacq
    back-pointers:  delete every cap held by target   // selective  //@revoke-back
    indirection:    delete the target's table entry   // its copies too //@revoke-indirect
    keys:           master_key += 1                   // everyone    //@revoke-key
`);
