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
  importPortfolio,
  reviewCadenceFor,
  assessSustainment,
  summarizeValidations,
  appendValidation,
  markValidated,
  recordMaturitySnapshot,
  buildReviewQueue,
  resolveLinks,
  highestClassification,
  CLASSIFICATIONS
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
assert.ok(exported.includes('tacit-asset-integration-ai/v3'));
const imported = importPortfolio(exported);
assert.equal(imported.length, 1);
assert.equal(imported[0].expert, 'Avery');

const legacyV1 = importPortfolio(JSON.stringify({ schema: 'tacit-asset-integration-ai/v1', assets: [asset] }));
assert.equal(legacyV1.length, 1);
const legacyV2 = importPortfolio(JSON.stringify({ schema: 'tacit-asset-integration-ai/v2', assets: [asset] }));
assert.equal(legacyV2.length, 1);
assert.throws(() => importPortfolio('{"assets":[]}'), /Invalid/);

// --- Sustainment lifecycle / decay ---
assert.equal(reviewCadenceFor('Critical'), 14);
assert.ok(reviewCadenceFor('Managed') > reviewCadenceFor('High'));

const dayMs = 86400000;
const fresh = assessSustainment(asset, Date.parse(asset.lastValidatedAt) + dayMs);
assert.equal(fresh.status, 'fresh');
assert.equal(fresh.decayPct, 0);
assert.equal(fresh.confidence, 100);

const overdue = assessSustainment(asset, Date.parse(asset.lastValidatedAt) + 60 * dayMs);
assert.equal(overdue.status, 'overdue');
assert.ok(overdue.decayPct > 0);
assert.ok(overdue.confidence < 100);

// --- Multiple holders ---
const multi = normalizeAsset({ name: 'x', expert: 'Avery', holders: [{ name: 'Avery', role: 'lead' }, { name: 'Devon', role: 'successor' }] });
assert.equal(multi.holders.length, 2);
assert.equal(multi.expert, 'Avery');
assert.equal(multi.holders[1].role, 'successor');
// String holders are taken as whole names (the app splits roles before normalizing).
assert.equal(normalizeAsset({ name: 'y', holders: ['Sole expert'] }).holders[0].name, 'Sole expert');

// --- Validation ledger earns readiness ---
const before = summarizeValidations(asset);
assert.equal(before.count, 0);
assert.equal(before.signoff, null);

const validated = appendValidation(asset, { type: 'ShadowBox drill', successor: 'Devon', scorePct: 88, outcome: 'pass', signoff: true });
const after = summarizeValidations(validated);
assert.equal(after.count, 1);
assert.equal(after.passes, 1);
assert.ok(after.signoff);
assert.equal(validated.readiness, 5);
assert.match(after.evidenceReadiness, /Proven/);

const reviewed = markValidated(asset, '2099-01-01T00:00:00.000Z');
assert.equal(reviewed.lastValidatedAt, '2099-01-01T00:00:00.000Z');
assert.equal(reviewed.readiness, asset.readiness);

// --- Maturity history ---
const snapped = recordMaturitySnapshot(asset);
assert.equal(snapped.history.length, 1);
assert.equal(recordMaturitySnapshot(snapped).history.length, 1); // unchanged model adds no duplicate

// --- Review queue + links ---
const staleAsset = normalizeAsset({ ...asset, id: 'stale', lastValidatedAt: '2000-01-01T00:00:00.000Z' });
const queue = buildReviewQueue([staleAsset]);
assert.equal(queue.length, 1);
assert.equal(queue[0].asset.id, 'stale');

const linker = normalizeAsset({ name: 'linker', expert: 'A', links: ['stale'] });
assert.equal(resolveLinks(linker, [staleAsset]).length, 1);

// --- Portfolio rollups ---
const summary2 = summarizePortfolio([staleAsset]);
assert.equal(summary2.dueForReview, 1);
assert.equal(summary2.soloHolders, 1);

const aiPrompt2 = generateAiPrompt(validated);
assert.ok(aiPrompt2.includes('Sustainment:'));
assert.ok(aiPrompt2.includes('revalidation'));

// --- Military operating context ---
assert.ok(CLASSIFICATIONS.includes('SECRET'));
const milAsset = normalizeAsset({
  name: 'Route clearance IED read',
  expert: 'SFC Reyes',
  classification: 'secret',
  unit: '2-7 CAV',
  echelon: 'Platoon',
  billet: '12B Plt Sgt',
  commandersIntent: 'Open MSR Tampa to enable the BCT logistics package; protect the force; preserve freedom of maneuver.'
});
assert.equal(milAsset.classification, 'SECRET'); // normalized to canonical case
assert.equal(milAsset.unit, '2-7 CAV');
assert.equal(milAsset.echelon, 'Platoon');
assert.equal(normalizeAsset({ name: 'x', classification: 'nonsense' }).classification, 'UNCLASSIFIED');

assert.equal(highestClassification([{ classification: 'CUI' }, { classification: 'SECRET' }, { classification: 'UNCLASSIFIED' }]), 'SECRET');
assert.equal(highestClassification([]), 'UNCLASSIFIED');

const milPrompt = generateAiPrompt(milAsset);
assert.ok(milPrompt.includes('Handle at: SECRET'));
assert.ok(milPrompt.includes("Commander's intent: Open MSR Tampa"));
assert.ok(milPrompt.includes('OPSEC'));

const milModel = generateThoughtModel(milAsset);
assert.ok(milModel.nodes.some(n => n.id === 'intent'));
assert.ok(milModel.nodes.length >= 10);

const milProbes = generateCdmProbes(milAsset);
assert.ok(milProbes.some(p => p.phase.includes('METT-TC')));
assert.ok(milProbes.some(p => p.phase.includes('Mental')));

console.log('tacit-engine tests passed');
