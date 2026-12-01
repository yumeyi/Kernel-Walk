/**
 * Pure helpers for blocking counting semaphores (textbook definition) shared by the classic
 * synchronization lessons: wait() decrements and a negative value puts the caller in a FIFO queue;
 * signal() increments and wakes the head of the queue while the value is still ≤ 0.
 * The caller advances the program counters (a woken thread's wait() is complete).
 */
export interface SemSet {
  readonly values: Readonly<Record<string, number>>;
  readonly queues: Readonly<Record<string, readonly number[]>>;
}

export function createSems(initial: Record<string, number>): SemSet {
  return {
    values: { ...initial },
    queues: Object.fromEntries(Object.keys(initial).map((k) => [k, [] as number[]])),
  };
}

export function semWait(
  set: SemSet,
  name: string,
  thread: number,
): { set: SemSet; blocked: boolean } {
  const value = (set.values[name] ?? 0) - 1;
  const values = { ...set.values, [name]: value };
  if (value < 0) {
    return {
      set: { values, queues: { ...set.queues, [name]: [...(set.queues[name] ?? []), thread] } },
      blocked: true,
    };
  }
  return { set: { values, queues: set.queues }, blocked: false };
}

export function semSignal(set: SemSet, name: string): { set: SemSet; woken: number | null } {
  const value = (set.values[name] ?? 0) + 1;
  const values = { ...set.values, [name]: value };
  const queue = set.queues[name] ?? [];
  if (value <= 0 && queue.length > 0) {
    return {
      set: { values, queues: { ...set.queues, [name]: queue.slice(1) } },
      woken: queue[0]!,
    };
  }
  return { set: { values, queues: set.queues }, woken: null };
}
