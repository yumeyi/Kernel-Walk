import { parseMarkedCode } from '@/engine/code';

/** x86 VMX-flavored sketch; not meant to assemble. */
export const code = parseMarkedCode(`
; hypervisor setup (VMX root mode)
vmxon                               //@setup
write VMCS: guest state, host state, controls, EPT pointer   //@setup
vmlaunch                            //@enter

; guest (VMX non-root mode): most instructions run natively
    add   eax, 1                    //@guest
    cpuid                           ; unconditionally causes a VM exit  //@cpuid
    mov   [gva], eax                ; may cause an EPT violation  //@access

; CPU, on VM exit: save guest state into the VMCS, load host state
exit_handler:                       //@exit
    switch (exit_reason)            //@dispatch
    case CPUID:   emulate; guest_rip += 2                //@handle
    case EPT_VIOLATION: map guest-physical page in the EPT   //@ept-handle
    vmresume                        //@resume

; two-dimensional page walk on a TLB miss
for each guest level 1..4 (1 = root table):   //@walk-start
    translate the table's guest-physical address through the EPT (4 refs)  //@walk-guest
    read the guest page-table entry (1 ref)                                 //@walk-guest
translate the final guest-physical address through the EPT (4 refs)         //@walk-final
fill the TLB with guest-virtual -> host-physical                            //@tlb
`);
