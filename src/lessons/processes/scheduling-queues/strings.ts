import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Nothing has happened yet. Submit jobs; the long-term scheduler decides which jobs enter memory, the short-term scheduler which ready process gets the CPU, and the medium-term scheduler which processes to swap out. Memory holds at most {m} processes.',
    'ok.submit':
      '{p} is submitted. It waits in the job pool on disk — it is not in memory and not yet competing for the CPU.',
    'ok.admit':
      'LONG-TERM scheduler: {p} is loaded into memory and joins the ready queue ({mem} of {max} memory slots used). Admitting too many processes thrashes memory; too few leaves the CPU idle.',
    'ok.dispatch':
      'SHORT-TERM scheduler: {p} is picked from the ready queue and the dispatcher gives it the CPU. This choice happens every few milliseconds, so it must be very fast.',
    'ok.timeout':
      'The timer interrupt takes the CPU from {p}; it goes to the back of the ready queue.',
    'ok.io.disk':
      '{p} issues a disk request and joins the disk device queue. It cannot run until the disk finishes.',
    'ok.io.net': '{p} waits for the network and joins the network device queue.',
    'ok.ioDone':
      'The device finishes the request of {p}: it leaves the device queue and returns to the ready queue — not to the CPU.',
    'ok.swapOut':
      'MEDIUM-TERM scheduler: {p} is swapped out to disk to free memory. It no longer occupies memory, but it still exists and will be brought back later.',
    'ok.swapIn': 'MEDIUM-TERM scheduler: {p} is swapped back in and rejoins the ready queue.',
    'ok.exit': '{p} terminates and frees its memory slot.',
    'no.jobsFull': 'Refused: the job pool is full in this demo (at most {n} jobs).',
    'no.noJobs': 'Refused: no job is waiting in the job pool.',
    'no.memoryFull':
      'Refused: memory already holds {n} processes (the degree of multiprogramming). Let one finish or swap one out first.',
    'no.cpuBusy': 'Refused: {p} is already running on the single CPU.',
    'no.noReady':
      'Refused: the ready queue is empty, so there is nothing to dispatch (the CPU stays idle).',
    'no.cpuIdle':
      'Refused: no process is running, so there is nothing to interrupt, block or terminate.',
    'no.deviceEmpty.disk': 'Refused: the disk queue is empty, so there is no request to complete.',
    'no.deviceEmpty.net':
      'Refused: the network queue is empty, so there is no request to complete.',
    'no.nothingToSwap':
      'Refused: no ready process to swap out. (Only processes waiting for the CPU are swapped in this demo.)',
    'no.nothingSwapped': 'Refused: no process is swapped out.',
    'act.submit': 'new job',
    'act.admit': 'admit (long-term)',
    'act.dispatch': 'dispatch (short-term)',
    'act.timeout': 'timer interrupt',
    'act.io.disk': 'start disk I/O',
    'act.io.net': 'start network I/O',
    'act.ioDone.disk': 'disk I/O done',
    'act.ioDone.net': 'network I/O done',
    'act.swapOut': 'swap out (medium-term)',
    'act.swapIn': 'swap in (medium-term)',
    'act.exit': 'exit',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'q.jobs': 'Job pool (on disk)',
    'q.ready': 'Ready queue',
    'q.cpu': 'CPU',
    'q.disk': 'Disk queue',
    'q.net': 'Network queue',
    'q.swapped': 'Swapped out (on disk)',
    'q.finished': 'Finished',
    'q.empty': 'empty',
    'mem.title': 'Memory: {n} of {max} slots used',
    'panel.sched': 'The three schedulers',
    'sched.long': 'Long-term (job) scheduler',
    'sched.long.d':
      'Chooses which jobs from the pool are brought into memory. It runs rarely (seconds to minutes) and controls the degree of multiprogramming. Many modern systems (time-sharing, desktops) have none: every new process is admitted.',
    'sched.short': 'Short-term (CPU) scheduler',
    'sched.short.d':
      'Chooses which ready process gets the CPU next. It runs very often (every few ms), so it must be fast. It is what “the scheduler” usually means.',
    'sched.medium': 'Medium-term scheduler',
    'sched.medium.d':
      'Swaps processes out of memory and back in to reduce the degree of multiprogramming when memory is tight. Appears in swapping systems and in the suspended states. Real systems prefer to swap out blocked processes; this simulation swaps out the last ready one for simplicity.',
  },
  'zh-TW': {
    'step.init':
      '什麼都還沒發生。提交工作；長程排程器決定哪些工作進入記憶體，短程排程器決定哪個就緒行程得到 CPU，中程排程器決定要換出哪些行程。記憶體最多放 {m} 個行程。',
    'ok.submit': '{p} 被提交。它在磁碟上的工作池中等待，不在記憶體中，也還沒有在競爭 CPU。',
    'ok.admit':
      '長程排程器：{p} 被載入記憶體並加入就緒佇列（已使用 {max} 個記憶體位置中的 {mem} 個）。接納太多行程會造成 thrashing（輾轉現象）；太少則讓 CPU 閒置。',
    'ok.dispatch':
      '短程排程器：{p} 從就緒佇列被挑出，由派送器把 CPU 交給它。這個選擇每隔幾毫秒就發生一次，所以必須非常快。',
    'ok.timeout': '計時器中斷把 CPU 從 {p} 手中拿走；它回到就緒佇列的尾端。',
    'ok.io.disk': '{p} 發出磁碟要求並加入磁碟的裝置佇列。在磁碟完成之前它不能執行。',
    'ok.io.net': '{p} 等待網路並加入網路的裝置佇列。',
    'ok.ioDone': '裝置完成了 {p} 的要求：它離開裝置佇列並回到就緒佇列，而不是回到 CPU。',
    'ok.swapOut':
      '中程排程器：{p} 被換出到磁碟以釋放記憶體。它不再占用記憶體位置，但仍然存在，之後會被換回來。',
    'ok.swapIn': '中程排程器：{p} 被換回記憶體，重新加入就緒佇列。',
    'ok.exit': '{p} 結束並釋放它的記憶體位置。',
    'no.jobsFull': '被拒絕：這個示範中的工作池已滿（最多 {n} 個工作）。',
    'no.noJobs': '被拒絕：工作池中沒有等待的工作。',
    'no.memoryFull':
      '被拒絕：記憶體已放了 {n} 個行程（degree of multiprogramming）。請先讓一個結束或換出一個。',
    'no.cpuBusy': '被拒絕：{p} 已經在唯一的 CPU 上執行。',
    'no.noReady': '被拒絕：就緒佇列是空的，沒有東西可以派送（CPU 保持閒置）。',
    'no.cpuIdle': '被拒絕：沒有行程在執行，所以沒有東西可以中斷、阻塞或終止。',
    'no.deviceEmpty.disk': '被拒絕：磁碟佇列是空的，沒有要求可以完成。',
    'no.deviceEmpty.net': '被拒絕：網路佇列是空的，沒有要求可以完成。',
    'no.nothingToSwap': '被拒絕：沒有就緒的行程可以換出。（這個示範只換出正在等 CPU 的行程。）',
    'no.nothingSwapped': '被拒絕：沒有被換出的行程。',
    'act.submit': '新工作',
    'act.admit': '接納（長程）',
    'act.dispatch': '派送（短程）',
    'act.timeout': '計時器中斷',
    'act.io.disk': '開始磁碟 I/O',
    'act.io.net': '開始網路 I/O',
    'act.ioDone.disk': '磁碟 I/O 完成',
    'act.ioDone.net': '網路 I/O 完成',
    'act.swapOut': '換出（中程）',
    'act.swapIn': '換入（中程）',
    'act.exit': '結束',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'q.jobs': '工作池（在磁碟上）',
    'q.ready': '就緒佇列',
    'q.cpu': 'CPU',
    'q.disk': '磁碟佇列',
    'q.net': '網路佇列',
    'q.swapped': '已換出（在磁碟上）',
    'q.finished': '已完成',
    'q.empty': '空',
    'mem.title': '記憶體：已使用 {max} 個位置中的 {n} 個',
    'panel.sched': '三種排程器',
    'sched.long': '長程（工作）排程器',
    'sched.long.d':
      '決定工作池中的哪些工作被帶進記憶體。它很少執行（數秒到數分鐘），並控制 degree of multiprogramming。許多現代系統（分時、桌上型）沒有它：每個新行程都會被接納。',
    'sched.short': '短程（CPU）排程器',
    'sched.short.d':
      '決定下一個哪個就緒行程得到 CPU。它執行得非常頻繁（每隔幾毫秒），所以必須很快。平常說的「排程器」通常指它。',
    'sched.medium': '中程排程器',
    'sched.medium.d':
      '記憶體吃緊時，把行程換出記憶體再換回來，以降低 degree of multiprogramming。出現在有交換機制的系統，以及暫停狀態中。真實系統偏好換出被阻塞的行程；這裡為求簡單，換出的是最後一個就緒的行程。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
