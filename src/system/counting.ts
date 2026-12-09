/**
 * What each kind of event counts, the same in every scenario (Fix16 C10). Scenarios give these
 * counts in `ScenarioEvent.counts`; system calls, mode switches and context switches are derived by
 * the engine. `fix16.test.ts` checks every step of every scenario against the rules marked ✓.
 *
 * | Event                                         | Counters                                          |
 * | --------------------------------------------- | ------------------------------------------------- |
 * | TLB lookup that misses (a page walk follows)  | tlbMiss +1 ✓ (a step that fills N entries counts ≥ N) |
 * | page fault                                    | exception +1, tlbMiss +1 (the walk that failed)    |
 * | retry of the faulting access                  | tlbMiss +1 ✓ (x86 caches no not-present entry, so the retry walks again) |
 * | cache line brought in from RAM or another CPU | cacheMiss +1 per line ✓ (a step that adds N lines counts ≥ N) |
 * | CPU copy of N bytes (copy_to_user, memcpy)    | copyBytes N; from one 64-byte line up, cacheMiss 2·⌈N / 64⌉ ✓ (source lines read, destination lines allocated) |
 * | copy of a few bytes (keystrokes, a path)      | copyBytes N only: assumed cache hits               |
 * | device interrupt, IPI, timer interrupt        | interrupt +1                                      |
 * | disk command                                  | diskIo +1; dmaBytes for the data the device moves  |
 */

/** Cache line size used by every scenario. */
export const CACHE_LINE = 64;

/** Cache misses of a CPU copy of `bytes`: each source line read and each destination line allocated. */
export const copyCacheMisses = (bytes: number): number =>
  bytes >= CACHE_LINE ? 2 * Math.ceil(bytes / CACHE_LINE) : 0;
