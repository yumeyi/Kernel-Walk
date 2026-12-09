import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['uefi', 'bios'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'firmware' | 'bootloader' | 'kernel' | 'init' | 'login';
export const PHASES: Phase[] = ['firmware', 'bootloader', 'kernel', 'init', 'login'];
export type Where = 'flash' | 'disk' | 'ram';

export interface State {
  /** null before power-on: no stage has started. */
  phase: Phase | null;
  /** The program that is running right now (`off` before power-on; the firmware is named by type). */
  running:
    'off' | 'uefi' | 'bios' | 'mbr' | 'bootloader' | 'kernel' | 'initramfs' | 'init' | 'login';
  /** Components already copied into RAM, in load order. */
  inRam: string[];
  /** Where the running code was fetched from: `disk` only when this step reads it from disk. */
  from: Where | null;
  rootMounted: boolean;
  userSpace: boolean;
}

interface Scripted {
  key: StringKey;
  /** One mark, or every line the step runs. */
  mark: string | string[];
  phase: Phase;
  running: State['running'];
  from: Where;
  load?: string[];
  /** Components released from RAM by this step. */
  unload?: string[];
  rootMounted?: boolean;
  userSpace?: boolean;
}

const COMMON_TAIL: Scripted[] = [
  // With an initramfs, its /init is PID 1 in user mode; it mounts the real root itself.
  {
    key: 'step.initramfs',
    mark: 'initramfs',
    // Still part of kernel start-up: the real init has not run yet.
    phase: 'kernel',
    running: 'initramfs',
    from: 'ram',
    userSpace: true,
  },
  {
    key: 'step.root',
    mark: 'mountroot',
    phase: 'kernel',
    running: 'initramfs',
    from: 'ram',
    rootMounted: true,
  },
  {
    key: 'step.init',
    mark: 'spawn-init',
    phase: 'init',
    running: 'init',
    from: 'disk',
    load: ['init'],
    // switch_root deletes the initramfs contents, freeing that memory, before it executes init.
    unload: ['initramfs'],
    userSpace: true,
  },
  { key: 'step.services', mark: 'services', phase: 'init', running: 'init', from: 'ram' },
  { key: 'step.login', mark: 'login', phase: 'login', running: 'login', from: 'ram' },
];

/** The kernel steps; only the BIOS path had MBR code in RAM to free (UEFI loads no MBR). */
const kernelSteps = (bios: boolean): Scripted[] => [
  {
    key: 'step.kernelStart',
    mark: ['kernel-jump', 'kernel'],
    phase: 'kernel',
    running: 'kernel',
    from: 'ram',
  },
  {
    key: bios ? 'step.kernelInit' : 'step.kernelInitUefi',
    mark: 'setup',
    phase: 'kernel',
    running: 'kernel',
    from: 'ram',
    // the kernel's memory manager takes over all of RAM: the MBR and bootloader code are done
    unload: bios ? ['mbr', 'bootloader'] : ['bootloader'],
  },
];

const SCRIPTS: Record<ScenarioId, Scripted[]> = {
  uefi: [
    { key: 'step.reset', mark: 'fw-reset', phase: 'firmware', running: 'uefi', from: 'flash' },
    { key: 'step.post', mark: 'fw-post', phase: 'firmware', running: 'uefi', from: 'flash' },
    {
      key: 'step.uefiEntry',
      mark: 'fw-entry',
      phase: 'firmware',
      running: 'uefi',
      from: 'flash',
    },
    {
      key: 'step.secureBoot',
      mark: ['fw-load', 'fw-verify'],
      phase: 'firmware',
      running: 'uefi',
      from: 'flash',
      // the image has to be in memory before its signature can be checked
      load: ['bootloader'],
    },
    {
      key: 'step.loadEfi',
      mark: 'fw-jump',
      phase: 'bootloader',
      running: 'bootloader',
      // read into RAM by the previous step, like the MBR and the second stage on the BIOS path
      from: 'ram',
    },
    {
      key: 'step.loadKernel',
      mark: 'loadkernel',
      phase: 'bootloader',
      running: 'bootloader',
      from: 'ram',
      load: ['kernel', 'initramfs'],
    },
    ...kernelSteps(false),
    ...COMMON_TAIL,
  ],
  bios: [
    { key: 'step.reset', mark: 'bios-reset', phase: 'firmware', running: 'bios', from: 'flash' },
    { key: 'step.post', mark: 'bios-post', phase: 'firmware', running: 'bios', from: 'flash' },
    {
      key: 'step.biosMbr',
      mark: 'bios-mbr',
      phase: 'firmware',
      running: 'bios',
      from: 'flash',
      load: ['mbr'],
    },
    { key: 'step.mbrCode', mark: 'mbr-jump', phase: 'bootloader', running: 'mbr', from: 'ram' },
    {
      key: 'step.stage2',
      mark: 'stage2',
      phase: 'bootloader',
      running: 'mbr',
      from: 'ram',
      load: ['bootloader'],
    },
    {
      key: 'step.stage2Jump',
      mark: 'stage2-jump',
      phase: 'bootloader',
      running: 'bootloader',
      from: 'ram',
    },
    {
      key: 'step.loadKernel',
      mark: 'loadkernel',
      phase: 'bootloader',
      running: 'bootloader',
      from: 'ram',
      load: ['kernel', 'initramfs'],
    },
    ...kernelSteps(true),
    ...COMMON_TAIL,
  ],
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  // Power off: nothing runs yet, so no stage is lit.
  let s: State = {
    phase: null,
    running: 'off',
    inRam: [],
    from: null,
    rootMounted: false,
    userSpace: false,
  };
  const steps: Step<State, StringKey>[] = [
    { state: s, narration: { key: `init.${scenario}` as StringKey }, marks: [] },
  ];
  for (const sc of SCRIPTS[scenario]) {
    s = {
      phase: sc.phase,
      running: sc.running,
      from: sc.from,
      inRam: [...s.inRam, ...(sc.load ?? [])].filter((c) => !sc.unload?.includes(c)),
      rootMounted: sc.rootMounted ?? s.rootMounted,
      userSpace: sc.userSpace ?? s.userSpace,
    };
    steps.push({ state: s, narration: { key: sc.key }, marks: [sc.mark].flat() });
  }
  return steps;
}
