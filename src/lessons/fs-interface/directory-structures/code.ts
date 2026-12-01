import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c pathwalk.c -o /dev/null */
export const code = parseMarkedCode(`
#include <string.h>

#define ROOT   0
#define NAMEMAX 28
struct dirent_s { char name[NAMEMAX]; int inode; };
struct dir_s    { int n; struct dirent_s e[32]; };

extern struct dir_s *load_dir(int inode);     /* read a directory's blocks */
extern int  link_count(int inode);
extern void remove_entry(struct dir_s *d, int i);
extern void free_inode(int inode);
/* Checked before every change: name already taken (EEXIST), directory not empty (ENOTEMPTY),
 * a link that would close a cycle, or a rule of the chosen structure (depth, no subdirectories). */
extern int  change_allowed(int dir, const char *name, int inode);   //@reject

/* Resolve "a/b/c" (relative) or "/a/b/c" (absolute); returns an inode or -1. */
int resolve(const char *path, int cwd) {
    int cur = (path[0] == '/') ? ROOT : cwd;          //@start
    char buf[256], *save, *tok;
    strncpy(buf, path, sizeof buf - 1);
    buf[sizeof buf - 1] = '\\0';
    for (tok = strtok_r(buf, "/", &save); tok; tok = strtok_r(NULL, "/", &save)) {
        struct dir_s *d = load_dir(cur);              //@walk
        int next = -1;
        for (int i = 0; i < d->n; i++)
            if (strcmp(d->e[i].name, tok) == 0) next = d->e[i].inode;  //@walk
        if (next < 0) return -1;                      //@fail
        cur = next;
    }
    return cur;                                       //@found
}

/* Add a name to a directory: used by mkdir, creat and link. */
void add_entry(struct dir_s *d, const char *name, int inode) {
    strncpy(d->e[d->n].name, name, NAMEMAX - 1);      //@create
    d->e[d->n++].inode = inode;
}

/* rm / unlink: drop one name; free the file only when no name is left. */
void unlink_entry(struct dir_s *d, int i) {
    int inode = d->e[i].inode;
    remove_entry(d, i);                               //@unlink
    if (link_count(inode) == 0) free_inode(inode);    //@free
}

/* General graphs: reference counts never reach 0 for a cycle, so
 * mark everything reachable from ROOT and sweep the rest. */
void collect_garbage(void);                           //@gc
`);
