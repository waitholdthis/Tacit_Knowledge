# Tacit Asset Integration / AI

Tacit Asset Integration / AI is a local-first web application for world-class tacit knowledge thought-process modelling. It is built for the knowledge that experts rarely write down: weak-signal recognition, judgment under ambiguity, rejected options, mental simulation, exception handling, stakeholder sensemaking, and the practical evidence that proves a successor can perform without the expert in the room.

The application turns an expert's hard-to-articulate know-how into a practical sustainment portfolio:

- Capture tacit assets through real incidents instead of generic notes.
- Score knowledge-loss risk using criticality, concentration, attrition exposure, documentation gap, successor readiness, and cognitive complexity.
- Generate a cue → anomaly → frame → option → simulation → action → proof thought-process model.
- Produce Critical Decision Method interview probes that surface expert cognition.
- Generate ShadowBox-style scenario drills for successor training.
- Create transfer roadmaps that move from socialization to externalization to combination to internalization.
- Produce AI-ready cognitive modelling prompts for ChatGPT, Claude, Gemini, Hermes, or internal LLMs.
- Save work in browser local storage and export/import portable JSON portfolios.

## The product thesis

Normal knowledge bases capture what people say the process is. World-class tacit knowledge systems capture how experts actually think when the process is incomplete, misleading, slow, political, risky, or ambiguous.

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
