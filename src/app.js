import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEYS,
  VALIDATION_TYPES,
  VALIDATION_OUTCOMES,
  normalizeAsset,
  scoreAsset,
  evaluateCognitiveModel,
  generateThoughtModel,
  generatePlan,
  generateCdmProbes,
  generateShadowBoxScenario,
  generateAiPrompt,
  summarizePortfolio,
  highestClassification,
  assessSustainment,
  summarizeValidations,
  appendValidation,
  markValidated,
  recordMaturitySnapshot,
  buildReviewQueue,
  resolveLinks,
  exportPortfolio,
  importPortfolio
} from './tacit-engine.js';

let assets = loadAssets();
let selectedId = assets[0]?.id || null;
let editingId = null;
let activeLens = 'model';

const form = document.querySelector('#assetForm');
const formTitle = document.querySelector('#formTitle');
const cancelEditBtn = document.querySelector('#cancelEditBtn');
const linksSelect = document.querySelector('#linksSelect');
const assetList = document.querySelector('#assetList');
const reviewQueue = document.querySelector('#reviewQueue');
const analysisOutput = document.querySelector('#analysisOutput');
const selectedTitle = document.querySelector('#selectedTitle');
const assetCount = document.querySelector('#assetCount');
const avgRisk = document.querySelector('#avgRisk');
const avgModel = document.querySelector('#avgModel');
const dueReview = document.querySelector('#dueReview');
const portfolioSignal = document.querySelector('#portfolioSignal');
const lensTabs = document.querySelector('#lensTabs');
const classBanner = document.querySelector('#classBanner');

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const fields = Object.fromEntries(data);
  const existing = assets.find(item => item.id === fields.id);
  const merged = {
    ...(existing || {}),
    ...fields,
    holders: parseHolders(fields.holders),
    links: data.getAll('links')
  };
  let asset = recordMaturitySnapshot(normalizeAsset(merged));
  assets = [asset, ...assets.filter(item => item.id !== asset.id)];
  selectedId = asset.id;
  saveAssets();
  exitEditMode();
  form.reset();
  render();
});

cancelEditBtn.addEventListener('click', () => {
  exitEditMode();
  form.reset();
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
    const stored = STORAGE_KEY && localStorage.getItem(STORAGE_KEY)
      || LEGACY_STORAGE_KEYS.map(key => localStorage.getItem(key)).find(Boolean)
      || '[]';
    const parsed = JSON.parse(stored);
    const list = Array.isArray(parsed) ? parsed : parsed.assets || [];
    return list.map(normalizeAsset);
  } catch { return []; }
}
function saveAssets() { localStorage.setItem(STORAGE_KEY, JSON.stringify(assets)); }

function persist(updated) {
  assets = [updated, ...assets.filter(item => item.id !== updated.id)];
  selectedId = updated.id;
  saveAssets();
  render();
}

function render() {
  const summary = summarizePortfolio(assets);
  assetCount.textContent = summary.count;
  avgRisk.textContent = summary.averageRisk;
  avgModel.textContent = `${summary.averageCompleteness}%`;
  dueReview.textContent = summary.dueForReview;
  portfolioSignal.textContent = summary.signal;

  updateClassBanner();
  renderLinkOptions();
  renderReviewQueue();

  assetList.innerHTML = assets.length ? assets.map(asset => {
    const risk = scoreAsset(asset);
    const model = evaluateCognitiveModel(asset);
    const sustain = assessSustainment(asset);
    return `<article class="asset-card ${asset.id === selectedId ? 'active' : ''}" data-id="${asset.id}">
      <div class="asset-card-main">
        <strong>${escapeHtml(asset.name)}</strong>
        <span>${escapeHtml([asset.unit, asset.echelon].filter(Boolean).join(' • ') || asset.domain)} • ${escapeHtml(holderLabel(asset))} • ${model.maturity}</span>
        <div class="badge-row">
          <span class="class-badge ${classSlug(asset.classification)}">${escapeHtml(asset.classification)}</span>
          <span class="status-badge ${sustain.status}">${sustainLabel(sustain)}</span>
        </div>
      </div>
      <div class="asset-card-side">
        <b class="risk ${risk.level.toLowerCase()}">${risk.score} / ${risk.level}</b>
        <div class="asset-card-actions">
          <button type="button" class="link-btn" data-edit="${asset.id}">Edit</button>
          <button type="button" class="link-btn" data-validate="${asset.id}">Mark reviewed</button>
        </div>
      </div>
    </article>`;
  }).join('') : '<div class="empty-state">No assets yet. Capture the knowledge nobody can afford to lose.</div>';

  assetList.querySelectorAll('.asset-card').forEach(card => card.addEventListener('click', event => {
    if (event.target.closest('button')) return;
    selectedId = card.dataset.id;
    render();
  }));
  assetList.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => enterEditMode(btn.dataset.edit)));
  assetList.querySelectorAll('[data-validate]').forEach(btn => btn.addEventListener('click', () => {
    const asset = assets.find(a => a.id === btn.dataset.validate);
    if (asset) persist(markValidated(asset));
  }));

  renderAnalysis(assets.find(asset => asset.id === selectedId));
}

function renderReviewQueue() {
  const queue = buildReviewQueue(assets);
  if (!queue.length) {
    reviewQueue.hidden = true;
    reviewQueue.innerHTML = '';
    return;
  }
  reviewQueue.hidden = false;
  reviewQueue.innerHTML = `<h3>Revalidation queue</h3><div class="queue-grid">${queue.map(item => `
    <button type="button" class="queue-item ${item.sustainment.status}" data-id="${item.asset.id}">
      <strong>${escapeHtml(item.asset.name)}</strong>
      <span>${sustainLabel(item.sustainment)} • confidence ${item.sustainment.confidence}%</span>
    </button>`).join('')}</div>`;
  reviewQueue.querySelectorAll('.queue-item').forEach(btn => btn.addEventListener('click', () => {
    selectedId = btn.dataset.id;
    activeLens = 'sustainment';
    render();
  }));
}

function renderLinkOptions() {
  if (!linksSelect) return;
  const selected = new Set([...linksSelect.selectedOptions].map(o => o.value));
  linksSelect.innerHTML = assets
    .filter(asset => asset.id !== editingId)
    .map(asset => `<option value="${asset.id}" ${selected.has(asset.id) ? 'selected' : ''}>${escapeHtml(asset.name)}</option>`)
    .join('');
}

function enterEditMode(id) {
  const asset = assets.find(a => a.id === id);
  if (!asset) return;
  editingId = id;
  selectedId = id;
  form.elements.id.value = asset.id;
  form.elements.name.value = asset.name;
  form.elements.expert.value = asset.expert;
  setSelect('classification', asset.classification);
  form.elements.unit.value = asset.unit;
  setSelect('echelon', asset.echelon);
  form.elements.billet.value = asset.billet;
  form.elements.commandersIntent.value = asset.commandersIntent;
  setSelect('domain', asset.domain);
  setSelect('criticality', asset.criticality);
  setSelect('uniqueness', asset.uniqueness);
  setSelect('exposure', asset.exposure);
  setSelect('documentation', asset.documentation);
  setSelect('readiness', asset.readiness);
  form.elements.holders.value = asset.holders.map(h => h.role ? `${h.name} — ${h.role}` : h.name).join('\n');
  ['incident','cues','anomalySignals','judgment','alternatives','constraints','mentalSimulation','noviceTrap','turningPoint','failureModes','artifacts','validationEvidence']
    .forEach(field => { if (form.elements[field]) form.elements[field].value = asset[field]; });
  renderLinkOptions();
  [...linksSelect.options].forEach(opt => { opt.selected = asset.links.includes(opt.value); });
  formTitle.textContent = `Deepen: ${asset.name}`;
  cancelEditBtn.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function exitEditMode() {
  editingId = null;
  form.elements.id.value = '';
  formTitle.textContent = 'Create a tacit thought model';
  cancelEditBtn.hidden = true;
}

function setSelect(name, value) {
  const el = form.elements[name];
  if (el) el.value = String(value);
}

function renderAnalysis(asset) {
  lensTabs.querySelectorAll('button').forEach(btn => btn.classList.toggle('active', btn.dataset.lens === activeLens));
  if (!asset) {
    selectedTitle.textContent = 'Select or create an asset';
    analysisOutput.className = 'analysis-empty';
    analysisOutput.textContent = 'Your risk score, thought model, transfer plan, ShadowBox scenario, sustainment status, and AI prompt will appear here.';
    return;
  }
  selectedTitle.textContent = asset.name;
  analysisOutput.className = 'analysis-output';
  const risk = scoreAsset(asset);
  const model = evaluateCognitiveModel(asset);
  const plan = generatePlan(asset);
  const thought = generateThoughtModel(asset);
  const scenario = generateShadowBoxScenario(asset);
  const sustain = assessSustainment(asset);

  const context = [asset.unit, asset.echelon, asset.billet, asset.domain].filter(Boolean).join(' • ');
  const header = `<div class="risk-plate"><span>${risk.score}</span><div><strong><span class="class-badge ${classSlug(asset.classification)}">${escapeHtml(asset.classification)}</span> ${risk.level} knowledge-loss risk</strong><small>${context ? escapeHtml(context) + ' • ' : ''}${model.maturity} • ${model.completeness}% modelled • ${sustainLabel(sustain)} • Urgency: ${plan.urgency}</small></div></div>`;
  const views = {
    model: `${header}${renderThoughtGraph(thought)}<h3>Leverage points</h3><ul>${thought.leverage.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>${renderLinked(asset)}`,
    probes: `${header}<h3>Critical Decision Method probe sequence</h3><div class="probe-grid">${generateCdmProbes(asset).map(p => `<article><b>${escapeHtml(p.phase)}</b><p>${escapeHtml(p.question)}</p></article>`).join('')}</div>`,
    transfer: `${header}<h3>Transfer roadmap</h3><ol>${plan.actions.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol><h3>Model gaps</h3><div class="chips">${model.missing.map(item => `<span>${escapeHtml(item)}</span>`).join('') || '<span>Model coverage is strong. Validate with practice.</span>'}</div>`,
    shadowbox: `${header}<h3>${escapeHtml(scenario.title)}</h3><p>${escapeHtml(scenario.setup)}</p><p><strong>${escapeHtml(scenario.prompt)}</strong></p><div class="option-grid">${scenario.options.map((o, i) => `<article><b>${i + 1}. ${escapeHtml(o.label)}</b><p>${escapeHtml(o.expertView)}</p></article>`).join('')}</div><h3>Scoring rubric</h3><ul>${scenario.scoringRubric.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
    sustainment: `${header}${renderSustainment(asset, sustain)}`,
    validation: `${header}${renderValidation(asset)}`,
    prompt: `${header}<h3>AI cognitive modelling prompt</h3><textarea readonly class="ai-prompt">${escapeHtml(generateAiPrompt(asset))}</textarea><button class="secondary copy-btn" type="button">Copy AI prompt</button>`
  };
  analysisOutput.innerHTML = views[activeLens] || views.model;
  wireAnalysisActions(asset);
}

function renderThoughtGraph(thought) {
  return `<h3>Cognitive thought-process model</h3><div class="thought-graph">${thought.nodes.map(node => `<article class="thought-node ${node.type}"><small>${escapeHtml(node.type)}</small><strong>${escapeHtml(node.label)}</strong><p>${escapeHtml(node.content)}</p></article>`).join('')}</div><h3>Flow logic</h3><div class="edge-list">${thought.edges.map(edge => `<span>${escapeHtml(edge.from)} <b>${escapeHtml(edge.label)}</b> ${escapeHtml(edge.to)}</span>`).join('')}</div>`;
}

function renderLinked(asset) {
  const linked = resolveLinks(asset, assets);
  if (!linked.length) return '';
  return `<h3>Linked knowledge</h3><div class="chips linked">${linked.map(l => `<button type="button" class="chip-link" data-goto="${l.id}">${escapeHtml(l.name)}</button>`).join('')}</div>`;
}

function renderSustainment(asset, sustain) {
  const holders = asset.holders.length
    ? asset.holders.map(h => `<li><strong>${escapeHtml(h.name)}</strong>${h.role ? ` — ${escapeHtml(h.role)}` : ''}</li>`).join('')
    : '<li>No holders recorded.</li>';
  const history = asset.history.length
    ? asset.history.map(h => `<li><span class="dot ${h.level.toLowerCase()}"></span><div><strong>${escapeHtml(h.maturity)}</strong><small>${formatDate(h.at)} • ${h.completeness}% complete • risk ${h.score}/${h.level}</small></div></li>`).join('')
    : '<li>No history yet. Saving edits records a maturity snapshot.</li>';
  return `
    <h3>Sustainment status</h3>
    <div class="sustain-grid">
      <div class="sustain-stat ${sustain.status}"><span>${sustain.confidence}%</span><small>Knowledge confidence</small></div>
      <div class="sustain-stat"><span>${sustain.sinceValidatedDays}d</span><small>Since last validation</small></div>
      <div class="sustain-stat"><span>${sustain.dueInDays}d</span><small>${sustain.dueInDays >= 0 ? 'Until next review' : 'Overdue'}</small></div>
      <div class="sustain-stat"><span>${sustain.cadenceDays}d</span><small>Review cadence</small></div>
    </div>
    <div class="sustain-actions">
      <button type="button" class="secondary" data-action="mark-reviewed">Mark reviewed today</button>
      <small>Last validated ${formatDate(sustain.lastValidatedAt)}.</small>
    </div>
    <h3>Knowledge holders (${asset.holders.length})</h3>
    <ul class="holder-list">${holders}</ul>
    <h3>Maturity history</h3>
    <ul class="timeline">${history}</ul>`;
}

function renderValidation(asset) {
  const evidence = summarizeValidations(asset);
  const ledger = asset.validations.length
    ? asset.validations.map(v => `<li class="ledger-row ${v.outcome}">
        <div><strong>${escapeHtml(v.type)}</strong><small>${formatDate(v.at)}${v.successor ? ` • ${escapeHtml(v.successor)}` : ''}</small></div>
        <div class="ledger-meta"><span class="outcome ${v.outcome}">${v.outcome}${v.signoff ? ' • sign-off' : ''}</span><b>${v.scorePct}%</b></div>
        ${v.notes ? `<p>${escapeHtml(v.notes)}</p>` : ''}
      </li>`).join('')
    : '<li class="empty-state">No attempts logged. Run a ShadowBox drill or teach-back and record the result below.</li>';
  return `
    <h3>Evidence-based readiness</h3>
    <p class="evidence-line"><strong>${escapeHtml(evidence.evidenceReadiness)}</strong> — ${evidence.passes}/${evidence.count} passing, avg score ${evidence.averageScore}%.</p>
    <h3>Log a transfer attempt</h3>
    <form id="validationForm" class="validation-form">
      <div class="vf-grid">
        <label>Type<select name="type">${VALIDATION_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>Successor<input name="successor" placeholder="Who performed?" /></label>
        <label>Score %<input name="scorePct" type="number" min="0" max="100" value="70" /></label>
        <label>Outcome<select name="outcome">${VALIDATION_OUTCOMES.map(o => `<option${o === 'partial' ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
      </div>
      <label class="signoff-row"><input type="checkbox" name="signoff" /> Expert signs off: successor can perform without the expert present.</label>
      <label>Notes<textarea name="notes" placeholder="What cues did they catch or miss? What still needs work?"></textarea></label>
      <button type="submit" class="primary">Record attempt</button>
    </form>
    <h3>Validation ledger</h3>
    <ul class="ledger">${ledger}</ul>`;
}

function wireAnalysisActions(asset) {
  const copy = analysisOutput.querySelector('.copy-btn');
  if (copy) copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(generateAiPrompt(asset));
    copy.textContent = 'Copied';
  });

  analysisOutput.querySelectorAll('[data-goto]').forEach(btn => btn.addEventListener('click', () => {
    selectedId = btn.dataset.goto;
    render();
  }));

  const markReviewed = analysisOutput.querySelector('[data-action="mark-reviewed"]');
  if (markReviewed) markReviewed.addEventListener('click', () => persist(markValidated(asset)));

  const validationForm = analysisOutput.querySelector('#validationForm');
  if (validationForm) validationForm.addEventListener('submit', event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(validationForm));
    const updated = recordMaturitySnapshot(appendValidation(asset, {
      type: fields.type,
      successor: fields.successor,
      scorePct: fields.scorePct,
      outcome: fields.outcome,
      signoff: fields.signoff === 'on',
      notes: fields.notes
    }));
    persist(updated);
  });
}

function parseHolders(value) {
  return String(value || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [name, ...rest] = line.split(/\s*[—–|]\s*/);
      return { name: name.trim(), role: rest.join(' ').trim() };
    });
}

function holderLabel(asset) {
  if (asset.holders.length > 1) return `${asset.expert} +${asset.holders.length - 1}`;
  return asset.expert;
}

function classSlug(classification) {
  return String(classification || 'UNCLASSIFIED').toLowerCase().replace(/[^a-z]+/g, '-');
}

function updateClassBanner() {
  if (!classBanner) return;
  const level = highestClassification(assets);
  classBanner.textContent = level;
  classBanner.className = `class-banner ${classSlug(level)}`;
}

function sustainLabel(sustain) {
  const map = { fresh: 'Fresh', aging: 'Aging', due: 'Review due', overdue: 'Overdue' };
  return map[sustain.status] || sustain.status;
}

function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}

render();
