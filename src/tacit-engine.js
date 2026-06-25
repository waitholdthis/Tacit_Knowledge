export const STORAGE_KEY = 'tacit-asset-integration-ai:v2';
export const LEGACY_STORAGE_KEY = 'tacit-asset-integration-ai:v1';

const DIMENSIONS = [
  ['criticality', 'Criticality'],
  ['uniqueness', 'Knowledge concentration'],
  ['exposure', 'Attrition / exit exposure'],
  ['documentationGap', 'Documentation gap'],
  ['readinessGap', 'Successor readiness gap'],
  ['cognitiveComplexity', 'Cognitive complexity']
];

export function normalizeAsset(input = {}) {
  const now = input.createdAt || new Date().toISOString();
  return {
    id: input.id || `asset-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: now,
    updatedAt: new Date().toISOString(),
    name: clean(input.name),
    expert: clean(input.expert),
    domain: clean(input.domain || 'Operations'),
    criticality: number(input.criticality, 3),
    uniqueness: number(input.uniqueness, 3),
    exposure: number(input.exposure, 3),
    documentation: number(input.documentation, 2),
    readiness: number(input.readiness, 2),
    incident: clean(input.incident || input.episode || ''),
    cues: clean(input.cues),
    anomalySignals: clean(input.anomalySignals || ''),
    judgment: clean(input.judgment),
    alternatives: clean(input.alternatives || ''),
    constraints: clean(input.constraints || ''),
    mentalSimulation: clean(input.mentalSimulation || ''),
    noviceTrap: clean(input.noviceTrap || ''),
    turningPoint: clean(input.turningPoint || ''),
    failureModes: clean(input.failureModes),
    artifacts: clean(input.artifacts),
    validationEvidence: clean(input.validationEvidence || '')
  };
}

export function scoreAsset(asset) {
  const a = normalizeAsset(asset);
  const documentationGap = 6 - a.documentation;
  const readinessGap = 6 - a.readiness;
  const cognitiveComplexity = scoreCognitiveComplexity(a);
  const raw = (
    a.criticality * 0.22 +
    a.uniqueness * 0.18 +
    a.exposure * 0.18 +
    documentationGap * 0.13 +
    readinessGap * 0.13 +
    cognitiveComplexity * 0.16
  );
  const score = Math.round((raw / 5) * 100);
  const level = score >= 80 ? 'Critical' : score >= 62 ? 'High' : score >= 42 ? 'Moderate' : 'Managed';
  return { score, level, documentationGap, readinessGap, cognitiveComplexity };
}

export function evaluateCognitiveModel(asset) {
  const a = normalizeAsset(asset);
  const fields = [
    ['Incident reconstruction', a.incident],
    ['Cues noticed', a.cues],
    ['Anomaly signals', a.anomalySignals],
    ['Judgment / heuristics', a.judgment],
    ['Alternatives rejected', a.alternatives],
    ['Constraints', a.constraints],
    ['Mental simulation', a.mentalSimulation],
    ['Novice trap', a.noviceTrap],
    ['Turning point', a.turningPoint],
    ['Failure modes', a.failureModes],
    ['Artifacts / evidence', a.artifacts],
    ['Validation evidence', a.validationEvidence]
  ];
  const completed = fields.filter(([, value]) => wordCount(value) >= 5).map(([name]) => name);
  const missing = fields.filter(([, value]) => wordCount(value) < 5).map(([name]) => name);
  const completeness = Math.round((completed.length / fields.length) * 100);
  const maturity = completeness >= 85 && a.readiness >= 4 ? 'Internalized' : completeness >= 70 ? 'Modelled' : completeness >= 45 ? 'Elicited' : 'Raw / vulnerable';
  return { completeness, maturity, completed, missing };
}

export function generateThoughtModel(asset) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const model = evaluateCognitiveModel(a);
  const nodes = [
    node('context', 'Operating context', a.incident || `${a.domain} work where ${a.name} matters`, 'situation'),
    node('cues', 'Cues detected', a.cues, 'cue'),
    node('anomalies', 'Anomalies / weak signals', a.anomalySignals || 'Needs elicitation: what felt off before the obvious symptoms appeared?', 'cue'),
    node('frame', 'Expert frame', a.turningPoint || 'Needs elicitation: when did the expert understand what kind of situation this was?', 'sensemaking'),
    node('options', 'Options considered / rejected', a.alternatives || 'Needs elicitation: which options were not chosen, and why?', 'choice'),
    node('constraints', 'Constraints', a.constraints || 'Needs elicitation: time, safety, trust, politics, tooling, money, customer, compliance.', 'constraint'),
    node('simulation', 'Mental simulation', a.mentalSimulation || 'Needs elicitation: what outcome did the expert mentally rehearse before acting?', 'simulation'),
    node('action', 'Judgment-in-action', a.judgment, 'action'),
    node('trap', 'Novice trap', a.noviceTrap || 'Needs elicitation: what would a competent newcomer likely miss?', 'trap'),
    node('failure', 'Failure if absent', a.failureModes, 'risk'),
    node('proof', 'Evidence / artifacts', a.artifacts || a.validationEvidence || 'Needs evidence links and expert validation.', 'proof')
  ];
  const edges = [
    ['context','cues','reveals'], ['cues','anomalies','contrasts with'], ['anomalies','frame','reframes'],
    ['frame','options','narrows'], ['constraints','options','limits'], ['options','simulation','tested by'],
    ['simulation','action','supports'], ['trap','failure','can cause'], ['action','proof','validated by'], ['proof','context','updates']
  ].map(([from,to,label]) => ({ from, to, label }));
  const leverage = identifyLeverage(a, risk, model);
  return { nodes, edges, leverage, risk, model };
}

export function generatePlan(asset) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const model = evaluateCognitiveModel(a);
  const urgency = risk.level === 'Critical' ? '0-14 days' : risk.level === 'High' ? '30 days' : risk.level === 'Moderate' ? '60 days' : 'Quarterly';
  const actions = [
    `Run a Critical Decision Method interview with ${a.expert}; reconstruct one real episode minute-by-minute before asking for general rules.`,
    `Build a cue → interpretation → action map from weak signals, turning points, constraints, rejected options, and mental simulation.`,
    `Run a ShadowBox transfer drill: successor ranks options, then compares against ${a.expert}'s reasoning and missed cues.`,
    `Attach provenance: artifacts, screenshots, logs, templates, decisions, customer/vendor messages, or expert annotations.`,
    `Review this asset on a ${urgency === 'Quarterly' ? 'quarterly' : 'biweekly'} cadence until risk drops below 40 and model completeness exceeds 80.`
  ];
  if (model.missing.length) actions.unshift(`Close model gaps first: ${model.missing.slice(0, 4).join(', ')}.`);
  if (a.readiness <= 2) actions.unshift('Assign a named successor and schedule observation, assisted practice, and teach-back sessions.');
  return { urgency, actions, risk, model };
}

export function generateCdmProbes(asset) {
  const a = normalizeAsset(asset);
  return [
    { phase: 'Incident sweep', question: `Walk through the last real episode where "${a.name}" mattered. What was happening before anyone knew it was important?` },
    { phase: 'Cue inventory', question: 'What did you notice first? Which weak signal mattered more than it looked like it should?' },
    { phase: 'Anomaly detection', question: 'What did not fit the normal pattern? What would a dashboard, SOP, or novice have missed?' },
    { phase: 'Situation assessment', question: 'At what point did you decide what kind of situation this was? What changed your frame?' },
    { phase: 'Option contrast', question: 'What options did you reject? What would have made each rejected option dangerous?' },
    { phase: 'Mental simulation', question: 'Before acting, what did you imagine would happen next? What failure did you preempt?' },
    { phase: 'Expert-novice delta', question: 'What would a competent but inexperienced person probably do here, and why would that be insufficient?' },
    { phase: 'Validation', question: 'What evidence proves the transfer model is accurate enough for a successor to use without you present?' }
  ];
}

export function generateShadowBoxScenario(asset) {
  const a = normalizeAsset(asset);
  return {
    title: `ShadowBox drill: ${a.name}`,
    setup: a.incident || `A ${a.domain.toLowerCase()} situation emerges where ${a.name} may be needed, but the signals are incomplete and time is limited.`,
    prompt: 'Rank the options from best to worst, explain your cues, then compare against expert reasoning.',
    options: [
      { label: 'Follow the official process exactly', expertView: a.noviceTrap ? `Risk: ${a.noviceTrap}` : 'Often safe, but may miss exceptions and weak signals.' },
      { label: 'Escalate immediately to the expert', expertView: 'Useful for safety, but does not build successor cognition unless paired with reasoning capture.' },
      { label: 'Act from the expert cue model', expertView: a.judgment || 'Best when cues, constraints, and validation evidence have been captured.' },
      { label: 'Wait for more explicit evidence', expertView: a.failureModes ? `Danger: ${a.failureModes}` : 'Can be prudent, but tacit expertise often matters before explicit evidence arrives.' }
    ],
    scoringRubric: [
      'Names the weak cues and anomalies.',
      'Explains rejected options and constraints.',
      'Mentally simulates second-order effects.',
      'Uses artifacts/evidence without over-trusting them.',
      'States when to escalate or stop.'
    ]
  };
}

export function generateAiPrompt(asset) {
  const a = normalizeAsset(asset);
  const plan = generatePlan(a);
  const thought = generateThoughtModel(a);
  return `You are a senior Cognitive Task Analysis interviewer using Critical Decision Method, Naturalistic Decision Making, ShadowBox training, and knowledge-management governance. Help model this tacit asset without inventing facts. Preserve provenance and mark assumptions.

Asset: ${a.name}
Expert: ${a.expert}
Domain: ${a.domain}
Risk: ${plan.risk.level} (${plan.risk.score}/100)
Model maturity: ${plan.model.maturity} (${plan.model.completeness}% complete)
Incident / episode: ${a.incident || 'Unknown'}
Cues: ${a.cues || 'Unknown'}
Anomalies: ${a.anomalySignals || 'Unknown'}
Turning point: ${a.turningPoint || 'Unknown'}
Judgment: ${a.judgment || 'Unknown'}
Alternatives rejected: ${a.alternatives || 'Unknown'}
Constraints: ${a.constraints || 'Unknown'}
Mental simulation: ${a.mentalSimulation || 'Unknown'}
Novice trap: ${a.noviceTrap || 'Unknown'}
Failure modes: ${a.failureModes || 'Unknown'}
Artifacts/evidence: ${a.artifacts || 'Unknown'}
Validation evidence: ${a.validationEvidence || 'Unknown'}

Current thought-model nodes:
${thought.nodes.map(n => `- ${n.label}: ${n.content}`).join('\n')}

Produce:
1. A sharper CTA/CDM interview sequence.
2. A cue → interpretation → action → validation decision map.
3. Expert/novice contrast table.
4. A ShadowBox scenario with ranked options and reasoning.
5. Missing provenance/evidence checklist.
6. Transfer plan that moves from socialization to externalization to combination to internalization.
Do not fabricate details; ask for evidence and expert validation wherever the model is incomplete.`;
}

export function summarizePortfolio(assets) {
  const list = Array.isArray(assets) ? assets.map(normalizeAsset) : [];
  if (!list.length) return { count: 0, averageRisk: 0, critical: 0, averageCompleteness: 0, signal: 'No portfolio yet. Capture the first expert asset.' };
  const scored = list.map(scoreAsset);
  const models = list.map(evaluateCognitiveModel);
  const avg = Math.round(scored.reduce((sum, r) => sum + r.score, 0) / scored.length);
  const avgCompleteness = Math.round(models.reduce((sum, r) => sum + r.completeness, 0) / models.length);
  const critical = scored.filter(r => r.level === 'Critical').length;
  const signal = critical
    ? `${critical} critical asset${critical === 1 ? ' needs' : 's need'} immediate CTA transfer.`
    : avgCompleteness < 55
      ? 'Portfolio is under-modelled. Prioritize thought-process capture before more documentation.'
      : avg >= 58
        ? 'Portfolio is exposed. Prioritize high-risk assets this month.'
        : 'Portfolio risk is controlled if review cadence continues.';
  return { count: list.length, averageRisk: avg, critical, averageCompleteness: avgCompleteness, signal };
}

export function exportPortfolio(assets) {
  return JSON.stringify({ schema: 'tacit-asset-integration-ai/v2', exportedAt: new Date().toISOString(), assets: (assets || []).map(normalizeAsset) }, null, 2);
}

export function importPortfolio(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.assets) || !['tacit-asset-integration-ai/v1','tacit-asset-integration-ai/v2'].includes(parsed.schema)) {
    throw new Error('Invalid Tacit Asset Integration / AI portfolio file.');
  }
  const seen = new Set();
  return parsed.assets.map(normalizeAsset).filter(asset => {
    if (seen.has(asset.id)) return false;
    seen.add(asset.id);
    return asset.name && asset.expert;
  });
}

function identifyLeverage(asset, risk, model) {
  const items = [];
  if (risk.cognitiveComplexity >= 4) items.push('High ambiguity: capture weak signals, turning points, and rejected options before writing SOPs.');
  if (asset.readiness <= 2) items.push('Transfer bottleneck: successor needs observed practice and teach-back, not more passive reading.');
  if (asset.documentation <= 2) items.push('Externalization gap: produce a minimum viable knowledge packet with context, cues, decisions, and evidence.');
  if (model.completeness < 65) items.push(`Model gap: missing ${model.missing.slice(0,3).join(', ')}.`);
  if (!items.length) items.push('Next leverage: convert validated model into scenario drills and onboarding assessments.');
  return items;
}

function scoreCognitiveComplexity(asset) {
  const signals = [asset.cues, asset.anomalySignals, asset.alternatives, asset.constraints, asset.mentalSimulation, asset.noviceTrap, asset.turningPoint, asset.failureModes];
  const populated = signals.filter(v => wordCount(v) >= 5).length;
  const ambiguityTerms = `${signals.join(' ')}`.toLowerCase().match(/if|unless|except|tradeoff|risk|signal|pattern|anomaly|constraint|because|before|after|when/g)?.length || 0;
  return Math.min(5, Math.max(1, Math.round((populated / signals.length) * 3 + Math.min(2, ambiguityTerms / 8))));
}

function node(id, label, content, type) { return { id, label, content: content || 'Needs elicitation.', type }; }
function clean(value) { return String(value ?? '').trim(); }
function wordCount(value) { return clean(value).split(/\s+/).filter(Boolean).length; }
function number(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : fallback;
}
