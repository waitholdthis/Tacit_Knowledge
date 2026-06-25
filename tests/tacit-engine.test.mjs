import assert from 'node:assert/strict';
import { normalizeAsset, scoreAsset, generatePlan, generateInterviewPrompts, generateAiPrompt, summarizePortfolio, exportPortfolio, importPortfolio } from '../src/tacit-engine.js';

const asset = normalizeAsset({
  name: 'Vendor outage recovery',
  expert: 'Avery',
  domain: 'Operations',
  criticality: 5,
  uniqueness: 5,
  exposure: 4,
  documentation: 1,
  readiness: 1,
  cues: 'Latency spikes, customer calls, dashboard gaps',
  judgment: 'Decides when to bypass normal escalation and call vendor leadership directly',
  failureModes: 'Revenue loss and extended downtime',
  artifacts: 'Status dashboard, vendor phone tree, incident notes'
});

assert.equal(asset.name, 'Vendor outage recovery');
const risk = scoreAsset(asset);
assert.equal(risk.level, 'Critical');
assert.ok(risk.score >= 78);

const plan = generatePlan(asset);
assert.equal(plan.urgency, '0-14 days');
assert.ok(plan.actions.some(action => action.includes('successor')));
assert.ok(plan.actions.some(action => action.includes('knowledge packet')));

const prompts = generateInterviewPrompts(asset);
assert.ok(prompts.length >= 6);
assert.ok(prompts[0].includes(asset.name));

const aiPrompt = generateAiPrompt(asset);
assert.ok(aiPrompt.includes('Do not fabricate details'));
assert.ok(aiPrompt.includes('decision map'));

const summary = summarizePortfolio([asset]);
assert.equal(summary.count, 1);
assert.equal(summary.critical, 1);

const exported = exportPortfolio([asset]);
const imported = importPortfolio(exported);
assert.equal(imported.length, 1);
assert.equal(imported[0].expert, 'Avery');

assert.throws(() => importPortfolio('{"assets":[]}'), /Invalid/);
console.log('tacit-engine tests passed');
