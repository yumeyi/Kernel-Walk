/** Player step interval on the System in Motion page at 1× speed (ms). */
export const SYSTEM_STEP_MS = 2200;

/**
 * Travel time of the message dot: 0.9 s at 1×, shorter at higher speeds so it always lands well
 * before the player moves on (SYSTEM_STEP_MS / speed).
 */
export const tokenSeconds = (speed: number) => Math.min(0.9, 1.5 / Math.max(speed, 0.25));
