import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the failure handling in each architecture; not meant to compile. */
export const code = parseMarkedCode(`
state: up[node], who provides the service (clusters), missed heartbeats   //@init

fail(node):                                      //@fail
    up[node] = false

repair(node):                                    //@repair
    up[node] = true     // asymmetric: the old active node resumes, another becomes the standby  //@repair
    asymmetric, nobody provides the service: node takes over   //@repair-takeover

every heartbeat interval:                        //@heartbeat
    asymmetric cluster, the active node did not answer:
        if the standby is up: it counts missed += 1          //@hb-missed
        if missed >= 2: the standby becomes active          //@hb-failover
        no standby up: nobody notices, the service stays down   //@hb-nostandby
    symmetric cluster:
        failed nodes are noticed by the others; their users are redistributed   //@hb-detect
    client-server, peer-to-peer: nothing to do (no failover)   //@hb-none

service level:
    client-server:   all users if the server is up, otherwise none
    peer-to-peer:    each item is stored on two peers; available if either is up
    asymmetric:      all users if the active node is up
    symmetric:       min(users of up or noticed nodes, 3 per surviving node)
`);
