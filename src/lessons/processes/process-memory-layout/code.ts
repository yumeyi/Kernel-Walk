import { parseMarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Compile: gcc -Wall -Wextra -o layout layout.c */
const SOURCE = `
#include <stdio.h>
#include <stdlib.h>

int g_init = 42;                   /* initialized global  -> data  */  //@globals
int g_zero;                        /* uninitialized global -> bss   */  //@globals
static int s_counter;              /* static, zero         -> bss   */  //@globals
const char *msg = "hi";            /* the pointer is in data; the literal is read-only */  //@globals

int square(int x) {                /* the code itself is in text */
    return x * x;                  /* x lives in square's stack frame */  //@square
}

int main(void) {                                                 //@main
    int local = 5;                 /* a local variable -> stack frame of main */  //@local
    int *p = malloc(4 * sizeof *p); /* 16 bytes from the heap; p (the pointer) is on the stack */  //@malloc
    if (!p) return 1;
    int r = square(local);         /* call: push a frame, jump to square() */  //@call
    p[0] = r;                      /* store the result 25 through the pointer: heap */  //@store
    printf("%d %d %d %s\\n", p[0], g_init, g_zero + s_counter, msg);
    free(p);                       /* the block goes back to the heap allocator */  //@free
    return 0;                      /* main's frame is popped; the process exits */  //@return
}

/* the program file on disk: code and initialized data come from here */  //@init
/* when the process ends, the kernel frees every region above */  //@end
`;

export const code = parseMarkedCode(SOURCE);

/** The leak scenario is the same program with the free() call forgotten. */
const LEAK = parseMarkedCode(
  SOURCE.replace(
    /^ {4}free\(p\);.*$/m,
    '    /* free(p) is missing: the block is never given back */     //@leak',
  ),
);

export const codeFor = (scenario: ScenarioId) => (scenario === 'leak' ? LEAK : code);
