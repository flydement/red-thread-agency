// Phase 10 TypeScript declaration contracts for R4 saves, persons, relations,
// transactions, events, scheduler autonomy, worker jobs, and domain facades.
// Enables optional type-checking (`tsc --noEmit --checkJs`) without adding a build step.

export interface R4HealthFinding {
  code: 'structure' | 'calendar' | 'finance' | 'identity' | 'age' | 'reference' | 'pair';
  count: number;
}

export interface R4SavePreflight {
  ok: boolean;
  readonly: boolean;
  format: 'json' | 'compressed' | 'object' | 'unknown';
  version: number | null;
  targetVersion: number;
  slot: 'normal' | 'practice' | null;
  needsMigration: boolean;
  coreValid: boolean;
  health: R4HealthFinding[];
  code: string;
  msg: string;
}

export interface R4PersonSummary {
  id: string | number;
  name: string;
  gender: 'M' | 'F' | string;
  age: number | null;
  district: string;
  portrait?: string;
}

export interface R4RelationEdge {
  id: string;
  type: 'marriage' | 'marriage_archived' | 'dating' | 'friend' | 'third_party' | 'private_companion';
  fromId: string | number;
  toId: string | number;
  direction: 'directed' | 'bidirectional';
  startedDay: number;
  endedDay: number | null;
  active: boolean;
  hidden: boolean;
  exposed: boolean;
  knownToIds: Array<string | number>;
  metrics: Record<string, unknown>;
  snapshot: Record<string, unknown>;
}

export type R4TxState = 'idle' | 'pending' | 'committed' | 'failed' | 'conflict';
export type R4TxDomain = 'order' | 'charge' | 'match' | 'marriage' | 'divorce' | 'relation' | 'birth';

export interface R4TxResult<T = unknown> {
  ok: boolean;
  state: R4TxState;
  domain?: R4TxDomain;
  code?: string;
  rolledBack?: boolean;
  value?: T;
  eventsEmitted?: number;
  msg?: string;
}

export interface R4AutonomyConfig {
  enabled: boolean;
  categories: {
    social: boolean;
    romanceFamily: boolean;
    career: boolean;
    relocation: boolean;
    daily: boolean;
  };
  lastEnabledDay: number | null;
}

export interface R4Bundle {
  version: string;
  schemaVersion: number;
  health: { inspect(state: unknown): R4HealthFinding[]; render(body: HTMLElement): void } | null;
  index: Record<string, (...args: any[]) => any> | null;
  save: {
    SCHEMA_VERSION: number;
    preflight(input: unknown, opts?: Record<string, unknown>): R4SavePreflight;
    migrate(input: unknown, opts?: Record<string, unknown>): Record<string, unknown>;
    importSave(eng: unknown, input: unknown, opts?: Record<string, unknown>): Record<string, unknown>;
    exportSave(eng: unknown, opts?: Record<string, unknown>): { ok: boolean; raw: string; version: number; slot: string };
  } | null;
  tx: {
    status(): { state: R4TxState; lastAction: string; lastError: string | null; inFlightCount: number };
    run<T = unknown>(domain: R4TxDomain, opts: Record<string, unknown>, mutate: (ctx: any) => T): R4TxResult<T>;
  } | null;
  idb: Record<string, (...args: any[]) => Promise<any>> | null;
  entities: Record<string, (...args: any[]) => any> | null;
  scheduler: {
    getConfig(eng?: unknown): R4AutonomyConfig;
    setEnabled(eng: unknown, enabled: boolean, opts?: Record<string, unknown>): Record<string, unknown>;
  } | null;
  worker: Record<string, (...args: any[]) => any> | null;
  domains: Record<string, Record<string, any>> | null;
  legacy: { engine: any; ui: any };
}
