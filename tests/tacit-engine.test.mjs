import assert from 'node:assert/strict';
import {
  normalizeAsset,
  scoreAsset,
  evaluateCognitiveModel,
  generateThoughtModel,
  generatePlan,
  generateCdmProbes,
  generateShadowBoxScenario,
  generateAiPrompt,
  summarizePortfolio,
  exportPortfolio,
  importPortfolio
} from '../src/tacit-engine.js';

const asset = normalizeAsset({
  name: 'Vendor outage recovery',
  expert: 'Avery',
  domain: 'Operations',
  criticality: 5,
  uniqueness: 5,
  exposure: 4,
  documentation: 1,
  readiness: 1,
  incident: 'A vendor outage caused customer-impacting latency while the vendor status page still showed green and support tickets arrived before dashboards agreed.',
  cues: 'Latency spikes, clustered customer calls, vendor status lag, dashboard gaps, and repeated reports from the same high-value segment.',
  anomalySignals: 'The customer reports were more reliable than the dashboard because telemetry lagged and the vendor status page was delayed.',
  judgment: 'Decides when to bypass normal escalation, preserve evidence, call vendor leadership directly, and brief customer success before the postmortem is complete.',
  alternatives: 'Waiting for vendor status was rejected because it would delay response; restarting services was rejected until evidence was preserved.',
  constraints: 'Customer revenue exposure, time pressure, incomplete observability, vendor permissions, and need to avoid destroying diagnostic evidence.',
  mentalSimulation: 'Avery imagines duplicate restarts hiding root cause, delayed escalation extending downtime, and customer success losing trust without an early narrative.',
  noviceTrap: 'A newer operator would over-trust the green vendor dashboard and wait for official confirmation before escalating.',
  turningPoint: 'The frame changes when multiple customers report the same symptom before dashboards converge.',
  failureModes: 'Revenue loss, extended downtime, duplicated work, loss of evidence, and successor over-trusting stale dashboards.',
  artifacts: 'Status dashboard, vendor phone tree, incident notes, customer escalation log, screenshots, and postmortem template.',
  validationEvidence: 'Successor can run a simulated outage, identify weak cues, preserve evidence, escalate to the right vendor contact, and explain rejected options.'
});

assert.equal(asset.name, 'Vendor outage recovery');
const risk = scoreAsset(asset);
assert.equal(risk.level, 'Critical');
assert.ok(risk.score >= 80);
assert.ok(risk.cognitiveComplexity >= 4);

const model = evaluateCognitiveModel(asset);
assert.ok(model.completeness >= 90);
assert.match(model.maturity, /Elicited|Modelled|Internalized/);

const thought = generateThoughtModel(asset);
assert.ok(thought.nodes.length >= 10);
assert.ok(thought.edges.some(edge => edge.label === 'reframes'));
assert.ok(thought.leverage.length >= 1);

const plan = generatePlan(asset);
assert.equal(plan.urgency, '0-14 days');
assert.ok(plan.actions.some(action => action.includes('Critical Decision Method')));
assert.ok(plan.actions.some(action => action.includes('ShadowBox')));

const probes = generateCdmProbes(asset);
assert.ok(probes.length >= 8);
assert.ok(probes.some(probe => probe.phase.includes('Mental')));

const scenario = generateShadowBoxScenario(asset);
assert.ok(scenario.options.length >= 4);
assert.ok(scenario.scoringRubric.some(item => item.includes('weak cues')));

const aiPrompt = generateAiPrompt(asset);
assert.ok(aiPrompt.includes('Do not fabricate details'));
assert.ok(aiPrompt.includes('Expert/novice contrast table'));
assert.ok(aiPrompt.includes('ShadowBox'));

const summary = summarizePortfolio([asset]);
assert.equal(summary.count, 1);
assert.equal(summary.critical, 1);
assert.ok(summary.averageCompleteness >= 90);

const exported = exportPortfolio([asset]);
assert.ok(exported.includes('tacit-asset-integration-ai/v2'));
const imported = importPortfolio(exported);
assert.equal(imported.length, 1);
assert.equal(imported[0].expert, 'Avery');

const legacy = importPortfolio(JSON.stringify({ schema: 'tacit-asset-integration-ai/v1', assets: [asset] }));
assert.equal(legacy.length, 1);
assert.throws(() => importPortfolio('{"assets":[]}'), /Invalid/);
console.log('tacit-engine tests passed');
