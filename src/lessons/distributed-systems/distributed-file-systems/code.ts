import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the two caching protocols; not meant to compile. */
export const code = parseMarkedCode(`
server holds: the file;  AFS also: the clients that hold a callback   //@init

NFS (stateless server: no record of its clients)
open:                                           //@nfs-open
    ask the server for the attributes; if the file changed, fetch it    // close-to-open
    trust the cache for 3 time units
read:                                           //@nfs-read
    if the trust period has expired: ask the server again, refetch if changed
    return the cached data    // may be stale within the trust period
close:                                          //@nfs-close
    if modified: write the file to the server   // last close wins

AFS (stateful server: callback promises)
open:                                           //@afs-open
    if the cached copy still has its callback: use it, no message
    else: fetch the WHOLE file and receive a callback promise
read:                                           //@afs-read
    read the local copy    // session semantics: the copy does not change while open
close:                                          //@afs-close
    if modified: store the whole file on the server
    server breaks the callbacks of all other clients -> their copies become invalid

write:                                          //@write
    modify the local copy

time passes                                     //@tick
`);
