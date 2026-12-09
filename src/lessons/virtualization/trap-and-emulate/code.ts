import { parseMarkedCode } from '@/engine/code';

/** x86-flavored sketch of the hypervisor’s side; not meant to assemble. */
export const code = parseMarkedCode(`
; guest kernel (deprivileged: runs in real ring 3)   //@init
    cli                            //@cli
    mov  eax, [counter]            //@load
    add  eax, 1                    //@add
    mov  [counter], eax
    pushf                          //@pushf

; hypervisor: exception handler for privileged instructions
vmm_gp_handler:                    //@trap
    decode the faulting instruction    //@emulate
    case cli: vcpu.IF = 0          //@emulate
    guest_ip += length             //@resume
    iret                           //@resume

; hypervisor: binary translator for sensitive instructions
translate(block):                  //@translate
    cli   -> mov [vcpu.IF], 0      //@rewrite,bt-cli
    pushf -> push [vcpu.flags]     //@rewrite,bt-pushf
    cache[block] = translated      //@rewrite
    next run: reuse cache[block]   //@cache

; end of the scenario
done                               //@result
`);
