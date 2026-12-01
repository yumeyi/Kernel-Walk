import { parseMarkedCode } from '@/engine/code';
import { ROLE_DOMAINS, TE_RULES, USER_ROLES } from './model';

/** Policy excerpt in SELinux-like syntax, generated from the same data the engine checks; not meant to compile. */
const lines: string[] = [
  '# 1. DAC: classic UNIX permission bits                  //@init',
  'allow if uid == 0  or  mode grants the permission     //@dac',
  '',
  '# 2. RBAC: users may enter roles, roles may run in domains',
  ...Object.entries(USER_ROLES).map(
    ([u, rs]) => `user ${u} roles { ${rs.join(' ')} };  //@rbac-user-${u}`,
  ),
  ...Object.entries(ROLE_DOMAINS).map(
    ([r, ds]) => `role ${r} types { ${ds.join(' ')} };  //@rbac-role-${r}`,
  ),
  '',
  '# 3. Type enforcement (MAC): default deny',
  ...TE_RULES.map(
    (r) =>
      `allow ${r.domain} ${r.type}:file { ${r.perms.join(' ')} };  //@te-${r.domain}-${r.type}`,
  ),
  '# no matching allow rule: denied  //@te-default',
  '',
  '# Decision',
  'granted only if DAC and RBAC and TE all allow  //@final-allow',
  'any single denial denies the request  //@final-deny',
];

export const code = parseMarkedCode(lines.join('\n'));

/** Multilevel security rules as pseudocode; levels are compared as numbers (higher = more). */
export const codeMls = parseMarkedCode(
  [
    '# subj, obj: levels 0 < 1 < 2 < 3   //@mls-init',
    'compare subj with obj               //@mls-cmp',
    '',
    '# Bell–LaPadula (confidentiality)',
    'no read up:    read  if obj <= subj  //@blp-read',
    'no write down: write if obj >= subj  //@blp-write',
    '',
    '# Biba (integrity): the mirror image',
    'no read down:  read  if obj >= subj  //@biba-read',
    'no write up:   write if obj <= subj  //@biba-write',
    '',
    '# mandatory: no owner can override',
    'access granted  //@mls-allow',
    'access denied   //@mls-deny',
  ].join('\n'),
);
