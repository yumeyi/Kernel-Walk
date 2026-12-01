import { defineStrings } from '@/i18n/I18nProvider';

export const vmVsContainerStrings = defineStrings({
  en: {
    'scenario.vm-vs-container': 'Container vs. Virtual Machine',
    'variant.container': 'Container (namespaces + seccomp)',
    'variant.vm': 'Virtual Machine (VT-x + EPT)',
    'vc.prog.ctr': 'nginx (container)',
    'vc.prog.vm': 'QEMU vCPU (guest VM)',
    'vc.lbl.seccomp': 'Seccomp filter',
    'vc.lbl.vmm': 'KVM hypervisor',
    'vc.lbl.ept': 'Guest PT + EPT',
    'vc.ram.guest': 'Guest / NS view',
    'vc.cell.ns': 'mntns: /ctr-root',
    'vc.cell.ept': 'GVA → GPA → HPA',
    'vc.cell.allow': 'allowed',
    'vc.cell.virtio': 'queued for QEMU',
    'vc.obs.0':
      'The namespaces a process belongs to. A containerized process has its own mount, PID, network… namespaces.',
    'vc.obs.1':
      'The seccomp mode of a process: 2 means a filter is installed (Docker and Podman install one by default).',
    'vc.obs.2':
      'VM exits per reason (I/O, EPT violation, HLT…) and how long KVM took to handle them, live.',
    'vc.obs.3':
      'Whether the CPU supports hardware virtualization (Intel VT-x: vmx, AMD-V: svm) and EPT.',
    'vc.ctr.start':
      'Inside a container, `nginx` is an ordinary host process: it runs directly on the host CPU in user mode (CPL 3), on the one host kernel.',
    'vc.ctr.trap': '`open("/data/config")` is a normal `syscall` straight into the host kernel.',
    'vc.ctr.seccomp':
      'Before running the call, the host kernel passes it through the container’s seccomp filter, a small BPF program that allows or rejects system calls by number and arguments. Namespaces need no check here: they change what names refer to, as the next step shows. (cgroups, the third ingredient, limit resources such as memory and CPU time.)',
    'vc.ctr.vfs':
      'The host VFS resolves `/data/config` in the container’s mount namespace (`mntns`), so the path leads into the container’s root file system, and opens the file.',
    'vc.ctr.ret':
      'One `sysret` returns to `nginx` with file descriptor 4. There is no second kernel and no hypervisor on the way.',
    'vc.vm.start':
      'The VM’s virtual CPU is a QEMU thread (P1) that has entered KVM with `ioctl(KVM_RUN)`. The CPU now runs the guest in **VMX non-root** mode: here the guest kernel’s virtio-blk driver, executing natively. Only sensitive operations leave the guest.',
    'vc.vm.ept':
      'The driver writes a request into the virtqueue in guest memory. On a TLB miss the MMU walks **two dimensions**: the guest’s page tables turn the guest-virtual address into a guest-physical one, and the EPT (extended page tables, owned by KVM) turns every guest-physical address on the way, including those of the guest’s page-table pages, into a host-physical one. That can take up to 24 memory reads instead of 4.',
    'vc.vm.exit':
      'The driver rings the device with `outw` to an I/O port, an instruction the VMCS (virtual-machine control structure) says to intercept. The CPU performs a **VM exit**: it saves the guest’s state in the VMCS, loads the host’s, and continues in KVM (VMX root mode, ring 0). KVM reads the exit reason from a VMCS field: 30, “I/O instruction”.',
    'vc.vm.handle':
      'KVM sees that QEMU registered this port as an ioeventfd, so it only signals that event and is done. QEMU’s I/O thread will read the request from guest RAM (mapped in QEMU’s own address space) and read the disk image with ordinary host system calls.',
    'vc.vm.enter':
      'KVM executes `VMRESUME` (**VM entry**): the CPU reloads the guest’s state from the VMCS and the guest continues right after its `outw`, in VMX non-root mode.',
    'vc.done':
      'A container is a group of host processes, isolated on the one host kernel by namespaces, seccomp and cgroups; its system calls cost what any system call costs. A VM runs a whole guest kernel; hardware isolates it with VMX modes and EPT, at the price of VM exits and two-dimensional page walks.',
  },
  'zh-TW': {
    'scenario.vm-vs-container': '容器與虛擬機器對照',
    'variant.container': '容器（namespace＋seccomp）',
    'variant.vm': '虛擬機器（VT-x＋EPT）',
    'vc.prog.ctr': 'nginx（容器內）',
    'vc.prog.vm': 'QEMU vCPU（客體 VM）',
    'vc.lbl.seccomp': 'Seccomp 過濾器',
    'vc.lbl.vmm': 'KVM hypervisor',
    'vc.lbl.ept': '客體 PT＋EPT',
    'vc.ram.guest': '客體／NS 視角',
    'vc.cell.ns': 'mntns: /ctr-root',
    'vc.cell.ept': 'GVA → GPA → HPA',
    'vc.cell.allow': '通過檢查',
    'vc.cell.virtio': '請求已交給 QEMU',
    'vc.obs.0': '列出行程所屬的 namespace。容器內的行程有自己的 mount、PID、網路等 namespace。',
    'vc.obs.1': '行程的 seccomp 模式：2 代表已裝上過濾器（Docker 與 Podman 預設都會裝）。',
    'vc.obs.2':
      '即時顯示各種原因（I/O、EPT 違規、HLT…）的 VM Exit 次數，以及 KVM 處理它們花的時間。',
    'vc.obs.3': 'CPU 是否支援硬體虛擬化（Intel VT-x：vmx，AMD-V：svm）以及 EPT。',
    'vc.ctr.start':
      '容器裡的 `nginx` 就是一般的主機行程：它直接在主機 CPU 的使用者模式（CPL 3）執行，使用唯一的主機作業系統核心。',
    'vc.ctr.trap': '`open("/data/config")` 就是一般的 `syscall`，直接進入主機核心。',
    'vc.ctr.seccomp':
      '執行這個呼叫之前，主機核心先讓它通過容器的 seccomp 過濾器：一段小型 BPF 程式，依系統呼叫編號與參數決定允許或拒絕。namespace 不需要在這裡檢查：它改變的是名稱指向什麼，下一步就會看到。（第三個要素 cgroup 則限制記憶體、CPU 時間等資源用量。）',
    'vc.ctr.vfs':
      '主機 VFS 在容器的 mount namespace（`mntns`）中解析 `/data/config`，所以路徑會落在容器自己的根檔案系統裡，然後開啟檔案。',
    'vc.ctr.ret':
      '一次 `sysret` 就帶著檔案描述子 4 回到 `nginx`。過程中沒有第二個作業系統核心，也沒有經過 hypervisor。',
    'vc.vm.start':
      '虛擬機器的虛擬 CPU 是 QEMU 的一個執行緒（P1），它已用 `ioctl(KVM_RUN)` 進入 KVM。CPU 現在以 **VMX non-root** 模式執行客體：這裡是客體核心的 virtio-blk 驅動程式，以原生速度執行。只有敏感操作才會離開客體。',
    'vc.vm.ept':
      '驅動程式把請求寫進客體記憶體裡的 virtqueue。TLB 未命中時，MMU 要走訪**二維**的 page table（頁表）：客體的 page table 把客體虛擬位址轉成客體實體位址，而途中每一個客體實體位址（包括客體 page table 本身所在的 page）都要再經 EPT（extended page tables，由 KVM 擁有）轉成主機實體位址。最多可能要讀 24 次記憶體，而不是 4 次。',
    'vc.vm.exit':
      '驅動程式用 `outw` 寫 I/O 埠來通知裝置，而 VMCS（virtual-machine control structure）設定要攔截這種指令。CPU 執行 **VM Exit**：把客體狀態存進 VMCS、載入主機狀態，以 VMX root 模式（ring 0）在 KVM 中繼續執行。KVM 從 VMCS 的欄位讀出離開原因：30，即「I/O 指令」。',
    'vc.vm.handle':
      'KVM 發現 QEMU 已把這個埠登記為 ioeventfd，於是只發出這個事件通知就完成了。之後由 QEMU 的 I/O 執行緒從客體 RAM（映射在 QEMU 自己的位址空間）讀出請求，再用一般的主機系統呼叫讀取磁碟映像檔。',
    'vc.vm.enter':
      'KVM 執行 `VMRESUME`（**VM Entry**）：CPU 從 VMCS 重新載入客體狀態，客體以 VMX non-root 模式從 `outw` 的下一道指令繼續執行。',
    'vc.done':
      '容器是一群主機行程，在唯一的主機作業系統核心上靠 namespace、seccomp 與 cgroup 隔離；它的系統呼叫成本和一般系統呼叫一樣。虛擬機器執行完整的客體核心，由硬體以 VMX 模式與 EPT 隔離，代價是 VM Exit 與二維的 page walk。',
  },
});
