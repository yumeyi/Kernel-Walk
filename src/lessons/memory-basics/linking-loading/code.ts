import { parseMarkedCode } from '@/engine/code';

/* Pseudo-code for the moving parts: build commands, exec and the dynamic linker, lazy binding, dlopen. Not meant to compile. */
export const code = parseMarkedCode(`
/* main.c: the program */
#include <stdio.h>
int main(int argc, char **argv) { (void)argv; printf("argc = %d\\n", argc); return 0; }

/* $ gcc -c main.c */           /* printf stays an undefined symbol in main.o */        //@compile
/* $ gcc -static main.c -o prog1 */  /* copy needed archive members of libc.a in */     //@link-static
/* $ gcc main.c -o prog1 */     /* record DT_NEEDED libc.so; create PLT and GOT */      //@link-dyn

/* kernel at exec time */
void exec_load(struct proc *p, elf_t *exe) {
    map_segments(p, exe);                      /* code, data: one mapping each */      //@load
    if (exe->interp) map_segments(p, exe->interp);    /* also the dynamic linker */    //@load-interp
}

/* dynamic linker (ld.so) in user mode, before main */
void ldso_start(struct proc *p, elf_t *exe) {
    for_each_needed_library(exe, lib)                                                  //@ldso
        mmap(lib, PROT_READ | PROT_EXEC, MAP_PRIVATE);  /* read-only text: same page-cache frames */ //@ldso
    relocate_got_entries(exe);   /* lazy slots get the load base: still back to the PLT */ //@got-init
}

/* the first call goes through the PLT */
printf@plt:    jmp *printf@got                 /* GOT still points back to the stub */ //@plt
               push reloc_index ; jmp resolver                                       //@plt
void *resolver(int reloc_index) {
    void *addr = lookup_symbol(libs, name_of(reloc_index));                            //@resolve
    *got_slot(reloc_index) = addr;             /* patch the GOT: next call is direct */ //@resolve
    return addr;                                                                       //@resolve
}
/* later calls: jmp *printf@got jumps straight into libc */                           //@fast

/* dynamic loading chosen by the program itself */
void *h = dlopen("./plugin.so", RTLD_NOW);     /* find, map, relocate, run ctors */    //@dlopen
if (!h) fprintf(stderr, "%s\\n", dlerror());    /* the program must handle failure */   //@dlopen
int (*f)(void) = dlsym(h, "run");              /* look a name up in that library */    //@dlsym
f();                                           /* an ordinary call by pointer */       //@call
dlclose(h);                                    /* may unload when the count is 0 */    //@dlclose
`);
