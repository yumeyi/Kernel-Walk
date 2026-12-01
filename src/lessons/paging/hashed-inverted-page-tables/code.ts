import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C for the three lookups. Not meant to compile. */
export const code = {
  hashed: parseMarkedCode(`
frame_t lookup_hashed(struct proc *p, vpn_t vpn) {
    struct node *n = p->bucket[vpn % NBUCKETS];    /* hash the page number */ //@h-hash
    for (; n != NULL; n = n->next)                 /* walk the chain */       //@h-walk
        if (n->vpn == vpn)                         /* compare the page number */ //@h-walk
            return n->frame;                                                  //@h-hit
    return PAGE_FAULT;                             /* chain ended */          //@h-fault
}
`),
  inverted: parseMarkedCode(`
frame_t lookup_inverted(pid_t pid, vpn_t vpn) {
    for (frame_t f = 0; f < NFRAMES; f++)          /* one entry per frame */  //@i-scan
        if (ipt[f].pid == pid && ipt[f].vpn == vpn) /* compare (pid, vpn) */  //@i-scan
            return f;                              /* index IS the frame */   //@i-hit
    return PAGE_FAULT;                                                        //@i-fault
}
`),
  'inverted-hash': parseMarkedCode(`
frame_t lookup_inverted_hash(pid_t pid, vpn_t vpn) {
    int f = anchor[(vpn + pid) % NBUCKETS];        /* hash (pid, vpn) */      //@ih-hash
    for (; f != NONE; f = ipt[f].next)             /* follow the chain */     //@ih-walk
        if (ipt[f].pid == pid && ipt[f].vpn == vpn)                           //@ih-walk
            return f;                              /* index IS the frame */   //@ih-hit
    return PAGE_FAULT;                                                        //@ih-fault
}
`),
};
