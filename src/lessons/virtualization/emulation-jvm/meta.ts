import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'emulation-jvm',
  chapter: 'virtualization',
  order: 70,
  type: 'explorer',
  level: 1,
  title: { en: 'Emulation and Application Virtual Machines', 'zh-TW': '模擬器與應用程式虛擬機器' },
  summary: {
    en: 'See how running code for a different instruction set differs from virtualization, and how the Java virtual machine loads, verifies, interprets and compiles programs for any host.',
    'zh-TW':
      '看執行另一種指令集的程式碼與虛擬化有何不同，以及 Java 虛擬機器如何為任何主機載入、驗證、直譯與編譯程式。',
  },
  tags: [
    'emulation',
    'QEMU',
    'Rosetta',
    'JVM',
    'bytecode',
    'JIT',
    'class loader',
    'bytecode verifier',
    '模擬器',
    '位元組碼', // term-ok: zh search alias
  ],
  prerequisites: ['trap-and-emulate'],
  references: [
    'Lindholm et al. — The Java Virtual Machine Specification (SE 21); QEMU documentation — TCG; Apple — About the Rosetta Translation Environment',
    'OpenJDK — JEP 411: Deprecate the Security Manager for Removal; JEP 486: Permanently Disable the Security Manager',
  ],
};

export default meta;
