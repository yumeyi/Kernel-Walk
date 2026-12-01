import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o burst_pred burst_pred.c */
export const code = parseMarkedCode(`
#include <stdio.h>

double predict_next(double alpha, double actual_burst, double prev_tau) {
    if (alpha <= 0.0)                               /* ignore history, keep tau_0 */ //@alpha-zero
        return prev_tau;
    if (alpha >= 1.0)                               /* rely only on most recent burst */ //@alpha-one
        return actual_burst;
    return alpha * actual_burst + (1.0 - alpha) * prev_tau;  /* EWMA */ //@ewma-step
}

int main(void) {
    const double bursts[] = { 4, 6, 3, 5, 15, 16, 15 };
    const int n = (int)(sizeof(bursts) / sizeof(bursts[0]));
    double alpha = 0.5;
    double tau = 12.0;                              /* initial estimate tau_0 */

    for (int i = 0; i < n; i++) {                   //@loop
        printf("n=%d  t=%.1f  tau=%.2f\\n", i, bursts[i], tau);
        tau = predict_next(alpha, bursts[i], tau);
    }
    printf("next forecast tau_%d = %.2f\\n", n, tau);
    return 0;
}
`);
