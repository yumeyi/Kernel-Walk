import { describe, expect, it } from 'vitest';
import { buildSystemTrace } from './engine';
import { LISTINGS } from './listings';
import { vmVsContainer } from './scenarios/vmVsContainer';

// Fix15 regression tests for System in Motion (Linux 6.x function names and files).

const listingText = (id: keyof typeof LISTINGS) => LISTINGS[id].code.code;

describe('Fix15 vm-vs-container', () => {
  it('item 1: KVM enters the guest and handles the exit from vcpu_enter_guest(), as in Linux 6.x', () => {
    const code = listingText('kvmHost');
    expect(LISTINGS.kvmHost.title).toContain('arch/x86/kvm/x86.c');
    expect(code).toContain('static int vcpu_enter_guest(struct kvm_vcpu *vcpu)');
    expect(code).toContain('kvm_x86_call(vcpu_run)');
    expect(code).toContain('kvm_x86_call(handle_exit)');
    // vmx_vmenter() was folded into __vmx_vcpu_run() before 6.1; there is no plain handle_exit().
    expect(code).not.toMatch(/\bvmx_vmenter\(/);
    expect(code).not.toMatch(/return handle_exit\(/);
    const lines = LISTINGS.kvmHost.code.marks;
    const at = (m: string) => Math.min(...lines[m]!);
    expect(at('vmenter')).toBeLessThan(at('vmexit'));
    expect(at('vmexit')).toBeLessThan(at('handle'));
  });

  it('item 1: the VM exit and exit-handling stacks run under vcpu_enter_guest()', () => {
    for (const cores of [1, 2] as const) {
      const t = buildSystemTrace(vmVsContainer, { cores, variant: 'vm' });
      const stackOf = (n: string) => t.find((s) => s.narration.key === n)!.state.stack[0]!;
      expect(stackOf('vc.vm.exit').slice(0, 3)).toEqual([
        'vmx_vcpu_run',
        'vcpu_enter_guest',
        'vcpu_run',
      ]);
      expect(stackOf('vc.vm.handle').slice(0, 4)).toEqual([
        'handle_io',
        'vmx_handle_exit',
        'vcpu_enter_guest',
        'vcpu_run',
      ]);
    }
  });

  it('item 2: do_filp_open() / path_openat() are in fs/namei.c, not fs/open.c', () => {
    expect(LISTINGS.containerKernel.title).toBe('kernel/seccomp.c, fs/namei.c (simplified)');
    expect(listingText('containerKernel')).toContain('do_filp_open');
  });
});
