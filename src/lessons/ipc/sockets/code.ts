import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o tcpdemo tcpdemo.c */
const tcp = parseMarkedCode(`
#define _DEFAULT_SOURCE
#include <arpa/inet.h>
#include <netinet/in.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

#define PORT 5050

static void server(void) {
    int ls = socket(AF_INET, SOCK_STREAM, 0);                 /* a TCP endpoint */  //@socket
    int yes = 1;
    setsockopt(ls, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = htons(PORT), .sin_addr.s_addr = htonl(INADDR_LOOPBACK) };
    bind(ls, (struct sockaddr *)&addr, sizeof addr);           /* attach it to an address and port */  //@bind
    listen(ls, 5);                                            /* mark it passive; backlog of 5 */  //@listen
    int c = accept(ls, NULL, NULL);                           /* blocks; returns a NEW socket per connection */  //@accept
    char buf[64];
    ssize_t n = read(c, buf, sizeof buf - 1);                 //@sread
    if (n > 0) { buf[n] = '\\0'; printf("server got: %s\\n", buf); }
    write(c, "Hello, client!", 14);                           //@swrite
    while (read(c, buf, sizeof buf) > 0) { }                  /* 0 = the client closed (EOF) */  //@seof
    close(c);                                                 //@sclose
    close(ls);
}

static void client(void) {
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = htons(PORT), .sin_addr.s_addr = htonl(INADDR_LOOPBACK) };
    int s;
    for (;;) {                                                /* retry until the server listens */
        s = socket(AF_INET, SOCK_STREAM, 0);                  //@csocket
        if (connect(s, (struct sockaddr *)&addr, sizeof addr) == 0) break;   /* three-way handshake */  //@connect
        close(s);                                             /* after a failed connect() the socket is unusable (POSIX) */
        usleep(10000);
    }
    write(s, "GET /hello", 10);                               //@cwrite
    char buf[64];
    ssize_t n = read(s, buf, sizeof buf - 1);                 //@cread
    if (n > 0) { buf[n] = '\\0'; printf("client got: %s\\n", buf); }
    close(s);                                                 //@cclose
}

int main(void) {                                              //@init
    if (fork() == 0) { client(); return 0; }
    server();
    wait(NULL);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o udpdemo udpdemo.c */
const udp = parseMarkedCode(`
#define _POSIX_C_SOURCE 200809L
#include <arpa/inet.h>
#include <netinet/in.h>
#include <stdio.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

#define PORT 5051

int main(void) {                                              //@init
    int srv = socket(AF_INET, SOCK_DGRAM, 0);                 /* datagram socket: no connection */  //@socket
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = htons(PORT), .sin_addr.s_addr = htonl(INADDR_LOOPBACK) };
    bind(srv, (struct sockaddr *)&addr, sizeof addr);          //@bind
    if (fork() == 0) {
        int c = socket(AF_INET, SOCK_DGRAM, 0);                //@csocket
        sendto(c, "ping", 4, 0, (struct sockaddr *)&addr, sizeof addr);   /* fire and forget */  //@sendto
        char buf[16];
        ssize_t n = recvfrom(c, buf, sizeof buf - 1, 0, NULL, NULL);   //@crecv
        if (n > 0) { buf[n] = '\\0'; printf("client got: %s\\n", buf); }
        close(c);
        return 0;
    }
    char buf[16];
    struct sockaddr_in from;
    socklen_t len = sizeof from;
    ssize_t n = recvfrom(srv, buf, sizeof buf - 1, 0, (struct sockaddr *)&from, &len);   //@recvfrom
    if (n > 0) sendto(srv, "pong", 4, 0, (struct sockaddr *)&from, len);   /* reply to whoever sent it */  //@sreply
    wait(NULL);
    close(srv);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o backlog backlog.c */
const backlog = parseMarkedCode(`
#define _DEFAULT_SOURCE
#include <arpa/inet.h>
#include <netinet/in.h>
#include <stdio.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

#define PORT 5052

int main(void) {                                              //@init
    int ls = socket(AF_INET, SOCK_STREAM, 0);                 //@socket
    int yes = 1;
    setsockopt(ls, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = htons(PORT), .sin_addr.s_addr = htonl(INADDR_LOOPBACK) };
    bind(ls, (struct sockaddr *)&addr, sizeof addr);           //@bind
    listen(ls, 1);                                            /* backlog 1: Linux queues up to 2 */  //@listen
    if (fork() == 0) {                                        /* ---- client: three connections ---- */
        close(ls);
        int s[3];
        for (int i = 0; i < 3; i++) {
            s[i] = socket(AF_INET, SOCK_STREAM, 0);           //@csocket
            connect(s[i], (struct sockaddr *)&addr, sizeof addr);   /* returns when the handshake is done */  //@connect
            printf("connection %d up\\n", i + 1);              //@connected
        }
        for (int i = 0; i < 3; i++) close(s[i]);
        return 0;
    }
    sleep(2);                                                 /* busy: no accept() yet */  //@busy
    int c = accept(ls, NULL, NULL);                           /* takes one off the queue */  //@accept
    wait(NULL);
    close(c);
    close(ls);
    return 0;
}
`);

export const CODE = { tcp, udp, backlog } as const;
export const FILE = { tcp: 'tcpdemo.c', udp: 'udpdemo.c', backlog: 'backlog.c' } as const;
