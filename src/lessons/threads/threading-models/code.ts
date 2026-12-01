import { parseMarkedCode } from '@/engine/code';

// An illustrative sketch of what a kernel thread does for the user threads it carries. Not a real library API.
export const code = parseMarkedCode(`
/* start: create the kernel threads that will carry user threads */
create_kernel_threads(pool_size);           //@init

void klt_main(klt_t *k) {
    for (;;) {
        thread_t *t = ready_dequeue(k->group);  //@dispatch
        for (burst_t *b = t->bursts; b; b = b->next) {
            if (b->kind == CPU) {
                compute(b->len);                //@run
            } else {
                read(fd, buf, b->len);          //@syscall
                resume(t);                      //@wake
            }
        }
        thread_exit(t);                         //@finish
    }
}
`);
