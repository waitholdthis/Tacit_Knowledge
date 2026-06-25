# Research Brief: Sustaining Tacit Knowledge

## Definition

Tacit knowledge is implicit, experience-based knowledge that is difficult to articulate, codify, or transfer through ordinary writing. It includes intuition, motor skill, judgment, pattern recognition, learned exceptions, situational awareness, and the ability to act effectively under ambiguity.

Explicit knowledge can be written as policy, procedure, diagrams, checklists, databases, or training modules. Tacit knowledge often appears as: “I just know when that machine sounds wrong,” “that customer is safe if you talk to them before procurement gets involved,” or “the official process says X, but the exception is Y when the weather changes.”

## What deep research implies for software

### 1. Capture context, not just instructions

The tool must ask for cues, conditions, exceptions, stakeholders, timing, failure signs, and decision rules. A normal wiki page misses the non-obvious parts.

### 2. Convert expertise through cycles

The SECI model describes knowledge conversion through socialization, externalization, combination, and internalization. A useful product must therefore support:

- Socialization: shadowing, interviews, mentoring, communities of practice.
- Externalization: stories, decision walkthroughs, metaphors, demonstrations, artifact capture.
- Combination: linking captured knowledge to SOPs, systems, roles, and training paths.
- Internalization: practice, simulations, drills, reviews, and checkbacks.

### 3. Treat risk as a portfolio problem

Tacit knowledge becomes organizational risk when it is concentrated in one person, undocumented, critical to revenue/safety/compliance, and hard to replace. The app scores each asset and gives a prioritized transfer plan.

### 4. AI should elicit, structure, and review

AI can generate interview prompts, cluster themes, draft summaries, identify missing cues, and create training scenarios. It should not be treated as the source of truth. Human expert validation and provenance are required.

## Design decisions in this MVP

- Local-first browser storage to avoid leaking sensitive internal knowledge.
- Structured asset form tuned to tacit knowledge rather than generic notes.
- Deterministic risk scoring so teams can trust and audit the output.
- AI prompt generator so any team can bring the captured asset into ChatGPT, Claude, Gemini, Hermes, or an internal LLM.
- Portable JSON import/export to support account-free sharing and archival.

## References

- Tacit knowledge overview: https://en.wikipedia.org/wiki/Tacit_knowledge
- Knowledge management overview: https://en.wikipedia.org/wiki/Knowledge_management
- Tacit knowledge, Nonaka and Takeuchi SECI model and informal knowledge processes: https://doi.org/10.1108/ijotb-09-04-2006-b002
- Interactive knowledge externalization and combination for SECI model: https://doi.org/10.1145/1298406.1298434
- Tacit Knowledge in Communities of Practice: https://doi.org/10.4018/978-1-59140-556-6.ch085
- Institutionalization of informal learning behaviors for effective tacit knowledge management: https://doi.org/10.4018/978-1-5225-2394-9.ch006
- Mentoring magic: career calling as a catalyst for tacit knowledge transfer: https://doi.org/10.1108/ijmce-07-2023-0066
