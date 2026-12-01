import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c rpcstub.c -o /dev/null */
export const code = parseMarkedCode(`
#include <arpa/inet.h>
#include <stdint.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/types.h>

extern int sock;                                   /* a connected UDP/TCP socket to the server */
extern uint32_t next_request_id(void);
extern int wait_reply(uint8_t *buf, size_t n, int timeout_ms);   /* returns bytes or -1 on timeout */

enum { OP_ADD = 1, OP_GET = 2 };
struct request { uint32_t id, op, arg; };          /* what travels on the wire */
struct reply   { uint32_t id, value; };

void rpc_init(void) { }                            //@init

/* ---- client stubs: they look like ordinary local functions ---- */
static int32_t rpc_call(uint32_t op, int32_t n) {
    struct request rq = { .id = htonl(next_request_id()), .op = htonl(op), .arg = htonl((uint32_t)n) };  /* marshaling in network byte order */
    struct reply rp;
    for (int attempt = 0; attempt < 3; attempt++) {
        send(sock, &rq, sizeof rq, 0);
        if (wait_reply((uint8_t *)&rp, sizeof rp, 200) > 0 && rp.id == rq.id)
            return (int32_t)ntohl(rp.value);       /* unmarshaling */
        /* timeout: the request OR the reply may have been lost — we cannot tell which */  //@retry
    }
    return -1;                                     /* give up: the call may or may not have executed */
}

int32_t counter_add(int32_t n) { return rpc_call(OP_ADD, n); }   /* increment() */  //@call
int32_t counter_get(void) { return rpc_call(OP_GET, 0); }        /* get(): read only */  //@call-get

/* ---- server stubs: at-least-once vs at-most-once ---- */
extern uint32_t counter;
extern int  cache_lookup(uint32_t id, uint32_t *value);
extern void cache_store(uint32_t id, uint32_t value);

static void execute(const struct request *rq) {    /* the procedure itself */
    if (ntohl(rq->op) == OP_ADD)
        counter += ntohl(rq->arg);                 /* OP_GET only reads counter */
}

void serve_alo(const struct request *rq, struct reply *rp) {    //@server-alo
    execute(rq);                                   /* no history: duplicate requests run again */
    rp->id = rq->id; rp->value = htonl(counter);
}

void serve_one(const struct request *rq, struct reply *rp) {    //@server-amo
    uint32_t id = ntohl(rq->id), v;
    if (cache_lookup(id, &v)) {                    /* duplicate: answer from the cache, do NOT execute again */
        rp->id = rq->id; rp->value = htonl(v); return;
    }
    execute(rq);                                   /* the real procedure runs exactly here */
    cache_store(id, counter);
    rp->id = rq->id; rp->value = htonl(counter);
}
`);
