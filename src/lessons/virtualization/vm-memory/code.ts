import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the host’s bookkeeping; not meant to compile. */
export const code = parseMarkedCode(`
host_ram = 8192 MB;  each VM is configured with 3072 MB   //@init

start(vm):    promise vm 3072 MB, back only what it touches      //@start
stop(vm):     return all of its memory to the host                //@stop

guest touches memory:                                             //@demand
    touched = max(touched, working_set)    // the host backs it, even after the guest frees it   //@touch
guest frees memory:                                               //@demand-down
    working_set shrinks; touched stays     // the host cannot tell //@demand-down

balloon(vm, delta):                                               //@balloon
    guest_usable = configured - balloon                            //@balloon
    inflate: guest driver allocates and pins pages -> the host reclaims their backing   //@balloon-up
    deflate: the guest may use those pages again                   //@balloon-down
    if working_set > guest_usable: the GUEST swaps (it knows which pages are cold)   //@guest-swap

ksm scan:                                                         //@ksm
    pages with identical contents -> one read-only host page, shared copy-on-write   //@ksm
guest writes a shared page:                                       //@cow
    copy it -> the saving shrinks                                  //@cow

host_used = sum(resident) - ksm_saved                             //@host-swap
if host_used > host_ram: the HOST swaps, blindly (guest memory looks the same to it)   //@host-swap
`);
