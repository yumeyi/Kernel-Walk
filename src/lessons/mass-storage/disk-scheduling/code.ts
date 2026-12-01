import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Algorithm } from './engine';

/* Pseudo-C: the order in which `next` is chosen is the whole algorithm. Not meant to compile. */
const SOURCES: Record<Algorithm, string> = {
  fcfs: `
void schedule(int head, int queue[], int n) {
    for (int k = 0; k < n; k++) {         /* in arrival order */   //@init
        seek(head, queue[k]);                                     //@serve
        head = queue[k];
    }
}`,
  sstf: `
void schedule(int head, int queue[], int n) {
    while (n > 0) {                                               //@init
        int k = nearest(queue, n, head);  /* min |q - head| */
        seek(head, queue[k]);                                     //@serve
        head = remove_at(queue, &n, k);
    }
}`,
  scan: `
void schedule(int head, int dir, int queue[], int n) {           //@init
    head = serve_in_order(head, dir, queue, n);  /* ahead; returns the last cylinder */  //@ahead
    int end = dir > 0 ? LAST : 0;
    seek(head, end);                      /* on to the disk end */ //@edge
    dir = -dir;                           /* reverse */
    serve_in_order(end, dir, queue, n);   /* the rest, on the way back */  //@back
}`,
  look: `
void schedule(int head, int dir, int queue[], int n) {           //@init
    head = serve_in_order(head, dir, queue, n);  /* ahead; returns the last cylinder */  //@ahead
    /* no more requests ahead: turn around here, not at the disk end */
    dir = -dir;
    serve_in_order(head, dir, queue, n);  /* the rest, on the way back */  //@back
}`,
  cscan: `
void schedule(int head, int dir, int queue[], int n) {           //@init
    head = serve_in_order(head, dir, queue, n);  /* ahead; returns the last cylinder */  //@ahead
    int end = dir > 0 ? LAST : 0, other = dir > 0 ? 0 : LAST;
    seek(head, end);                      /* on to the disk end */ //@edge
    if (any_pending(queue, n)) {          /* anything left behind? if not, stop at the end */
        seek(end, other);                 /* fast return trip to the other end, serving nothing */  //@jump
        serve_in_order(other, dir, queue, n);  /* the rest, same direction again */  //@back
    }
}`,
  clook: `
void schedule(int head, int dir, int queue[], int n) {           //@init
    head = serve_in_order(head, dir, queue, n);  /* ahead; returns the last cylinder */  //@ahead
    if (any_pending(queue, n)) {          /* anything left behind? if not, done */
        int far = farthest_behind(queue, n, head, dir);  /* lowest if dir > 0, highest if dir < 0 */
        seek(head, far);                  /* return trip: only to that request, which is served */  //@jump
        serve_in_order(far, dir, queue, n);  /* the rest, same direction again */  //@back
    }
}`,
};

const CACHE = new Map<Algorithm, MarkedCode>();

export function codeFor(algorithm: Algorithm): MarkedCode {
  let c = CACHE.get(algorithm);
  if (!c) {
    c = parseMarkedCode(SOURCES[algorithm]);
    CACHE.set(algorithm, c);
  }
  return c;
}
