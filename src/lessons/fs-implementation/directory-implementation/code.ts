import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c dirlinear.c -o /dev/null */
const linear = parseMarkedCode(`
#include <string.h>

struct dirent_s { char name[28]; unsigned inode; };

/* Linear list: simple, but every lookup may scan the whole directory. */
int lookup_linear(const struct dirent_s *e, int n, const char *name) {   //@init
    for (int i = 0; i < n; i++)
        if (strcmp(e[i].name, name) == 0)                                //@scan
            return (int)e[i].inode;                                      //@found
    return -1;                                                           //@miss
}
`);

/* Compile: gcc -Wall -Wextra -c dirhash.c -o /dev/null */
const hashed = parseMarkedCode(`
#include <string.h>

struct node { char name[28]; unsigned inode; struct node *next; };

static unsigned djb2(const char *s) {
    unsigned h = 5381;
    while (*s) h = h * 33 + (unsigned char)*s++;
    return h;
}

/* Hash table with chaining: O(1) on average, but one bucket may get long. */
int lookup_hash(struct node *bucket[], unsigned m, const char *name) {   //@init
    unsigned b = djb2(name) % m;                                         //@hash
    for (struct node *p = bucket[b]; p; p = p->next)
        if (strcmp(p->name, name) == 0)                                  //@chain
            return (int)p->inode;                                        //@found
    return -1;                                                           //@miss
}
`);

/* Compile: gcc -Wall -Wextra -c dirbtree.c -o /dev/null */
const btree = parseMarkedCode(`
#include <string.h>

#define FANOUT 8
struct bnode {
    int leaf, nkeys;
    char key[FANOUT][28];
    union { struct bnode *child[FANOUT]; unsigned inode[FANOUT]; } v;
};

/* B+ tree: height grows like log_FANOUT(n); keys stay sorted for range scans. */
int lookup_btree(const struct bnode *node, const char *name) {           //@init
    while (!node->leaf) {                                                //@descend
        int lo = 0, hi = node->nkeys - 1;      /* binary search: last key <= name */
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (strcmp(name, node->key[mid]) >= 0) lo = mid; else hi = mid - 1;
        }
        node = node->v.child[lo];
    }
    int lo = 0, hi = node->nkeys - 1;          /* binary search in the leaf */          //@leaf
    while (lo <= hi) {                                                   //@leaf
        int mid = (lo + hi) / 2, c = strcmp(node->key[mid], name);       //@leaf
        if (c < 0) lo = mid + 1; else if (c > 0) hi = mid - 1;           //@leaf
        else return (int)node->v.inode[mid];                             //@found
    }
    return -1;                                                           //@miss
}
`);

export const CODE = { linear, hash: hashed, btree } as const;
export const FILE = { linear: 'dirlinear.c', hash: 'dirhash.c', btree: 'dirbtree.c' } as const;
