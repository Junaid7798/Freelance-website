import { createClient } from '@supabase/supabase-js';
import { rlsGateEnv } from './rls-check/lib/gate.mjs';
import { runRlsScenarios } from './rls-check/lib/scenarios.mjs';

const gate = rlsGateEnv();
if (!gate.ready) {
  console.log(gate.message);
  process.exit(0);
}

const report = await runRlsScenarios(createClient);
if (report.skipped) {
  console.log(report.message);
  process.exit(0);
}
if (!report.ok) {
  console.error('RLS check failed:', report.failures.join('; '));
  process.exit(1);
}
console.log('RLS allow/deny checks passed.');
