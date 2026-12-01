import type { Localized } from '@/i18n/locales';

export type Perm = 'read' | 'write';
export const PERMS: Perm[] = ['read', 'write'];

export interface Proc {
  id: string;
  label: Localized;
  uid: number;
  /** SELinux-style security context: user : role : domain (type). */
  user: string;
  role: string;
  domain: string;
}
export interface Obj {
  id: string;
  label: Localized;
  path: string;
  type: string;
  owner: number;
  /** UNIX mode as an octal string; group bits are ignored in this model. */
  mode: string;
}

export const PROCS: Proc[] = [
  {
    id: 'httpd',
    label: { en: 'Web server (uid 48)', 'zh-TW': '網頁伺服器（uid 48）' },
    uid: 48,
    user: 'system_u',
    role: 'system_r',
    domain: 'httpd_t',
  },
  {
    id: 'httpd-root',
    label: {
      en: 'Compromised web server running as root',
      'zh-TW': '被入侵、以 root 執行的網頁伺服器',
    },
    uid: 0,
    user: 'system_u',
    role: 'system_r',
    domain: 'httpd_t',
  },
  {
    id: 'staff',
    label: { en: 'Alice’s shell (uid 1000)', 'zh-TW': 'Alice 的 shell（uid 1000）' },
    uid: 1000,
    user: 'staff_u',
    role: 'staff_r',
    domain: 'staff_t',
  },
  {
    id: 'admin',
    label: { en: 'Alice after switching to the admin role', 'zh-TW': 'Alice 切換成管理員角色之後' },
    uid: 0,
    user: 'staff_u',
    role: 'sysadm_r',
    domain: 'sysadm_t',
  },
  {
    id: 'guest',
    label: { en: 'Bob’s shell (uid 1001)', 'zh-TW': 'Bob 的 shell（uid 1001）' },
    uid: 1001,
    user: 'user_u',
    role: 'user_r',
    domain: 'user_t',
  },
  {
    id: 'sneaky',
    label: {
      en: 'Bob trying to enter the admin role',
      'zh-TW': 'Bob 試圖進入管理員角色',
    },
    uid: 1001,
    user: 'user_u',
    role: 'sysadm_r',
    domain: 'sysadm_t',
  },
];

export const OBJS: Obj[] = [
  {
    id: 'index',
    label: { en: 'Web page', 'zh-TW': '網頁檔' },
    path: '/var/www/html/index.html',
    type: 'httpd_sys_content_t',
    owner: 0,
    mode: '0644',
  },
  {
    id: 'shadow',
    label: { en: 'Password hashes', 'zh-TW': '密碼雜湊檔' },
    path: '/etc/shadow',
    type: 'shadow_t',
    owner: 0,
    mode: '0000',
  },
  {
    id: 'weblog',
    label: { en: 'Web server log', 'zh-TW': '網頁伺服器日誌' },
    path: '/var/log/httpd/access_log',
    type: 'httpd_log_t',
    owner: 0,
    mode: '0640',
  },
  {
    id: 'conf',
    label: { en: 'Web server configuration', 'zh-TW': '網頁伺服器設定檔' },
    path: '/etc/httpd/conf/httpd.conf',
    type: 'httpd_config_t',
    owner: 0,
    mode: '0644',
  },
  {
    id: 'home',
    label: { en: 'Alice’s private notes', 'zh-TW': 'Alice 的私人筆記' },
    path: '/home/alice/notes.txt',
    type: 'user_home_t',
    owner: 1000,
    mode: '0600',
  },
];

/** Which roles each SELinux user may enter. */
export const USER_ROLES: Record<string, string[]> = {
  system_u: ['system_r'],
  staff_u: ['staff_r', 'sysadm_r'],
  user_u: ['user_r'],
};
/** Which domains (process types) each role may run in. */
export const ROLE_DOMAINS: Record<string, string[]> = {
  system_r: ['httpd_t'],
  staff_r: ['staff_t'],
  sysadm_r: ['sysadm_t'],
  user_r: ['user_t'],
};
/** `allow <domain> <type>:file { perms }` — anything not listed is denied. */
export const TE_RULES: { domain: string; type: string; perms: Perm[] }[] = [
  { domain: 'httpd_t', type: 'httpd_sys_content_t', perms: ['read'] },
  { domain: 'httpd_t', type: 'httpd_config_t', perms: ['read'] },
  { domain: 'httpd_t', type: 'httpd_log_t', perms: ['write'] },
  { domain: 'staff_t', type: 'user_home_t', perms: ['read', 'write'] },
  { domain: 'staff_t', type: 'httpd_sys_content_t', perms: ['read'] },
  { domain: 'staff_t', type: 'httpd_config_t', perms: ['read'] },
  { domain: 'sysadm_t', type: 'httpd_config_t', perms: ['read', 'write'] },
  { domain: 'sysadm_t', type: 'httpd_sys_content_t', perms: ['read', 'write'] },
  { domain: 'sysadm_t', type: 'httpd_log_t', perms: ['read'] },
  { domain: 'sysadm_t', type: 'shadow_t', perms: ['read', 'write'] },
  { domain: 'sysadm_t', type: 'user_home_t', perms: ['read'] },
  { domain: 'user_t', type: 'user_home_t', perms: ['read', 'write'] },
];

/** Policy model shown by the lesson: SELinux-style layers, or multilevel security. */
export type Mode = 'te' | 'mls';
export const MODES: Mode[] = ['te', 'mls'];

/** Multilevel security: Bell–LaPadula (confidentiality) or Biba (integrity). */
export type MlsModel = 'blp' | 'biba';
export const MLS_MODELS: MlsModel[] = ['blp', 'biba'];
/** Levels 0 (lowest) … LEVELS − 1 (highest); their names depend on the model. */
export const LEVELS = 4;
