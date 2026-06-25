import { STORAGE_KEY, normalizeAsset, scoreAsset, generatePlan, generateInterviewPrompts, generateAiPrompt, summarizePortfolio, exportPortfolio, importPortfolio } from './tacit-engine.js';

let assets = loadAssets();
let selectedId = assets[0]?.id || null;

const form = document.querySelector('#assetForm');
const assetList = document.querySelector('#assetList');
const analysisOutput = document.querySelector('#analysisOutput');
const selectedTitle = document.querySelector('#selectedTitle');
const assetCount = document.querySelector('#assetCount');
const avgRisk = document.querySelector('#avgRisk');
const portfolioSignal = document.querySelector('#portfolioSignal');

form.addEventListener('submit', event => {
  event.preventDefault();
  const asset = normalizeAsset(Object.fromEntries(new FormData(form)));
  assets = [asset, ...assets];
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
    const byId = new Map([...imported, ...assets].map(asset => [asset.id, asset]));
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

function loadAssets() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]').map(normalizeAsset); }
  catch { return []; }
}
function saveAssets() { localStorage.setItem(STORAGE_KEY, JSON.stringify(assets)); }

function render() {
  const summary = summarizePortfolio(assets);
  assetCount.textContent = summary.count;
  avgRisk.textContent = summary.averageRisk;
  portfolioSignal.textContent = summary.signal;

  assetList.innerHTML = assets.length ? assets.map(asset => {
    const risk = scoreAsset(asset);
    return `<article class="asset-card ${asset.id === selectedId ? 'active' : ''}" data-id="${asset.id}">
      <div><strong>${escapeHtml(asset.name)}</strong><span>${escapeHtml(asset.domain)} • ${escapeHtml(asset.expert)}</span></div>
      <b class="risk ${risk.level.toLowerCase()}">${risk.score} / ${risk.level}</b>
    </article>`;
  }).join('') : '<div class="empty-state">No assets yet. Capture the knowledge nobody can afford to lose.</div>';

  assetList.querySelectorAll('.asset-card').forEach(card => card.addEventListener('click', () => { selectedId = card.dataset.id; render(); }));
  renderAnalysis(assets.find(asset => asset.id === selectedId));
}

function renderAnalysis(asset) {
  if (!asset) {
    selectedTitle.textContent = 'Select or create an asset';
    analysisOutput.className = 'analysis-empty';
    analysisOutput.textContent = 'Your risk score, transfer plan, interview prompts, and AI prompt will appear here.';
    return;
  }
  const risk = scoreAsset(asset);
  const plan = generatePlan(asset);
  const prompts = generateInterviewPrompts(asset);
  selectedTitle.textContent = asset.name;
  analysisOutput.className = 'analysis-output';
  analysisOutput.innerHTML = `
    <div class="risk-plate"><span>${risk.score}</span><div><strong>${risk.level} knowledge-loss risk</strong><small>Urgency: ${plan.urgency}</small></div></div>
    <h3>Transfer plan</h3><ol>${plan.actions.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol>
    <h3>Interview prompts</h3><ul>${prompts.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    <h3>AI elicitation prompt</h3><textarea readonly class="ai-prompt">${escapeHtml(generateAiPrompt(asset))}</textarea>
    <button class="secondary copy-btn" type="button">Copy AI prompt</button>`;
  analysisOutput.querySelector('.copy-btn').addEventListener('click', async () => {
    await navigator.clipboard.writeText(generateAiPrompt(asset));
    analysisOutput.querySelector('.copy-btn').textContent = 'Copied';
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}

render();
