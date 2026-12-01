import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the three codes. Not meant to compile. */
export const parityCode = parseMarkedCode(`
uint16_t parity_encode(uint8_t data) {
    int p = __builtin_parity(data);            /* 1 if the number of 1s is odd */      //@encode
    return (data << 1) | p;                    /* append: even number of 1s overall */  //@encode
}
bool parity_ok(uint16_t word) {
    return __builtin_parity(word) == 0;        /* odd count => error detected */       //@check
}
`);

export const crcCode = parseMarkedCode(`
uint8_t crc_feed(uint8_t reg, int bit, uint8_t poly_low, int r) {
    int out = (reg >> (r - 1)) & 1;            /* the bit about to be shifted out */   //@crc-step
    reg = ((reg << 1) | bit) & ((1 << r) - 1); /* Horner: reg = reg * x + bit */       //@crc-step
    if (out) reg ^= poly_low;                  /* subtract (XOR) the generator */      //@crc-step
    return reg;                                                                        //@crc-step
}
bool crc_ok(const int *bits, int n, uint8_t poly_low, int r) {
    uint8_t reg = 0;                                                                   //@crc-verify
    for (int i = 0; i < n; i++) reg = crc_feed(reg, bits[i], poly_low, r);             //@crc-verify
    return reg == 0;                           /* a valid codeword divides evenly */   //@crc-verify
}
`);

export const hammingCode = parseMarkedCode(`
/* positions 1..7 = p1 p2 d1 p4 d2 d3 d4; w[0] is the overall parity bit of SEC-DED */
void hamming_encode(int w[8], bool secded) {
    w[1] = w[3] ^ w[5] ^ w[7];                 /* p1 covers 1,3,5,7 */                 //@h-p1
    w[2] = w[3] ^ w[6] ^ w[7];                 /* p2 covers 2,3,6,7 */                 //@h-p2
    w[4] = w[5] ^ w[6] ^ w[7];                 /* p4 covers 4,5,6,7 */                 //@h-p4
    if (secded) w[0] = w[1]^w[2]^w[3]^w[4]^w[5]^w[6]^w[7];   /* overall parity */       //@h-p0
}
int hamming_syndrome(const int w[8]) {
    int s = 0;
    if (w[1] ^ w[3] ^ w[5] ^ w[7]) s += 1;     /* check of p1 */                       //@h-s1
    if (w[2] ^ w[3] ^ w[6] ^ w[7]) s += 2;     /* check of p2 */                       //@h-s2
    if (w[4] ^ w[5] ^ w[6] ^ w[7]) s += 4;     /* s == position of a single error */   //@h-s4
    return s;                                                                          //@h-syndrome
}
void hamming_correct(int w[8]) {
    int s = hamming_syndrome(w);
    if (s != 0) w[s] ^= 1;                     /* flip the bit the syndrome points to */ //@h-correct
}
int secded_decode(int w[8]) {                  /* returns 0 ok / 1 corrected / 2 double error */
    int s = hamming_syndrome(w);
    int overall = w[0]^w[1]^w[2]^w[3]^w[4]^w[5]^w[6]^w[7];   /* 0 if the total is even */ //@h-overall
    if (s != 0 && overall == 0) return 2;      /* even number of errors: detect only */ //@h-double
    if (s == 0 && overall == 1) { w[0] ^= 1; return 1; }     /* the error is in P0 itself */ //@h-fix0
    if (s != 0) { w[s] ^= 1; return 1; }                                               //@h-secded-fix
    return 0;
}
`);
