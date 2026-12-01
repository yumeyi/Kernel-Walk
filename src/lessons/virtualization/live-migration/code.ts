import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of pre-copy migration; not meant to compile. */
export const code = parseMarkedCode(`
migrate(vm, destination):                          //@init
    to_send = all guest memory                     // round 1
    repeat up to max_rounds times:                 //@round,limit
        send to_send over the network while the guest keeps running   //@round
        dirty = pages the guest wrote during that time   //@round
        if dirty <= threshold: break                   //@thr-break
        if dirty >= to_send: break      // not converging //@stall-break
        to_send = dirty

    pause the guest                                //@stop
    send the remaining dirty pages + CPU and device state   //@stop

    resume the guest on the destination            //@switch
    redirect the network (e.g. a gratuitous ARP)   //@switch
    release the source                             //@switch
`);
