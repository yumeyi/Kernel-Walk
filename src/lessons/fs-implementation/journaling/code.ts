import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c journal.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

struct update { long inode_blk, bitmap_blk, data_blk; };
enum data_mode { DATA_JOURNAL, DATA_ORDERED, DATA_WRITEBACK };

extern void write_block(long blk);                  /* to its home location */
extern void log_append(long blk);                   /* to the journal area */
extern void log_append_commit(void);
extern void flush_barrier(void);                    /* wait until earlier writes are durable */
extern void log_free(void);
extern bool log_has_committed_tx(void);
extern void log_replay_to_home(void);
extern void log_discard(void);
extern void scan_whole_disk_and_reconcile(void);

/* Without a journal: three in-place writes; a crash between them leaves a mix. */
void append_unprotected(const struct update *u) {
    write_block(u->inode_blk);                      //@write-inode
    write_block(u->bitmap_blk);                     //@write-bitmap
    write_block(u->data_blk);                       //@write-data
}

/* With a write-ahead journal. m: DATA_JOURNAL logs the data block too (ext4 data=journal);
   DATA_ORDERED writes it home before the commit; DATA_WRITEBACK leaves it to the flusher. */
void append_journaled(const struct update *u, enum data_mode m) {  //@init
    if (m == DATA_ORDERED)
        write_block(u->data_blk);                   /* data first */  //@ord-data
    log_append(0);                                  /* TxBegin */  //@log
    log_append(u->inode_blk);                       //@log-inode
    log_append(u->bitmap_blk);                      //@log-bitmap
    if (m == DATA_JOURNAL)
        log_append(u->data_blk);                    //@log-data
    flush_barrier();                                /* everything above is durable */
    log_append_commit();                            /* TxEnd: now durable */  //@commit
    flush_barrier();
    write_block(u->inode_blk);                      /* checkpoint */  //@ckpt-inode
    write_block(u->bitmap_blk);                     //@ckpt-bitmap
    if (m == DATA_JOURNAL)
        write_block(u->data_blk);                   //@ckpt-data
    if (m == DATA_WRITEBACK)
        write_block(u->data_blk);                   /* by the flusher, later */  //@wb-data
    log_free();                                     //@free
}

void recover(void) {
    if (log_has_committed_tx())                     /* scan the log for a TxEnd */  //@rec-scan
        log_replay_to_home();                       /* redo the logged blocks */  //@replay
    else log_discard();                             //@discard
}

void fsck(void) { scan_whole_disk_and_reconcile(); }   //@fsck
void crash_point(void) { }                          //@crash
void finished(void) { }                             //@done
`);
