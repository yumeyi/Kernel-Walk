import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the four algorithms; not meant to compile. */
export const code = parseMarkedCode(`
CENTRALIZED: P1 is the coordinator                              //@c-init
    request:  send REQUEST to P1                                //@c-request
    P1:       if the section is free: reply GRANT               //@c-grant
              else: queue the request, no reply                 //@c-queue
    release:  send RELEASE to P1; P1 grants the next in queue   //@c-release

RICART-AGRAWALA: no coordinator                                 //@ra-init
    request:  timestamp ts (Lamport); send REQUEST(ts) to all   //@ra-request
    on REQUEST(ts') from q:
        if idle, or ts' < my ts (ties: lower id): reply OK      //@ra-reply
        else (I am in the section, or mine came first): defer   //@ra-defer
    enter when OK arrived from all other processes              //@ra-enter
    exit: send the deferred OKs                                 //@ra-exit

TOKEN RING: processes in a logical ring, one token             //@t-init
    on receiving the token:
        if I want the section: enter                            //@t-enter
        when done (or if I do not want it): pass the token on   //@t-pass

BULLY ELECTION: higher id = higher priority                     //@b-init
    P notices the coordinator is down:
        send ELECTION to every process with a higher id         //@b-election
        if nobody answers: P is the coordinator                 //@b-win
        else: a process that answered OK takes over the election //@b-takeover
    winner: send COORDINATOR to all lower processes             //@b-coord
`);
