export const STORAGE_KEY = 'tacit-asset-integration-ai:v3';
export const LEGACY_STORAGE_KEYS = ['tacit-asset-integration-ai:v2', 'tacit-asset-integration-ai:v1'];
// Retained for backward compatibility with earlier imports.
export const LEGACY_STORAGE_KEY = 'tacit-asset-integration-ai:v2';

const DAY_MS = 86400000;

const DIMENSIONS = [
  ['criticality', 'Criticality'],
  ['uniqueness', 'Knowledge concentration'],
  ['exposure', 'Attrition / exit exposure'],
  ['documentationGap', 'Documentation gap'],
  ['readinessGap', 'Successor readiness gap'],
  ['cognitiveComplexity', 'Cognitive complexity']
];

export const VALIDATION_TYPES = ['ShadowBox drill', 'Brief-back / teach-back', 'STX lane', 'EXEVAL / certification', 'Live mission performance', 'AAR / peer review'];
export const VALIDATION_OUTCOMES = ['pass', 'partial', 'fail'];

// Lowest-to-highest sensitivity; index is used as the classification rank.
export const CLASSIFICATIONS = ['UNCLASSIFIED', 'CUI', 'CONFIDENTIAL', 'SECRET', 'TOP SECRET'];
export const ECHELONS = ['Team / Crew', 'Squad', 'Section', 'Platoon', 'Company / Battery / Troop', 'Battalion / Squadron', 'Brigade / Regiment', 'Division', 'Corps', 'Joint / Theater'];
export const DOMAINS = ['Command & Control', 'Intelligence / ISR', 'Movement & Maneuver', 'Fires', 'Sustainment / Logistics', 'Protection', 'Signal / Cyber', 'Aviation', 'Maintenance', 'Medical', 'EOD', 'Engineering'];

export function normalizeAsset(input = {}) {
  const now = input.createdAt || new Date().toISOString();
  const holders = normalizeHolders(input.holders, input.expert);
  return {
    id: input.id || `asset-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: now,
    updatedAt: new Date().toISOString(),
    name: clean(input.name),
    expert: holders[0]?.name || clean(input.expert),
    holders,
    domain: clean(input.domain || 'Command & Control'),
    // Military operating context.
    classification: normalizeClassification(input.classification),
    unit: clean(input.unit || ''),
    echelon: clean(input.echelon || ''),
    billet: clean(input.billet || ''),
    commandersIntent: clean(input.commandersIntent || ''),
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
    validationEvidence: clean(input.validationEvidence || ''),
    // Sustainment lifecycle.
    lastValidatedAt: input.lastValidatedAt || now,
    reviewCadenceDays: positiveInt(input.reviewCadenceDays),
    links: normalizeLinks(input.links),
    validations: Array.isArray(input.validations) ? input.validations.map(normalizeValidation) : [],
    history: Array.isArray(input.history) ? input.history.map(normalizeSnapshot) : []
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

/**
 * Review cadence (in days) recommended for a given risk level. Higher-risk
 * knowledge must be revalidated more often or it silently decays.
 */
export function reviewCadenceFor(level) {
  return level === 'Critical' ? 14 : level === 'High' ? 30 : level === 'Moderate' ? 60 : 90;
}

/**
 * The heart of "kept": models how confidence in a captured asset decays as it
 * goes unvalidated past its review cadence. Knowledge that is never re-checked
 * is flagged as aging/due/overdue rather than silently trusted.
 */
export function assessSustainment(asset, now = Date.now()) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const cadence = a.reviewCadenceDays || reviewCadenceFor(risk.level);
  const validatedMs = Date.parse(a.lastValidatedAt || a.createdAt) || now;
  const sinceValidated = Math.max(0, Math.floor((now - validatedMs) / DAY_MS));
  const dueInDays = Math.ceil(cadence - sinceValidated);
  const status = sinceValidated <= cadence * 0.7 ? 'fresh'
    : sinceValidated <= cadence ? 'aging'
      : sinceValidated <= cadence * 2 ? 'due'
        : 'overdue';
  // Confidence decay ramps from 0% at the cadence to 100% at twice the cadence past it.
  const decayPct = sinceValidated <= cadence ? 0 : Math.min(100, Math.round(((sinceValidated - cadence) / (cadence * 2)) * 100));
  const confidence = Math.max(0, 100 - decayPct);
  return { cadenceDays: cadence, sinceValidatedDays: sinceValidated, dueInDays, status, decayPct, confidence, lastValidatedAt: a.lastValidatedAt || a.createdAt };
}

/**
 * Rolls up the validation ledger into an evidence-based readiness signal so
 * "successor can perform" is earned from recorded attempts, not a manual dropdown.
 */
export function summarizeValidations(asset) {
  const a = normalizeAsset(asset);
  const v = a.validations;
  const passes = v.filter(r => r.outcome === 'pass').length;
  const fails = v.filter(r => r.outcome === 'fail').length;
  const averageScore = v.length ? Math.round(v.reduce((sum, r) => sum + (r.scorePct || 0), 0) / v.length) : 0;
  const signoff = v.find(r => r.signoff && r.outcome === 'pass') || null;
  const latest = v[0] || null;
  const evidenceReadiness = signoff ? 'Proven — successor signed off'
    : passes ? 'Demonstrated — at least one passing attempt'
      : v.length ? 'Attempted — not yet passing'
        : 'Unproven — no recorded attempts';
  return { count: v.length, passes, fails, averageScore, signoff, latest, evidenceReadiness };
}

/** Appends a validation attempt and lets a passing/signed-off result earn readiness. */
export function appendValidation(asset, record) {
  const a = normalizeAsset(asset);
  const v = normalizeValidation(record);
  let readiness = a.readiness;
  if (v.outcome === 'pass') readiness = Math.max(readiness, v.signoff ? 5 : 4);
  else if (v.outcome === 'partial') readiness = Math.max(readiness, 3);
  return normalizeAsset({ ...a, validations: [v, ...a.validations], readiness, lastValidatedAt: v.at });
}

/** Marks an asset as reviewed today without altering readiness. */
export function markValidated(asset, at = new Date().toISOString()) {
  const a = normalizeAsset(asset);
  return normalizeAsset({ ...a, lastValidatedAt: at });
}

/** Appends a maturity snapshot when the model has measurably moved, for an auditable history. */
export function recordMaturitySnapshot(asset, at = new Date().toISOString()) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const model = evaluateCognitiveModel(a);
  const snap = normalizeSnapshot({ at, score: risk.score, level: risk.level, completeness: model.completeness, maturity: model.maturity });
  const last = a.history[0];
  if (last && last.maturity === snap.maturity && last.completeness === snap.completeness && last.score === snap.score) return a;
  return normalizeAsset({ ...a, history: [snap, ...a.history] });
}

/** Assets that are due/overdue for revalidation, soonest deadline first. */
export function buildReviewQueue(assets, now = Date.now()) {
  return (Array.isArray(assets) ? assets : []).map(normalizeAsset)
    .map(asset => ({ asset, sustainment: assessSustainment(asset, now), risk: scoreAsset(asset) }))
    .filter(item => item.sustainment.status === 'due' || item.sustainment.status === 'overdue' || item.sustainment.dueInDays <= 7)
    .sort((a, b) => a.sustainment.dueInDays - b.sustainment.dueInDays);
}

/** Highest classification across the portfolio, for the global handling banner. */
export function highestClassification(assets) {
  const list = (Array.isArray(assets) ? assets : []).map(normalizeAsset);
  const rank = list.reduce((max, a) => Math.max(max, CLASSIFICATIONS.indexOf(a.classification)), 0);
  return CLASSIFICATIONS[rank] || 'UNCLASSIFIED';
}

/** Resolves an asset's link ids to the related assets in the portfolio. */
export function resolveLinks(asset, assets) {
  const a = normalizeAsset(asset);
  const byId = new Map((Array.isArray(assets) ? assets : []).map(normalizeAsset).map(x => [x.id, x]));
  return a.links.map(id => byId.get(id)).filter(Boolean);
}

export function generateThoughtModel(asset) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const model = evaluateCognitiveModel(a);
  const nodes = [
    node('intent', "Commander's intent", a.commandersIntent || 'Needs elicitation: what end state and purpose framed this decision?', 'situation'),
    node('context', 'Operating context', a.incident || `${a.domain} mission where ${a.name} matters`, 'situation'),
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
    ['intent','context','frames'],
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
  const sustain = assessSustainment(a);
  const evidence = summarizeValidations(a);
  const urgency = risk.level === 'Critical' ? '0-14 days' : risk.level === 'High' ? '30 days' : risk.level === 'Moderate' ? '60 days' : 'Quarterly';
  const actions = [
    `Conduct an After-Action Review and Critical Decision Method interview with ${a.expert}; reconstruct one real mission minute-by-minute before asking for general TTPs.`,
    `Build a cue → interpretation → action map from weak signals, turning points, METT-TC constraints, rejected COAs, and mental simulation.`,
    `Run a ShadowBox drill: the successor ranks COAs, then compares against ${a.expert}'s reasoning and missed cues.`,
    `Attach provenance: OPORD/FRAGO references, overlays, logs, imagery, AAR notes, or SME annotations — at the proper classification.`,
    `Re-validate every ${sustain.cadenceDays} days (STX lane, brief-back, or EXEVAL) and log it; confidence decays once an asset goes unvalidated past cadence (currently ${sustain.confidence}%).`
  ];
  if (sustain.status === 'due' || sustain.status === 'overdue') {
    actions.unshift(`Revalidation is ${sustain.status} (${sustain.sinceValidatedDays} days since last check). Schedule a brief-back or STX lane now.`);
  }
  if (a.holders.length <= 1) actions.unshift(`Single-point-of-failure: only ${a.expert} holds this. Cross-train a second holder before the next PCS/ETS/rotation.`);
  if (!evidence.signoff) actions.push(`Capture proof: log a ShadowBox or brief-back until a successor passes and the SME certifies (currently: ${evidence.evidenceReadiness}).`);
  if (model.missing.length) actions.unshift(`Close model gaps first: ${model.missing.slice(0, 4).join(', ')}.`);
  if (a.readiness <= 2) actions.unshift('Name a successor and schedule observation, assisted reps, and brief-back/teach-back sessions.');
  return { urgency, actions, risk, model, sustainment: sustain, evidence };
}

export function generateCdmProbes(asset) {
  const a = normalizeAsset(asset);
  return [
    { phase: 'Mission sweep', question: `Walk through the last real mission where "${a.name}" mattered. What was happening before anyone knew it was decisive?` },
    { phase: "Commander's intent", question: 'What end state and purpose were you working toward? How did intent shape what you watched for?' },
    { phase: 'Cue inventory', question: 'What did you notice first? Which weak signal mattered more than the COP or report traffic suggested?' },
    { phase: 'Anomaly detection', question: 'What did not fit the pattern? What would the SITREP, SOP, or a junior leader have missed?' },
    { phase: 'METT-TC read', question: 'How did mission, enemy, terrain/weather, troops, time, and civil considerations actually drive the call versus the plan?' },
    { phase: 'Situation assessment', question: 'At what point did you decide what kind of fight this was? What changed your frame?' },
    { phase: 'COA contrast', question: 'Which courses of action did you reject? What would have made each rejected COA dangerous?' },
    { phase: 'Mental simulation', question: 'Before acting, what did you war-game would happen next? What failure or fratricide did you preempt?' },
    { phase: 'Expert-novice delta', question: 'What would a competent but inexperienced leader probably do here, and why would that be insufficient?' },
    { phase: 'Validation', question: 'What proof shows the successor can execute this without you in the net — STX lane, EXEVAL, or live performance?' }
  ];
}

export function generateShadowBoxScenario(asset) {
  const a = normalizeAsset(asset);
  return {
    title: `ShadowBox drill: ${a.name}`,
    setup: a.incident || `A ${a.domain.toLowerCase()} situation develops where ${a.name} may be decisive, but the COP is incomplete and time is short.`,
    prompt: 'Rank the courses of action from best to worst, name your cues, then compare against the SME reasoning.',
    options: [
      { label: 'Execute the SOP / battle drill exactly', expertView: a.noviceTrap ? `Risk: ${a.noviceTrap}` : 'Often correct, but may miss exceptions and weak signals the SOP does not cover.' },
      { label: 'Request guidance up the chain immediately', expertView: 'Useful when uncertain, but does not build successor judgment unless paired with reasoning capture.' },
      { label: 'Act on the SME cue model within intent', expertView: a.judgment || 'Best when cues, constraints, and validation evidence have been captured.' },
      { label: 'Wait for confirmed reporting before acting', expertView: a.failureModes ? `Danger: ${a.failureModes}` : 'Can be prudent, but tacit expertise often matters before confirmed reporting arrives.' }
    ],
    scoringRubric: [
      'Names the weak cues and anomalies.',
      'Explains rejected COAs and METT-TC constraints.',
      'War-games second- and third-order effects.',
      'Uses overlays/reporting without over-trusting them.',
      'States the decision point to escalate, commit, or break contact.'
    ]
  };
}

export function generateAiPrompt(asset) {
  const a = normalizeAsset(asset);
  const plan = generatePlan(a);
  const thought = generateThoughtModel(a);
  const evidence = summarizeValidations(a);
  return `[Handle at: ${a.classification}] You are a senior Cognitive Task Analysis interviewer and lessons-learned analyst using Critical Decision Method, Naturalistic Decision Making, After-Action Review, ShadowBox training, and knowledge-management governance. Help model this tacit asset without inventing facts. Preserve provenance, observe OPSEC, and mark assumptions. Do not request or generate classified detail beyond the stated handling caveat.

Asset: ${a.name}
Classification / handling: ${a.classification}
Knowledge holders: ${a.holders.map(h => h.role ? `${h.name} (${h.role})` : h.name).join(', ') || a.expert}
Unit / echelon / billet: ${[a.unit, a.echelon, a.billet].filter(Boolean).join(' • ') || 'Unspecified'}
Warfighting function / domain: ${a.domain}
Commander's intent: ${a.commandersIntent || 'Unknown'}
Risk: ${plan.risk.level} (${plan.risk.score}/100)
Model maturity: ${plan.model.maturity} (${plan.model.completeness}% complete)
Sustainment: ${plan.sustainment.status}, ${plan.sustainment.sinceValidatedDays} days since validation, confidence ${plan.sustainment.confidence}%
Validation evidence: ${evidence.evidenceReadiness} (${evidence.passes}/${evidence.count} passing attempts)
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
Validation evidence notes: ${a.validationEvidence || 'Unknown'}

Current thought-model nodes:
${thought.nodes.map(n => `- ${n.label}: ${n.content}`).join('\n')}

Produce:
1. A sharper CTA/CDM interview sequence.
2. A cue → interpretation → action → validation decision map.
3. Expert/novice contrast table.
4. A ShadowBox scenario with ranked options and reasoning.
5. Missing provenance/evidence checklist.
6. A transfer plan that moves from socialization to externalization to combination to internalization.
7. A revalidation schedule and decay-risk note so this knowledge stays kept over time.
Do not fabricate details; ask for evidence and expert validation wherever the model is incomplete.`;
}

export function summarizePortfolio(assets) {
  const list = Array.isArray(assets) ? assets.map(normalizeAsset) : [];
  if (!list.length) return { count: 0, averageRisk: 0, critical: 0, averageCompleteness: 0, dueForReview: 0, soloHolders: 0, signal: 'No portfolio yet. Capture the first expert asset.' };
  const scored = list.map(scoreAsset);
  const models = list.map(evaluateCognitiveModel);
  const avg = Math.round(scored.reduce((sum, r) => sum + r.score, 0) / scored.length);
  const avgCompleteness = Math.round(models.reduce((sum, r) => sum + r.completeness, 0) / models.length);
  const critical = scored.filter(r => r.level === 'Critical').length;
  const dueForReview = buildReviewQueue(list).length;
  const soloHolders = list.filter(a => a.holders.length <= 1).length;
  const signal = dueForReview
    ? `${dueForReview} asset${dueForReview === 1 ? ' is' : 's are'} due for revalidation before knowledge decays.`
    : critical
      ? `${critical} critical asset${critical === 1 ? ' needs' : 's need'} immediate CTA transfer.`
      : avgCompleteness < 55
        ? 'Portfolio is under-modelled. Prioritize thought-process capture before more documentation.'
        : avg >= 58
          ? 'Portfolio is exposed. Prioritize high-risk assets this month.'
          : 'Portfolio risk is controlled if review cadence continues.';
  return { count: list.length, averageRisk: avg, critical, averageCompleteness: avgCompleteness, dueForReview, soloHolders, signal };
}

export function exportPortfolio(assets) {
  return JSON.stringify({ schema: 'tacit-asset-integration-ai/v3', exportedAt: new Date().toISOString(), assets: (assets || []).map(normalizeAsset) }, null, 2);
}

export function importPortfolio(jsonText) {
  const parsed = JSON.parse(jsonText);
  const schemas = ['tacit-asset-integration-ai/v1', 'tacit-asset-integration-ai/v2', 'tacit-asset-integration-ai/v3'];
  if (!parsed || !Array.isArray(parsed.assets) || !schemas.includes(parsed.schema)) {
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
  if (asset.holders.length <= 1) items.push('Single point of failure: only one named holder. Add a second holder to survive attrition.');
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

function normalizeHolders(holders, expert) {
  const list = Array.isArray(holders) ? holders : [];
  const mapped = list.map(h => typeof h === 'string'
    ? { name: clean(h), role: '' }
    : { name: clean(h?.name), role: clean(h?.role) }).filter(h => h.name);
  if (!mapped.length && clean(expert)) mapped.push({ name: clean(expert), role: 'Primary expert' });
  const seen = new Set();
  return mapped.filter(h => {
    const key = h.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeClassification(value) {
  const s = clean(value).toUpperCase();
  return CLASSIFICATIONS.includes(s) ? s : 'UNCLASSIFIED';
}

function normalizeLinks(links) {
  const list = Array.isArray(links) ? links : (links ? [links] : []);
  const seen = new Set();
  return list.map(clean).filter(id => id && !seen.has(id) && seen.add(id));
}

function normalizeValidation(input = {}) {
  return {
    id: input.id || `val-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    at: input.at || new Date().toISOString(),
    type: clean(input.type || 'ShadowBox drill'),
    successor: clean(input.successor),
    scorePct: clampPct(input.scorePct),
    outcome: VALIDATION_OUTCOMES.includes(input.outcome) ? input.outcome : 'partial',
    signoff: Boolean(input.signoff),
    notes: clean(input.notes)
  };
}

function normalizeSnapshot(input = {}) {
  return {
    at: input.at || new Date().toISOString(),
    score: clampInt(input.score, 0, 100),
    level: clean(input.level),
    completeness: clampInt(input.completeness, 0, 100),
    maturity: clean(input.maturity)
  };
}

function node(id, label, content, type) { return { id, label, content: content || 'Needs elicitation.', type }; }
function clean(value) { return String(value ?? '').trim(); }
function wordCount(value) { return clean(value).split(/\s+/).filter(Boolean).length; }
function number(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : fallback;
}
function positiveInt(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}
function clampPct(value) { return clampInt(value, 0, 100); }
function clampInt(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : min;
}
