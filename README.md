# Tacit Asset Integration / AI

Tacit Asset Integration / AI is a local-first web application for sustaining tacit knowledge: the experience, judgment, pattern recognition, heuristics, stories, relationships, and exception-handling routines that experts carry but rarely document.

The application turns an expert's hard-to-articulate know-how into a practical sustainment portfolio:

- Capture tacit assets with context, triggers, cues, decisions, failure modes, and successors.
- Score knowledge-loss risk using retirement/attrition exposure, uniqueness, process criticality, and documentation quality.
- Generate an integration plan with interviews, shadowing, simulations, artifact capture, community-of-practice actions, and review cadence.
- Produce AI-ready elicitation prompts to help teams interview experts without flattening judgment into shallow SOPs.
- Save work in browser local storage and export/import portable JSON portfolios.

## Why tacit knowledge matters

Tacit knowledge is knowledge that is difficult to extract, formalize, or communicate in writing. It includes skill, intuition, experience, and judgment. Knowledge management practice focuses on making organizational knowledge usable through learning, sharing, collaboration, and innovation.

This tool is built around four research-backed principles:

1. Tacit knowledge is not just documents. It is embedded in action, context, stories, cues, and social practice.
2. Externalization works best through structured conversations, observation, storytelling, demonstrations, after-action reviews, and decision walkthroughs.
3. Sustaining tacit knowledge requires social transfer: mentoring, apprenticeships, communities of practice, and repeated feedback loops.
4. AI is useful as an elicitation and synthesis layer, but the organization must preserve provenance, human validation, and live practice.

## Research sources used

- Tacit knowledge overview: https://en.wikipedia.org/wiki/Tacit_knowledge
- Knowledge management overview: https://en.wikipedia.org/wiki/Knowledge_management
- Nonaka and Takeuchi SECI model discussion: https://doi.org/10.1108/ijotb-09-04-2006-b002
- Interactive knowledge externalization and combination for SECI: https://doi.org/10.1145/1298406.1298434
- Tacit knowledge in communities of practice: https://doi.org/10.4018/978-1-59140-556-6.ch085
- Institutionalization of informal learning behaviors for tacit knowledge management: https://doi.org/10.4018/978-1-5225-2394-9.ch006
- Mentoring and tacit knowledge transfer: https://doi.org/10.1108/ijmce-07-2023-0066

See `docs/research-brief.md` for the product synthesis.

## Run locally

```bash
npm test
npm run build
python3 -m http.server 4173 --directory dist
```

Open http://127.0.0.1:4173

## Deployment

The app is static. The `dist/` directory produced by `npm run build` can be hosted on GitHub Pages, Cloudflare Pages, Netlify, Vercel, or any static server.

## Privacy

All user-entered portfolio data stays in the browser unless the user explicitly exports JSON. No backend or analytics are included.
