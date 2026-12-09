import { N } from './engine';

/*
 * Seats go counter-clockwise on screen (SVG angles grow clockwise, so they decrease here). Facing
 * the table, a philosopher's left hand is then on the clockwise side, where chopstick i lies, as the
 * conventions say: Pi has ci on the left and c(i+1) on the right (L-U11-04).
 */
export const seatAngle = (i: number) => -90 - i * (360 / N);
/** Chopstick k lies between P(k−1) on its right and Pk on its left. */
export const chopstickAngle = (k: number) => seatAngle(k) + 180 / N;
