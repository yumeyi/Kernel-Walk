import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Method } from './engine';

/* Pseudo-C. Marks name the operation (create/delete/extend/read/fail) and the method's data layout. */
const SOURCES: Record<Method, string> = {
  contiguous: `
struct dirent { char name[32]; int start, length; };                   //@contiguous

int create(char *name, int n) {                                        //@create
    if (lookup(name)) return -1;        /* the name is already taken */    //@exists
    int s = find_free_run(n);           /* first run of n free blocks */
    if (s < 0) return -1;               /* even if enough free blocks exist */ //@fail
    return add_dirent(name, s, n);
}
int read_block(struct dirent *f, int k) {                              //@read
    if (k < 0 || k >= size_of(f)) return -1;  /* past the end of the file */ //@badblock
    return disk_read(f->start + k);     /* address arithmetic: 1 access */
}
int extend(struct dirent *f, int n) {                                  //@extend
    if (blocks_free(f->start + f->length, n)) f->length += n;  /* grow in place */ //@extend-inplace
    else if (relocate(f, f->length + n) < 0) return -1;  /* copy the whole file */ //@relocate
}
void delete(struct dirent *f) { free_run(f->start, f->length); }       //@delete`,
  extent: `
struct extent { int start, length; };
/* a list of extents: real systems keep a few in the inode (ext4: 4) and grow an extent tree */
struct dirent { char name[32]; struct extent *ext; int n_ext; };      //@extent

int create(char *name, int n) {                                        //@create
    if (lookup(name)) return -1;        /* the name is already taken */    //@exists
    if (free_blocks() < n) return -1;                                  //@fail
    allocate_runs(n);                   /* one run if possible, else the largest runs */
}
int read_block(struct dirent *f, int k) {                              //@read
    if (k < 0 || k >= size_of(f)) return -1;  /* past the end of the file */ //@badblock
    for (e = f->ext; k >= e->length; e++) k -= e->length;  /* in memory */
    return disk_read(e->start + k);     /* 1 access */
}
int extend(struct dirent *f, int n) {                                  //@extend
    if (free_blocks() < n) return -1;   /* not enough free blocks */       //@fail-grow
    if (blocks_free(last_block(f) + 1, n)) grow_last_extent(f, n);  /* all n right behind it */ //@grow-last
    else add_lowest_free_blocks(f, n);  /* as new extents */           //@new-extents
}
void delete(struct dirent *f) { free_all_extents(f); }                 //@delete`,
  linked: `
struct block { char data[BLOCK - 4]; int next; };   /* pointer inside the block */
struct dirent { char name[32]; int first, last; };                     //@linked

int create(char *name, int n) {                                        //@create
    if (lookup(name)) return -1;        /* the name is already taken */    //@exists
    if (free_blocks() < n) return -1;                                  //@fail
    chain_free_blocks(n);               /* any free blocks, linked together */
}
int read_block(struct dirent *f, int k) {                              //@read
    if (k < 0 || k >= size_of(f)) return -1;  /* past the end of the file */ //@badblock
    int b = f->first;
    for (int i = 0; i < k; i++) b = disk_read(b).next;  /* k disk reads */
    return disk_read(b);                /* k + 1 accesses in total */
}
int extend(struct dirent *f, int n) {                                  //@extend
    if (free_blocks() < n) return -1;   /* not enough free blocks */       //@fail-grow
    for (int i = 0; i < n; i++)         /* append n blocks at the end */
        f->last = disk_read(f->last).next = new_block();
}
void delete(struct dirent *f) { free_chain(f->first); }                //@delete`,
  fat: `
int fat[NBLOCKS];                       /* kept in memory: next block or EOF */
struct dirent { char name[32]; int first; };                           //@fat

int create(char *name, int n) {                                        //@create
    if (lookup(name)) return -1;        /* the name is already taken */    //@exists
    if (free_blocks() < n) return -1;                                  //@fail
    chain_in_fat(n);                    /* set fat[b] = next free block */
}
int read_block(struct dirent *f, int k) {                              //@read
    if (k < 0 || k >= size_of(f)) return -1;  /* past the end of the file */ //@badblock
    int b = f->first;
    for (int i = 0; i < k; i++) b = fat[b];   /* memory only, no disk I/O */
    return disk_read(b);                /* 1 disk access */
}
int extend(struct dirent *f, int n) {                                  //@extend
    if (free_blocks() < n) return -1;   /* not enough free blocks */       //@fail-grow
    for (int i = 0; i < n; i++)         /* append n blocks: update the table */
        fat[last_block(f)] = new_block();
}
void delete(struct dirent *f) { free_fat_chain(f->first); }            //@delete`,
  indexed: `
struct index_block { int ptr[10]; };    /* up to 10 data blocks per file */
struct dirent { char name[32]; int index; };                           //@indexed

int create(char *name, int n) {                                        //@create
    if (lookup(name)) return -1;        /* the name is already taken */    //@exists
    if (n > 10 || free_blocks() < n + 1) return -1; /* + the index block */ //@fail
    fill_index_block(n);
}
int read_block(struct dirent *f, int k) {                              //@read
    if (k < 0 || k >= size_of(f)) return -1;  /* past the end of the file */ //@badblock
    struct index_block *ib = disk_read(f->index);   /* access 1 */
    return disk_read(ib->ptr[k]);       /* access 2 */
}
int extend(struct dirent *f, int n) {                                  //@extend
    if (size_of(f) + n > 10) return -1; /* the index block is full */      //@fail-index
    if (free_blocks() < n) return -1;   /* not enough free blocks */       //@fail-grow
    add_pointers(f->index, n);
}
void delete(struct dirent *f) { free_index_and_data(f->index); }       //@delete`,
};

const CACHE = new Map<Method, MarkedCode>();
export function codeFor(method: Method): MarkedCode {
  let c = CACHE.get(method);
  if (!c) {
    c = parseMarkedCode(SOURCES[method]);
    CACHE.set(method, c);
  }
  return c;
}
