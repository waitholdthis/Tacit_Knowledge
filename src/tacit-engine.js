export const STORAGE_KEY = 'tacit-asset-integration-ai:v1';

export function normalizeAsset(input) {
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
    cues: clean(input.cues),
    judgment: clean(input.judgment),
    failureModes: clean(input.failureModes),
    artifacts: clean(input.artifacts)
  };
}

export function scoreAsset(asset) {
  const a = normalizeAsset(asset);
  const documentationGap = 6 - a.documentation;
  const readinessGap = 6 - a.readiness;
  const raw = (
    a.criticality * 0.26 +
    a.uniqueness * 0.22 +
    a.exposure * 0.22 +
    documentationGap * 0.16 +
    readinessGap * 0.14
  );
  const score = Math.round((raw / 5) * 100);
  const level = score >= 78 ? 'Critical' : score >= 58 ? 'High' : score >= 38 ? 'Moderate' : 'Managed';
  return { score, level, documentationGap, readinessGap };
}

export function generatePlan(asset) {
  const a = normalizeAsset(asset);
  const risk = scoreAsset(a);
  const urgency = risk.level === 'Critical' ? '0-14 days' : risk.level === 'High' ? '30 days' : risk.level === 'Moderate' ? '60 days' : 'Quarterly';
  const actions = [
    `Run a 45-minute decision walkthrough with ${a.expert} focused on cues, exceptions, and failure signs.`,
    `Schedule shadowing for the next real ${a.domain.toLowerCase()} event and capture screenshots, artifacts, phrases, and decision points.`,
    `Create a simulation where a successor must act using only the captured cues and artifacts.`,
    `Pair the expert with a successor for two feedback loops, then have the successor teach the workflow back.`,
    `Review this asset on a ${urgency === 'Quarterly' ? 'quarterly' : 'biweekly'} cadence until risk drops below 40.`
  ];
  if (a.documentation <= 2) actions.unshift('Convert fragments into a minimum viable knowledge packet: context, triggers, decisions, artifacts, and escalation paths.');
  if (a.readiness <= 2) actions.unshift('Assign a named successor and create a mentoring appointment before documenting further.');
  return { urgency, actions, risk };
}

export function generateInterviewPrompts(asset) {
  const a = normalizeAsset(asset);
  return [
    `Tell me about the last time "${a.name}" mattered. What happened before anyone realized it was important?`,
    'What do you notice first that a newer person would miss?',
    'Where does the official process break down, and what do you do instead?',
    'What are the dangerous false positives or false negatives?',
    'Which relationships, tools, templates, or informal channels make the work possible?',
    'How would you know a successor is ready without you in the room?',
    'What story would you tell to explain the judgment behind this asset?'
  ];
}

export function generateAiPrompt(asset) {
  const a = normalizeAsset(asset);
  const plan = generatePlan(a);
  return `You are a tacit knowledge interviewer and organizational learning analyst. Help convert this expert knowledge into validated training material without inventing facts.

Asset: ${a.name}
Expert: ${a.expert}
Domain: ${a.domain}
Risk: ${plan.risk.level} (${plan.risk.score}/100)
Situation cues: ${a.cues}
Judgment and decisions: ${a.judgment}
Failure modes: ${a.failureModes || 'Unknown'}
Artifacts and systems: ${a.artifacts || 'Unknown'}

Produce:
1. Missing questions to ask the expert.
2. A decision map with cues, options, tradeoffs, and escalation paths.
3. A shadowing checklist.
4. A successor practice simulation.
5. Validation criteria that require expert approval.
Do not fabricate details; mark assumptions explicitly.`;
}

export function summarizePortfolio(assets) {
  const list = Array.isArray(assets) ? assets.map(normalizeAsset) : [];
  if (!list.length) return { count: 0, averageRisk: 0, critical: 0, signal: 'No portfolio yet. Capture the first expert asset.' };
  const scored = list.map(scoreAsset);
  const avg = Math.round(scored.reduce((sum, r) => sum + r.score, 0) / scored.length);
  const critical = scored.filter(r => r.level === 'Critical').length;
  const signal = critical
    ? `${critical} critical asset${critical === 1 ? ' needs' : 's need'} immediate transfer.`
    : avg >= 58
      ? 'Portfolio is exposed. Prioritize high-risk assets this month.'
      : 'Portfolio risk is controlled if review cadence continues.';
  return { count: list.length, averageRisk: avg, critical, signal };
}

export function exportPortfolio(assets) {
  return JSON.stringify({ schema: 'tacit-asset-integration-ai/v1', exportedAt: new Date().toISOString(), assets: (assets || []).map(normalizeAsset) }, null, 2);
}

export function importPortfolio(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.schema !== 'tacit-asset-integration-ai/v1' || !Array.isArray(parsed.assets)) {
    throw new Error('Invalid Tacit Asset Integration / AI portfolio file.');
  }
  const seen = new Set();
  return parsed.assets.map(normalizeAsset).filter(asset => {
    if (seen.has(asset.id)) return false;
    seen.add(asset.id);
    return asset.name && asset.expert;
  });
}

function clean(value) { return String(value ?? '').trim(); }
function number(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : fallback;
}
