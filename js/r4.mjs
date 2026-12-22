// Phase 10 ES Module entry point for the R4 architecture layers.
// Works cleanly under any static subpath (relative URLs only, no build step required).
// Legacy window.GameEngine / window.GameUI globals remain intact for backward compatibility.

/**
 * @typedef {import('./r4-types').R4Bundle} R4Bundle
 */

export const R4_MODULES = Object.freeze([
  'health',
  'index',
  'save',
  'tx',
  'idb',
  'entities',
  'scheduler',
  'worker',
  'domains'
]);

/**
 * Resolve the active R4 runtime modules from the current browser global scope.
 * @returns {R4Bundle}
 */
export function getR4() {
  const g = globalThis;
  return {
    version: 'r4.10',
    schemaVersion: g.R4Save?.SCHEMA_VERSION ?? 2,
    health: g.R4Health || null,
    index: g.R4Index || null,
    save: g.R4Save || null,
    tx: g.R4Tx || null,
    idb: g.R4Idb || null,
    entities: g.R4Entities || null,
    scheduler: g.R4Scheduler || null,
    worker: g.R4Worker || null,
    domains: g.R4Domains || null,
    legacy: {
      engine: g.GameEngine || null,
      ui: g.GameUI || null
    }
  };
}

/**
 * Verify all R4 modules are loaded and healthy.
 * @returns {{ ok: boolean, missing: string[], version: string, schemaVersion: number }}
 */
export function checkR4Ready() {
  const bundle = getR4();
  const missing = R4_MODULES.filter(name => !bundle[name]);
  return {
    ok: missing.length === 0,
    missing,
    version: bundle.version,
    schemaVersion: bundle.schemaVersion
  };
}

export const R4 = getR4();
export default R4;
