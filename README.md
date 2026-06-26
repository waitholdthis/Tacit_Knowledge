# Tacit Knowledge — Military Operations

Tacit Knowledge is a local-first web application for capturing and sustaining the tacit expertise of warfighters and military professionals. It is built for the know-how that leaders rarely write down: weak-signal and threat recognition, judgment under fog and time pressure, rejected courses of action, mental war-gaming, learned exceptions to the SOP, civil/stakeholder sensemaking, and the practical evidence that proves a successor can execute without the SME in the net — before that SME PCSs, ETSs, or rotates out.

It applies After-Action Review, Cognitive Task Analysis, the Critical Decision Method, Naturalistic / Recognition-Primed Decision Making, and ShadowBox training — methods developed in large part with the U.S. military and emergency responders — as software.

The application turns hard-won experience into a practical sustainment portfolio:

- Capture tacit assets through real missions instead of generic notes, with classification/handling marking and an OPSEC reminder.
- Tie each asset to unit, echelon, billet/MOS, commander's intent, and warfighting function.
- Score knowledge-loss risk using mission criticality, concentration, rotation (PCS/ETS/deployment) exposure, documentation gap, successor readiness, and cognitive complexity.
- Generate a cue → anomaly → frame → COA → war-game → action → proof thought-process model anchored on commander's intent.
- Produce Critical Decision Method / AAR interview probes (including METT-TC and intent) that surface expert cognition.
- Generate ShadowBox drills (rank the COAs, compare to the SME) for successor training.
- Create transfer roadmaps that move from socialization to externalization to combination to internalization.
- Track a sustainment lifecycle: revalidation cadence, decay/staleness, a review queue, multiple holders, a validation ledger (STX lane / EXEVAL / brief-back), and a maturity history.
- Produce handling-aware AI cognitive-modelling prompts for an internal or approved LLM.
- Save work in browser local storage and export/import portable JSON portfolios.

> **Handling note:** This is an unclassified planning and knowledge-management aid. Mark each asset at its classification, sanitize names/grids/unit detail as required, and follow your unit's OPSEC and information-handling policy. All data stays in the browser; nothing is transmitted.

## The product thesis

Normal knowledge bases capture what the doctrine and the SOP say the process is. A tacit-knowledge system captures how experienced leaders actually think when the plan is incomplete, the picture is misleading, time is short, the situation is ambiguous, and lives and mission are at stake.

The product therefore asks for:

- A real episode where expertise mattered.
- Cues and weak signals the expert noticed.
- Anomalies that contradicted the official picture.
- The moment the expert reframed the situation.
- Options considered and rejected.
- Constraints shaping the decision.
- Mental simulation before action.
- The novice trap.
- Failure modes if the knowledge disappears.
- Artifacts, provenance, and validation evidence.

## Research-backed foundations

Tacit Asset Integration / AI combines:

1. Cognitive Task Analysis: reveal the cognitive work behind expert performance.
2. Critical Decision Method: reconstruct non-routine incidents and probe cues, uncertainty, alternatives, and turning points.
3. Naturalistic Decision Making: model expertise under time pressure, incomplete evidence, and shifting goals.
4. Recognition-Primed Decision Making: capture pattern recognition and mental simulation.
5. ShadowBox training: compare successor reasoning against expert reasoning.
6. SECI knowledge conversion: socialization, externalization, combination, and internalization.
7. After-action review: convert experience into structured learning.
8. Provenance governance: AI assists reflection; humans validate truth.

## Run locally

```bash
npm test
npm run build
python3 -m http.server 4173 --directory dist
```

Open http://127.0.0.1:4173

## Verification

```bash
npm run verify
```

This runs the deterministic modelling tests and builds the static app into `dist/`.

## Deployment

The app is static. The `dist/` directory produced by `npm run build` can be hosted on GitHub Pages, Cloudflare Pages, Netlify, Vercel, or any static server.

## Privacy

All user-entered portfolio data stays in the browser unless the user explicitly exports JSON. No backend, API keys, trackers, or analytics are included.

## Research sources used

- Crandall, Klein & Hoffman, Working Minds: A Practitioner's Guide to Cognitive Task Analysis: https://doi.org/10.7551/mitpress/7304.001.0001
- Klein, Calderwood & MacGregor, Critical Decision Method for Eliciting Knowledge: https://doi.org/10.1109/21.31053
- Klein, Sources of Power: How People Make Decisions: https://doi.org/10.7551/mitpress/11307.001.0001
- Zsambok & Klein, Naturalistic Decision Making: https://doi.org/10.4324/9781315806129
- Hoffman et al., Accelerated Expertise: https://doi.org/10.4324/9780203797327
- Cooke, Varieties of Knowledge Elicitation Techniques: https://doi.org/10.1006/ijhc.1994.1083
- Ellis & Davidi, After-Action Reviews: https://doi.org/10.1037/0021-9010.90.5.857
- Novak & Gowin, Learning How to Learn: https://doi.org/10.1017/CBO9781139173469
- Tacit knowledge overview: https://en.wikipedia.org/wiki/Tacit_knowledge
- Knowledge management overview: https://en.wikipedia.org/wiki/Knowledge_management

See `docs/research-brief.md` for the deeper product synthesis.
