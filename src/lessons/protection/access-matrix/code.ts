import { parseMarkedCode } from '@/engine/code';

/** Pseudocode for the checks the protection system performs; not meant to compile. */
export const code = parseMarkedCode(`
M[domain][object] = set of rights; current = the domain the process runs in  //@init

access(op, obj):
    if op in M[current][obj] or (op + "*") in M[current][obj]: allow  //@access
    else: deny                                       //@access-denied

switch(to):
    if "switch" in M[current][to]: current = to      //@switch
    else: deny                                       //@switch-denied

copy(op, obj, to):                                   // limited copy
    if (op + "*") in M[current][obj]: add op to M[to][obj]   //@copy
    else: deny                                       //@copy-denied

grant(op, obj, to):
    if "owner" in M[current][obj]: add op to M[to][obj]      //@grant
    else: deny                                       //@grant-denied

delete(op, obj, from):
    if "owner" in M[current][obj]: remove op from M[from][obj]      //@delete-owner
    elif "control" in M[current][from]: remove op from M[from][obj] //@delete-control
    else: deny                                       //@delete-denied
`);
