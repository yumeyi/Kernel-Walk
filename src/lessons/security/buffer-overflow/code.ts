import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -fno-stack-protector -no-pie -o vuln vuln.c */
export const code = parseMarkedCode(`
#include <stdio.h>
#include <string.h>

void unlock(void) {
    puts("admin shell");                   //@unlock
}

void greet(const char *name) {             //@call
    char buf[16];
    strcpy(buf, name);                     //@copy
    printf("Hello, %s\\n", buf);
}                                          //@return

int main(int argc, char **argv) {
    if (argc > 1)
        greet(argv[1]);                    //@init
    return 0;                              //@done
}
`);
