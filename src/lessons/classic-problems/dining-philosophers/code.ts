import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of philosopher N−1 (all philosophers run the same code). */
const A = (i: number) => `//@t1-${i},t2-${i},t3-${i},t4-${i},t5-${i}`;

const SOURCES: Record<ScenarioId, string> = {
  naive: `
semaphore chopstick[5] = {1, 1, 1, 1, 1};

void philosopher(int i) {               /* eats once */
    int left = i, right = (i + 1) % 5;
    wait(&chopstick[left]);                                        ${A(0)}
    wait(&chopstick[right]);            /* everybody waits here! */ ${A(1)}
    eat();                                                         ${A(2)}
    signal(&chopstick[right]);                                     ${A(3)}
    signal(&chopstick[left]);                                      ${A(4)}
}`,
  asymmetric: `
semaphore chopstick[5] = {1, 1, 1, 1, 1};

void philosopher(int i) {
    int left = i, right = (i + 1) % 5;
    int first  = (i % 2 == 0) ? left : right;   /* odd: right first */
    int second = (i % 2 == 0) ? right : left;
    wait(&chopstick[first]);                                       ${A(0)}
    wait(&chopstick[second]);                                      ${A(1)}
    eat();                                                         ${A(2)}
    signal(&chopstick[second]);                                    ${A(3)}
    signal(&chopstick[first]);                                     ${A(4)}
}`,
  ordered: `
semaphore chopstick[5] = {1, 1, 1, 1, 1};

void philosopher(int i) {
    int a = i, b = (i + 1) % 5;
    int first  = a < b ? a : b;         /* lower number first */
    int second = a < b ? b : a;         /* (philosopher 4 takes 0, then 4) */
    wait(&chopstick[first]);                                       ${A(0)}
    wait(&chopstick[second]);                                      ${A(1)}
    eat();                                                         ${A(2)}
    signal(&chopstick[second]);                                    ${A(3)}
    signal(&chopstick[first]);                                     ${A(4)}
}`,
  room: `
semaphore chopstick[5] = {1, 1, 1, 1, 1};
semaphore room = 4;                     /* at most 4 at the table */

void philosopher(int i) {
    int left = i, right = (i + 1) % 5;
    wait(&room);                        /* sit down */             ${A(0)}
    wait(&chopstick[left]);                                        ${A(1)}
    wait(&chopstick[right]);                                       ${A(2)}
    eat();                                                         ${A(3)}
    signal(&chopstick[right]);                                     ${A(4)}
    signal(&chopstick[left]);                                      ${A(5)}
    signal(&room);                      /* leave */                ${A(6)}
}`,
};

const CACHE = new Map<ScenarioId, MarkedCode>();

export function codeFor(id: ScenarioId): MarkedCode {
  let c = CACHE.get(id);
  if (!c) {
    c = parseMarkedCode(SOURCES[id]);
    CACHE.set(id, c);
  }
  return c;
}
