import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the host’s bookkeeping; not meant to compile. */
export const code = parseMarkedCode(`
host_ram = 8192 MB;  each VM is configured with 3072 MB   //@init

start(vm):    promise vm 3072 MB, back only what it touches      //@start
stop(vm):     return all of its memory to the host                //@stop

guest touches memory:                                             //@demand
    touched = max(touched, working_set)    // the host backs it, even after the guest frees it

balloon(vm, delta):                                               //@balloon
    guest driver allocates and pins pages -> the host reclaims their backing
    guest_usable = configured - balloon
    if working_set > guest_usable: the GUEST swaps (it knows which pages are cold)

ksm scan:                                                         //@ksm
    pages with identical contents -> one read-only host page, shared copy-on-write
guest writes a shared page:                                       //@cow
    copy it -> the saving shrinks

host_used = sum(resident) - ksm_saved
if host_used > host_ram: the HOST swaps, blindly (guest memory looks the same to it)
`);
