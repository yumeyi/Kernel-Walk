import { parseMarkedCode } from '@/engine/code';

/* Teaching pseudo-C snippets illustrating kernel I/O subsystem mechanisms. Not meant to compile standalone. */

export const unbufferedCode = parseMarkedCode(`
void read_stream_unbuffered(int n, void *user_buf) {
    for (int i = 0; i < n; i++) {
        device_read_sync(user_buf);            /* process sleeps */      //@unbuf-read
        process_block(user_buf);               /* device sits idle */    //@unbuf-proc
    }
}
`);

export const singleCode = parseMarkedCode(`
void read_stream_single(int n, void *user_buf) {
    device_read(kbuf_a);                                                  //@sbuf-read
    for (int i = 0; i < n; i++) {
        copy_to_user(user_buf, kbuf_a);        /* wait for single slot *///@sbuf-copy
        if (i + 1 < n) device_read_async(kbuf_a);                         //@sbuf-next
        process_block(user_buf);               /* overlaps next read */   //@sbuf-proc
    }
}
`);

export const doubleCode = parseMarkedCode(`
/* Simplified: the timeline lets the kernel start the next read as soon as the device is idle */
/* and a buffer is free (read-ahead), which can be earlier than this loop reaches the call.   */
void read_stream_double(int n, void *user_buf) {
    int cur = 0;
    device_read_async(kbuf[cur]);              /* prime Buf A */          //@dbuf-prime
    for (int i = 0; i < n; i++) {
        wait_device(kbuf[cur]);                                           //@dbuf-wait
        cur ^= 1;                              /* swap Buf A <-> Buf B */ //@dbuf-swap
        if (i + 1 < n) device_read_async(kbuf[cur]);                      //@dbuf-next
        copy_to_user(user_buf, kbuf[cur ^ 1]);                            //@dbuf-copy
        process_block(user_buf);               /* parallel with I/O */    //@dbuf-proc
    }
}
`);

export const spoolingCode = parseMarkedCode(`
int submit_job(job_t *j) {
    write_spool_file(j);                       /* copy the job to disk */ //@sp-write
    enqueue(&spool_dir, j);                                               //@sp-enqueue
    return 0;                                  /* caller resumes fast */  //@sp-return
}

void spooler_daemon(void) {
    for (;;) {
        job_t *j = dequeue(&spool_dir);        /* next spooled job */     //@sp-dequeue
        send_to_printer(j);                    /* the slow device */      //@sp-send
        unlink_spool_file(j);                  /* free spool space */     //@sp-print
    }
}
`);

export const errorCacheCode = parseMarkedCode(`
int cached_read_with_retry(blk_t blk, void *buf, int max_retries) {
    cache_entry_t *e = cache_lookup(blk);                                 //@ec-lookup
    if (e != NULL) return copy_to_user(buf, e->data);                     //@ec-hit

    for (int tries = 0; ; tries++) {
        int err = device_read_block(blk, kbuf);                           //@ec-read
        if (err == 0) {
            cache_insert(blk, kbuf);                                      //@ec-insert
            return copy_to_user(buf, kbuf);                               //@ec-insert
        }
        if (err == E_TRANSIENT && tries < max_retries) continue;          //@ec-retry
        log_sense_error(blk, err);                                        //@ec-log
        return -EIO;                           /* user sees: -1, EIO */   //@ec-eio
    }
}
`);
