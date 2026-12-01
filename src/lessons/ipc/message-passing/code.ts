import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o mq mq.c   (add -lrt on older glibc) */
export const code = parseMarkedCode(`
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <fcntl.h>
#include <mqueue.h>
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

#define NAME "/demo-queue"                    /* an indirect mailbox: addressed by name, not by process */

/* Non-blocking versions: open the queue with O_NONBLOCK; a full or empty mailbox fails at once. */
int try_send(mqd_t q, const char *msg) {
    if (mq_send(q, msg, strlen(msg) + 1, 0) == -1 && errno == EAGAIN)  //@send-nb
        return -1;                                       /* full: the message is not sent */
    return 0;
}

int try_receive(mqd_t q, char *buf, size_t n) {
    if (mq_receive(q, buf, n, NULL) == -1 && errno == EAGAIN)  //@receive-nb
        return -1;                                       /* empty: nothing to receive */
    return 0;
}

int main(void) {                                         //@init
    struct mq_attr attr = { .mq_flags = 0,               /* ignored by mq_open: pass O_NONBLOCK in its flags */
                            .mq_maxmsg = 2,              /* capacity: at most 2 queued messages */
                            .mq_msgsize = 64 };
    mqd_t q = mq_open(NAME, O_CREAT | O_RDWR, 0600, &attr);
    if (q == (mqd_t)-1) { perror("mq_open"); return 1; }

    if (fork() == 0) {                                   /* ---- receiver ---- */
        char buf[64];
        for (int i = 0; i < 3; i++) {
            mq_receive(q, buf, sizeof buf, NULL);        /* blocks while the mailbox is empty */  //@receive
            printf("received: %s\\n", buf);
        }
        return 0;
    }
    for (int i = 1; i <= 3; i++) {                       /* ---- sender ---- */
        char msg[64];
        snprintf(msg, sizeof msg, "message %d", i);
        mq_send(q, msg, strlen(msg) + 1, 0);             /* blocks while the mailbox is full */  //@send
    }
    wait(NULL);
    mq_close(q);
    mq_unlink(NAME);
    return 0;
}
`);
