import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Algorithm } from './engine';

/* Pseudo-C: the line marked victim is the whole algorithm. Not meant to compile. */
const head = (victim: string, extra = '') => `
void reference(int page) {
    if (in_memory(page)) {                  /* hit */
        touch(page);                        /* set reference bit, update use data */ //@hit
        return;
    }
    int f = free_frame();                   /* page fault */                          //@free
    if (f < 0) {                            /* no free frame: pick a victim */
${extra}${victim}
        if (dirty(f)) write_back(f);        /* only modified pages are written */      //@writeback
    }
    load(page, f);                                                                     //@load
}`;

const SOURCES: Record<Algorithm, string> = {
  fifo: head(
    '        f = oldest_loaded();                /* FIFO: first in, first out */      //@victim',
  ),
  opt: head(
    '        f = farthest_next_use();            /* OPT: needs the future, so a yardstick only */ //@victim',
  ),
  lru: head(
    '        f = least_recently_used();          /* LRU: oldest "last used" time */  //@victim',
  ),
  lfu: head(
    '        f = smallest_count();               /* LFU: fewest references since load */ //@victim',
  ),
  mfu: head(
    '        f = largest_count();                /* MFU: the others are still new */ //@victim',
  ),
  arb:
    head(
      '        f = smallest(ref << 7 | history >> 1); /* a set R bit counts as the newest bit */ //@victim',
    ) +
    `

void timer_tick(void) {                     /* every 3 references */                  //@tick
    for (int f = 0; f < NFRAMES; f++) {                                                //@tick
        history[f] = history[f] >> 1 | ref[f] << 7; /* R enters at the left */          //@tick
        ref[f] = 0;                                                                    //@tick
    }
}`,
  clock: head(
    '        f = hand;                           /* the bit is 0: evict */            //@victim\n        hand = (hand + 1) % NFRAMES;',
    `        while (frame[hand].ref) {           /* second chance: give a clean slate */ //@clear
            frame[hand].ref = 0;                                                       //@clear
            hand = (hand + 1) % NFRAMES;                                               //@clear
        }
`,
  ),
  esc: head(
    `        f = first_in_class(hand, 0, 0);     /* 1: (ref,dirty) = (0,0) as they are */   //@esc-1
        if (f < 0) f = first_in_class(hand, 0, 1); /* 2: (0,1), clearing ref bits */  //@esc-2
        if (f < 0) f = first_in_class(hand, 0, 0); /* 3: every ref bit is now 0 */     //@esc-3
        if (f < 0) f = first_in_class(hand, 0, 1); /* 4: always finds one */            //@esc-4`,
  ),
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
