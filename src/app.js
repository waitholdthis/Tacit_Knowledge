import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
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
} from './tacit-engine.js';

let assets = loadAssets();
let selectedId = assets[0]?.id || null;
let activeLens = 'model';

const form = document.querySelector('#assetForm');
const assetList = document.querySelector('#assetList');
const analysisOutput = document.querySelector('#analysisOutput');
const selectedTitle = document.querySelector('#selectedTitle');
const assetCount = document.querySelector('#assetCount');
const avgRisk = document.querySelector('#avgRisk');
const avgModel = document.querySelector('#avgModel');
const portfolioSignal = document.querySelector('#portfolioSignal');
const lensTabs = document.querySelector('#lensTabs');

form.addEventListener('submit', event => {
  event.preventDefault();
  const asset = normalizeAsset(Object.fromEntries(new FormData(form)));
  assets = [asset, ...assets.filter(item => item.id !== asset.id)];
  selectedId = asset.id;
  saveAssets();
  form.reset();
  render();
});

document.querySelector('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([exportPortfolio(assets)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tacit-asset-portfolio-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.querySelector('#importFile').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const imported = importPortfolio(await file.text());
    const byId = new Map([...imported, ...assets].map(asset => [asset.id, normalizeAsset(asset)]));
    assets = [...byId.values()].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
    selectedId = assets[0]?.id || null;
    saveAssets();
    render();
  } catch (error) {
    alert(error.message);
  } finally {
    event.target.value = '';
  }
});

document.querySelector('#clearBtn').addEventListener('click', () => {
  if (!assets.length || confirm('Clear this browser-local tacit knowledge portfolio?')) {
    assets = [];
    selectedId = null;
    saveAssets();
    render();
  }
});

lensTabs.addEventListener('click', event => {
  const button = event.target.closest('button[data-lens]');
  if (!button) return;
  activeLens = button.dataset.lens;
  renderAnalysis(assets.find(asset => asset.id === selectedId));
});

function loadAssets() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY) || '[]';
    const parsed = JSON.parse(stored);
    const list = Array.isArray(parsed) ? parsed : parsed.assets || [];
    return list.map(normalizeAsset);
  } catch { return []; }
}
function saveAssets() { localStorage.setItem(STORAGE_KEY, JSON.stringify(assets)); }

function render() {
  const summary = summarizePortfolio(assets);
  assetCount.textContent = summary.count;
  avgRisk.textContent = summary.averageRisk;
  avgModel.textContent = `${summary.averageCompleteness}%`;
  portfolioSignal.textContent = summary.signal;

  assetList.innerHTML = assets.length ? assets.map(asset => {
    const risk = scoreAsset(asset);
    const model = evaluateCognitiveModel(asset);
    return `<article class="asset-card ${asset.id === selectedId ? 'active' : ''}" data-id="${asset.id}">
      <div><strong>${escapeHtml(asset.name)}</strong><span>${escapeHtml(asset.domain)} • ${escapeHtml(asset.expert)} • ${model.maturity}</span></div>
      <b class="risk ${risk.level.toLowerCase()}">${risk.score} / ${risk.level}</b>
    </article>`;
  }).join('') : '<div class="empty-state">No assets yet. Capture the knowledge nobody can afford to lose.</div>';

  assetList.querySelectorAll('.asset-card').forEach(card => card.addEventListener('click', () => { selectedId = card.dataset.id; render(); }));
  renderAnalysis(assets.find(asset => asset.id === selectedId));
}

function renderAnalysis(asset) {
  lensTabs.querySelectorAll('button').forEach(btn => btn.classList.toggle('active', btn.dataset.lens === activeLens));
  if (!asset) {
    selectedTitle.textContent = 'Select or create an asset';
    analysisOutput.className = 'analysis-empty';
    analysisOutput.textContent = 'Your risk score, thought model, transfer plan, ShadowBox scenario, and AI prompt will appear here.';
    return;
  }
  selectedTitle.textContent = asset.name;
  analysisOutput.className = 'analysis-output';
  const risk = scoreAsset(asset);
  const model = evaluateCognitiveModel(asset);
  const plan = generatePlan(asset);
  const thought = generateThoughtModel(asset);
  const scenario = generateShadowBoxScenario(asset);

  const header = `<div class="risk-plate"><span>${risk.score}</span><div><strong>${risk.level} knowledge-loss risk</strong><small>${model.maturity} thought model • ${model.completeness}% complete • Urgency: ${plan.urgency}</small></div></div>`;
  const views = {
    model: `${header}${renderThoughtGraph(thought)}<h3>Leverage points</h3><ul>${thought.leverage.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
    probes: `${header}<h3>Critical Decision Method probe sequence</h3><div class="probe-grid">${generateCdmProbes(asset).map(p => `<article><b>${escapeHtml(p.phase)}</b><p>${escapeHtml(p.question)}</p></article>`).join('')}</div>`,
    transfer: `${header}<h3>Transfer roadmap</h3><ol>${plan.actions.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol><h3>Model gaps</h3><div class="chips">${model.missing.map(item => `<span>${escapeHtml(item)}</span>`).join('') || '<span>Model coverage is strong. Validate with practice.</span>'}</div>`,
    shadowbox: `${header}<h3>${escapeHtml(scenario.title)}</h3><p>${escapeHtml(scenario.setup)}</p><p><strong>${escapeHtml(scenario.prompt)}</strong></p><div class="option-grid">${scenario.options.map((o, i) => `<article><b>${i + 1}. ${escapeHtml(o.label)}</b><p>${escapeHtml(o.expertView)}</p></article>`).join('')}</div><h3>Scoring rubric</h3><ul>${scenario.scoringRubric.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
    prompt: `${header}<h3>AI cognitive modelling prompt</h3><textarea readonly class="ai-prompt">${escapeHtml(generateAiPrompt(asset))}</textarea><button class="secondary copy-btn" type="button">Copy AI prompt</button>`
  };
  analysisOutput.innerHTML = views[activeLens] || views.model;
  const copy = analysisOutput.querySelector('.copy-btn');
  if (copy) copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(generateAiPrompt(asset));
    copy.textContent = 'Copied';
  });
}

function renderThoughtGraph(thought) {
  return `<h3>Cognitive thought-process model</h3><div class="thought-graph">${thought.nodes.map(node => `<article class="thought-node ${node.type}"><small>${escapeHtml(node.type)}</small><strong>${escapeHtml(node.label)}</strong><p>${escapeHtml(node.content)}</p></article>`).join('')}</div><h3>Flow logic</h3><div class="edge-list">${thought.edges.map(edge => `<span>${escapeHtml(edge.from)} <b>${escapeHtml(edge.label)}</b> ${escapeHtml(edge.to)}</span>`).join('')}</div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}

render();
