import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['tcp', 'udp', 'backlog'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'setup' | 'connect' | 'talk' | 'close';
export const PHASES: Phase[] = ['setup', 'connect', 'talk', 'close'];

export type SockState =
  | 'none'
  | 'created'
  | 'bound'
  | 'listening'
  | 'connecting'
  | 'established'
  | 'peer-closed'
  | 'fin-wait-1'
  | 'fin-wait-2'
  | 'last-ack'
  | 'time-wait'
  | 'closed';

/** RFC 9293 state names of the states that only TCP sockets have (`ss -ta` prints the same, but ESTAB for ESTABLISHED). */
export const TCP_STATE: Partial<Record<SockState, string>> = {
  listening: 'LISTEN',
  connecting: 'SYN-SENT',
  established: 'ESTABLISHED',
  'peer-closed': 'CLOSE-WAIT',
  'fin-wait-1': 'FIN-WAIT-1',
  'fin-wait-2': 'FIN-WAIT-2',
  'last-ack': 'LAST-ACK',
  'time-wait': 'TIME-WAIT',
  closed: 'CLOSED',
};

/** listen(ls, 1) in backlog.c: Linux queues backlog + 1 completed connections. */
export const BACKLOG_ARG = 1;
export const ACCEPT_QUEUE_MAX = BACKLOG_ARG + 1;

/** Protocol tokens (SYN, GET …) are shown verbatim; prose labels go through `strings.ts`. */
export type Wire = string | { key: StringKey; msg: string };

export interface Side {
  /** Descriptor table summary: socket fds this side holds. */
  fds: number[];
  /** State of the first socket (the listening one on a TCP server). */
  state: SockState;
  /**
   * TCP server: the connected socket accept() returned. `closed`: the program closed the descriptor
   * but the kernel still finishes the connection.
   */
  conn?: { fd: number; state: SockState; closed?: boolean };
  /** Further sockets of this side (the backlog client opens three). */
  more?: { fd: number; state: SockState }[];
  /** Descriptors inherited from the parent through fork() (the UDP client's socket 3). */
  inherited?: number[];
}
export interface State {
  phase: Phase;
  server: Side;
  client: Side;
  /** Listening socket’s accept queue length (connections waiting to be accepted). */
  backlog: number;
  /** Bytes in flight or shown on the wire: label of the last packet(s). */
  wire: Wire | null;
  /** Which side acts in this step. */
  actor: 'server' | 'client' | 'both' | null;
  /** Data the client/server received so far. */
  received: { client: string[]; server: string[] };
  /** Whether the server blocks right now. */
  serverBlocked: boolean;
  /** Backlog scenario: the server sleeps instead of calling accept(). */
  serverSleeping?: boolean;
  /** Backlog scenario: the client blocks in connect(). */
  clientBlocked?: boolean;
  /** The client / server blocks waiting for data (S-U04-10). */
  clientWaitIn?: 'read' | 'recvfrom' | null;
  serverWaitIn?: 'read' | null;
  /** Backlog scenario: capacity of the accept queue, and the time in seconds. */
  backlogMax?: number;
  clock?: number;
}

interface Scripted {
  key: StringKey;
  /** null: a step that no line of the program executes (hypothetical, or kernel-only). */
  mark: string | string[] | null;
  phase: Phase;
  actor: State['actor'];
  patch: (s: State) => Partial<State>;
}

const empty = (): State => ({
  phase: 'setup',
  server: { fds: [], state: 'none' },
  client: { fds: [], state: 'none' },
  backlog: 0,
  wire: null,
  actor: null,
  received: { client: [], server: [] },
  serverBlocked: false,
});

const TCP: Scripted[] = [
  {
    key: 'tcp.sSocket',
    mark: 'socket',
    phase: 'setup',
    actor: 'server',
    patch: () => ({ server: { fds: [3], state: 'created' } }),
  },
  {
    key: 'tcp.sBind',
    mark: 'bind',
    phase: 'setup',
    actor: 'server',
    patch: (s) => ({ server: { ...s.server, state: 'bound' } }),
  },
  {
    key: 'tcp.sListen',
    mark: 'listen',
    phase: 'setup',
    actor: 'server',
    patch: (s) => ({ server: { ...s.server, state: 'listening' } }),
  },
  {
    key: 'tcp.sAccept',
    mark: 'accept',
    phase: 'connect',
    actor: 'server',
    patch: () => ({ serverBlocked: true }),
  },
  {
    key: 'tcp.cSocket',
    mark: 'csocket',
    phase: 'connect',
    actor: 'client',
    patch: () => ({ client: { fds: [3], state: 'created' } }),
  },
  {
    key: 'tcp.cConnect',
    mark: 'connect',
    phase: 'connect',
    actor: 'client',
    patch: (s) => ({ client: { ...s.client, state: 'connecting' }, wire: 'SYN →' }),
  },
  {
    key: 'tcp.handshake',
    mark: 'connect',
    phase: 'connect',
    actor: 'both',
    patch: (s) => ({
      client: { ...s.client, state: 'established' },
      wire: '← SYN-ACK   ACK →',
      backlog: 1,
    }),
  },
  {
    key: 'tcp.acceptReturns',
    mark: 'accept',
    phase: 'connect',
    actor: 'server',
    patch: (s) => ({
      server: {
        fds: [...s.server.fds, 4],
        state: 'listening',
        conn: { fd: 4, state: 'established' },
      },
      backlog: 0,
      serverBlocked: false,
      wire: null,
    }),
  },
  {
    key: 'tcp.cWrite',
    mark: 'cwrite',
    phase: 'talk',
    actor: 'client',
    // the server has gone on to read(c) and waits for the request
    patch: () => ({ wire: 'GET /hello →', serverWaitIn: 'read' }),
  },
  {
    key: 'tcp.sRead',
    mark: 'sread',
    phase: 'talk',
    actor: 'server',
    // the client is now in read(), waiting for the reply
    patch: (s) => ({
      received: { ...s.received, server: ['GET /hello'] },
      wire: null,
      serverWaitIn: null,
      clientWaitIn: 'read',
    }),
  },
  {
    key: 'tcp.sWrite',
    mark: 'swrite',
    phase: 'talk',
    actor: 'server',
    patch: () => ({ wire: '← Hello, client!' }),
  },
  {
    key: 'tcp.cRead',
    mark: 'cread',
    phase: 'talk',
    actor: 'client',
    // the server is now in its while (read(…) > 0) loop, waiting for more or for EOF
    patch: (s) => ({
      received: { ...s.received, client: ['Hello, client!'] },
      wire: null,
      clientWaitIn: null,
      serverWaitIn: 'read',
    }),
  },
  {
    key: 'tcp.cClose',
    mark: 'cclose',
    phase: 'close',
    actor: 'client',
    // the descriptor is gone, but the kernel keeps the connection until the close completes
    patch: () => ({ client: { fds: [], state: 'fin-wait-1' }, wire: 'FIN →' }),
  },
  {
    key: 'tcp.sEof',
    mark: 'seof',
    phase: 'close',
    actor: 'server',
    // the server's kernel ACKed the FIN; read() returned 0 and socket 4 is in CLOSE-WAIT
    patch: (s) => ({
      wire: '← ACK',
      serverWaitIn: null,
      client: { ...s.client, state: 'fin-wait-2' },
      server: { ...s.server, conn: { fd: 4, state: 'peer-closed' } },
    }),
  },
  {
    key: 'tcp.sClose',
    mark: 'sclose',
    phase: 'close',
    actor: 'server',
    // close(4) sends the server's FIN; the connection waits for the last ACK
    patch: (s) => ({
      wire: '← FIN',
      server: {
        fds: s.server.fds.filter((f) => f !== 4),
        state: 'listening',
        conn: { fd: 4, state: 'last-ack', closed: true },
      },
    }),
  },
  {
    key: 'tcp.timeWait',
    // only the two kernels act: no line of the program runs
    mark: null,
    phase: 'close',
    actor: 'both',
    patch: (s) => ({
      wire: 'ACK →',
      client: { ...s.client, state: 'time-wait' },
      server: { fds: s.server.fds, state: 'listening' },
    }),
  },
];

const BACKLOG: Scripted[] = [
  {
    key: 'backlog.setup',
    // the narration names socket(), bind() and listen()
    mark: ['socket', 'bind', 'listen'],
    phase: 'setup',
    actor: 'server',
    patch: () => ({
      server: { fds: [3], state: 'listening' },
      backlogMax: ACCEPT_QUEUE_MAX,
      clock: 0,
    }),
  },
  {
    key: 'backlog.busy',
    mark: 'busy',
    phase: 'setup',
    actor: 'server',
    patch: () => ({ serverSleeping: true }),
  },
  {
    key: 'backlog.c1',
    mark: ['csocket', 'connect', 'connected'],
    phase: 'connect',
    actor: 'client',
    patch: () => ({
      client: { fds: [3], state: 'established' },
      backlog: 1,
      wire: 'SYN →   ← SYN-ACK   ACK →',
    }),
  },
  {
    key: 'backlog.c2',
    mark: ['csocket', 'connect', 'connected'],
    phase: 'connect',
    actor: 'client',
    patch: (s) => ({
      client: { ...s.client, fds: [3, 4], more: [{ fd: 4, state: 'established' }] },
      backlog: 2,
    }),
  },
  {
    key: 'backlog.c3',
    mark: ['csocket', 'connect'],
    phase: 'connect',
    actor: 'client',
    patch: (s) => ({
      client: {
        ...s.client,
        fds: [3, 4, 5],
        more: [...(s.client.more ?? []), { fd: 5, state: 'connecting' }],
      },
      clientBlocked: true,
      wire: { key: 'wire.synDropped', msg: 'SYN' },
    }),
  },
  {
    key: 'backlog.retry',
    mark: 'connect',
    phase: 'connect',
    actor: 'client',
    patch: () => ({ clock: 1, wire: { key: 'wire.synDropped', msg: 'SYN' } }),
  },
  {
    key: 'backlog.accept',
    mark: 'accept',
    phase: 'connect',
    actor: 'server',
    patch: (s) => ({
      clock: 2,
      serverSleeping: false,
      server: { ...s.server, fds: [3, 4], conn: { fd: 4, state: 'established' } },
      backlog: 1,
      wire: null,
    }),
  },
  {
    key: 'backlog.c3done',
    mark: 'connected',
    phase: 'connect',
    actor: 'client',
    patch: (s) => ({
      client: {
        ...s.client,
        more: (s.client.more ?? []).map((m) => (m.fd === 5 ? { ...m, state: 'established' } : m)),
      },
      clientBlocked: false,
      backlog: 2,
      wire: 'SYN →   ← SYN-ACK   ACK →',
    }),
  },
];

const UDP: Scripted[] = [
  {
    key: 'udp.sSocket',
    mark: 'socket',
    phase: 'setup',
    actor: 'server',
    patch: () => ({ server: { fds: [3], state: 'created' } }),
  },
  {
    key: 'udp.sBind',
    mark: 'bind',
    phase: 'setup',
    actor: 'server',
    patch: (s) => ({ server: { ...s.server, state: 'bound' } }),
  },
  {
    key: 'udp.sRecv',
    mark: 'recvfrom',
    phase: 'talk',
    actor: 'server',
    patch: () => ({ serverBlocked: true }),
  },
  {
    key: 'udp.cSocket',
    mark: 'csocket',
    phase: 'talk',
    actor: 'client',
    // udpdemo.c forks after bind(): the child inherits srv (3), so its own socket is 4
    patch: () => ({
      client: {
        fds: [3, 4],
        state: 'bound',
        inherited: [3],
        more: [{ fd: 4, state: 'created' }],
      },
    }),
  },
  {
    key: 'udp.cSend',
    mark: 'sendto',
    phase: 'talk',
    actor: 'client',
    patch: () => ({ wire: { key: 'wire.dgramOut', msg: 'ping' } }),
  },
  {
    key: 'udp.sGot',
    mark: 'recvfrom',
    phase: 'talk',
    actor: 'server',
    // the client has gone on to recvfrom() and waits for the reply
    patch: (s) => ({
      received: { ...s.received, server: ['ping'] },
      serverBlocked: false,
      clientWaitIn: 'recvfrom',
      wire: null,
    }),
  },
  {
    key: 'udp.sReply',
    mark: 'sreply',
    phase: 'talk',
    actor: 'server',
    patch: () => ({ wire: { key: 'wire.dgramIn', msg: 'pong' } }),
  },
  {
    key: 'udp.cGot',
    mark: 'crecv',
    phase: 'talk',
    actor: 'client',
    patch: (s) => ({
      received: { ...s.received, client: ['pong'] },
      wire: null,
      clientWaitIn: null,
    }),
  },
  {
    key: 'udp.lost',
    mark: null,
    phase: 'talk',
    actor: 'client',
    patch: () => ({ wire: { key: 'wire.dgramLost', msg: 'ping' } }),
  },
  {
    key: 'udp.noError',
    mark: null,
    phase: 'talk',
    actor: 'client',
    // the client socket stays open: nothing in this step closes it
    patch: () => ({ wire: null }),
  },
];

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  let s = empty();
  const steps: Step<State, StringKey>[] = [
    { state: s, narration: { key: `init.${scenario}` as StringKey }, marks: ['init'] },
  ];
  for (const sc of scenario === 'tcp' ? TCP : scenario === 'udp' ? UDP : BACKLOG) {
    s = { ...s, ...sc.patch(s), phase: sc.phase, actor: sc.actor };
    steps.push({ state: s, narration: { key: sc.key }, marks: sc.mark ? [sc.mark].flat() : [] });
  }
  return steps;
}

/** A note shown after a call in the call table (localized by the view). */
export type CallTag = 'blocks' | 'returns';

/** The call a side makes at each step, for the call table. */
export const TCP_CALLS: {
  server: string;
  client: string;
  serverTag?: CallTag;
  clientTag?: CallTag;
  note: 'pair' | 'server' | 'client';
}[] = [
  { server: 'socket()', client: '', note: 'server' },
  { server: 'bind()', client: '', note: 'server' },
  { server: 'listen()', client: '', note: 'server' },
  { server: 'accept()', serverTag: 'blocks', client: 'socket()', note: 'pair' },
  { server: '', client: 'connect()', note: 'client' },
  {
    server: 'accept()',
    serverTag: 'returns',
    client: 'connect()',
    clientTag: 'returns',
    note: 'pair',
  },
  { server: 'read()', client: 'write()', note: 'pair' },
  { server: 'write()', client: 'read()', note: 'pair' },
  { server: 'close()', client: 'close()', note: 'pair' },
];
