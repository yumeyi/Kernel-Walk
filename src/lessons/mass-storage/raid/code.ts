import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of a RAID controller. Not meant to compile. */
export const code = parseMarkedCode(`
int read_block(int lbn) {                                                              //@read-req
    disk_t d = data_disk(lbn);
    if (healthy(d)) return disk_read(d, lbn);              /* normal case: one I/O */  //@read-ok
    if (too_many_failed(lbn)) return -EIO;                 /* cannot reconstruct: data lost */  //@read-lost
    int v = 0;                                                                         //@read-degraded
    for_each_other_block_in_stripe(lbn, o)                 /* degraded: XOR the rest */ //@read-degraded
        v ^= disk_read(o, stripe_of(lbn));                                             //@read-degraded
    return v;                                                                          //@read-degraded
}
int mirror_read(int lbn) { return disk_read(a_healthy_copy(lbn), lbn); }               //@mirror-read

void raid0_write(int lbn, int v) { disk_write(data_disk(lbn), lbn, v); }               //@raid0-write
void mirror_write(int lbn, int v) {                                                    //@mirror-write
    for_each_copy(lbn, c) if (healthy(c)) disk_write(c, lbn, v);   /* every healthy copy */ //@mirror-write
}

void write_block(int lbn, int v) {                                                     //@write-req
    if (too_many_failed(lbn)) return;      /* refuse: the stripe can no longer be kept consistent */  //@write-lost
    if (level == 0) raid0_write(lbn, v);
    else if (mirrored) mirror_write(lbn, v);
    else if (healthy(data_disk(lbn))) parity_small_write(lbn, v);  /* RAID 4/5/6 */
    else degraded_write(lbn, v);
}

void parity_small_write(int lbn, int new_data) {
    if (!any_healthy_parity(lbn)) {                        /* every parity disk gone: */
        disk_write(data_disk(lbn), lbn, new_data); return; /* write the data only, 1 I/O */  //@data-only
    }
    int old_data = disk_read(data_disk(lbn), lbn);         /* 1 read */                //@rmw-read
    read_healthy_parity(lbn, &old_p, &old_q);              /* 1 read per healthy P / Q */ //@rmw-read
    int new_p = old_p ^ old_data ^ new_data;               /* P is an XOR */           //@rmw-compute
    int new_q = old_q ^ gf_mul(g_col(lbn), old_data ^ new_data);  /* RAID 6 only: Q */  //@rmw-compute-q
    disk_write(data_disk(lbn), lbn, new_data);             /* 1 write */               //@rmw-write
    write_healthy_parity(lbn, new_p, new_q);   /* 1 write per healthy P / Q: 4 I/Os on RAID 5 */ //@rmw-write
}

void degraded_write(int lbn, int new_data) {       /* the target disk has failed */
    int p = new_data;                                                                  //@deg-read
    for_each_other_data_block(lbn, o) p ^= disk_read(o, stripe_of(lbn));  /* rebuild parity from survivors */ //@deg-read
    int q = weighted_sum(lbn, new_data);           /* RAID 6 only: Q from the same blocks */ //@deg-compute-q
    write_healthy_parity(lbn, p, q);    /* P and/or Q, whichever survived: the value lives only in parity */ //@deg-write
}

void rebuild(disk_t fresh) {
    for (int s = 0; s < stripes; s++) {                                                //@rebuild
        int v = mirrored ? disk_read(partner(fresh), s)  /* RAID 1/10: copy the partner */ //@rebuild-copy
                         : reconstruct(fresh, s);  /* XOR of survivors; RAID 6 may need Q */ //@rebuild-xor
        disk_write(fresh, s, v);                                                       //@rebuild-write
    }
}

void on_disk_failure(disk_t d) { mark_failed(d); degraded = true; }                    //@fail
`);
