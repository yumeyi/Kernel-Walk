import type { Localized } from '@/i18n/locales';
import type { Input, MlsInput } from './engine';

export type Preset =
  | { id: string; label: Localized; mode: 'te'; input: Input }
  | { id: string; label: Localized; mode: 'mls'; input: MlsInput };

export const PRESETS: Preset[] = [
  {
    id: 'normal',
    label: {
      en: 'Normal: the web server reads a web page',
      'zh-TW': '正常：網頁伺服器讀取網頁檔',
    },
    mode: 'te',
    input: { proc: 'httpd', obj: 'index', perm: 'read' },
  },
  {
    id: 'root-shadow',
    label: {
      en: 'Compromised root web server reads the password file',
      'zh-TW': '被入侵、以 root 執行的網頁伺服器讀取密碼檔',
    },
    mode: 'te',
    input: { proc: 'httpd-root', obj: 'shadow', perm: 'read' },
  },
  {
    id: 'sneaky',
    label: {
      en: 'Bob tries the admin role to read the password file',
      'zh-TW': 'Bob 試圖用管理員角色讀取密碼檔',
    },
    mode: 'te',
    input: { proc: 'sneaky', obj: 'shadow', perm: 'read' },
  },
  {
    id: 'dac-only',
    label: {
      en: 'Type enforcement allows it, but the file mode does not',
      'zh-TW': '型別強制允許，但檔案模式不允許',
    },
    mode: 'te',
    input: { proc: 'httpd', obj: 'weblog', perm: 'write' },
  },
  {
    id: 'admin',
    label: {
      en: 'The admin role edits the web server configuration',
      'zh-TW': '管理員角色編輯網頁伺服器設定檔',
    },
    mode: 'te',
    input: { proc: 'admin', obj: 'conf', perm: 'write' },
  },
  {
    id: 'blp-read-up',
    label: {
      en: 'Bell–LaPadula: a confidential subject tries to read a secret file',
      'zh-TW': 'Bell–LaPadula：「密」等級的主體試圖讀取「機密」檔案',
    },
    mode: 'mls',
    input: { model: 'blp', subj: 1, obj: 2, perm: 'read' },
  },
  {
    id: 'blp-write-down',
    label: {
      en: 'Bell–LaPadula: a top-secret subject tries to write an unclassified file',
      'zh-TW': 'Bell–LaPadula：「極機密」等級的主體試圖寫入「公開」檔案',
    },
    mode: 'mls',
    input: { model: 'blp', subj: 3, obj: 0, perm: 'write' },
  },
  {
    id: 'blp-write-up',
    label: {
      en: 'Bell–LaPadula: writing up is allowed, reading it back is not',
      'zh-TW': 'Bell–LaPadula：可以往上寫，卻不能讀回來',
    },
    mode: 'mls',
    input: { model: 'blp', subj: 1, obj: 3, perm: 'write' },
  },
  {
    id: 'biba-write-up',
    label: {
      en: 'Biba: a low-integrity subject tries to modify system data',
      'zh-TW': 'Biba：低完整性主體試圖修改系統資料',
    },
    mode: 'mls',
    input: { model: 'biba', subj: 0, obj: 3, perm: 'write' },
  },
  {
    id: 'biba-read-down',
    label: {
      en: 'Biba: a high-integrity subject tries to read low-integrity input',
      'zh-TW': 'Biba：高完整性主體試圖讀取低完整性的輸入',
    },
    mode: 'mls',
    input: { model: 'biba', subj: 2, obj: 0, perm: 'read' },
  },
];
