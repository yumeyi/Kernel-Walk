import { parseMarkedCode } from '@/engine/code';

/** Pseudocode of the four storage schemes and the attacks on them; not meant to compile. */
export const code = parseMarkedCode(`
server stores, per account:
    stored = password                              //@plain
    stored = H(password)                           //@hash
    stored = salt + H(salt + password)             //@salt
    stored = salt + H(H(...H(salt + password)...)) // 1000 rounds  //@slow

attacker 1: precomputed table (built once, reusable)
    for w in dictionary: table[H(w)] = w           //@table-build
    password = table[stored_hash]                  //@table-lookup

attacker 2: guess per account
    for w in dictionary:
        if H([salt +] w) == stored_hash: found     /* no salt: H(w) */ //@guess

login:
    ok = password_ok and (no_mfa or second_factor_ok)  //@login
`);
