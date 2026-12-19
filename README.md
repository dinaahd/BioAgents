# BioAgents — Major Project Demo

This demo is a staged multi-agent research swarm for drug discovery.

## Live demo flow

1. **Orchestrator** receives the research query.
2. **Reader Agent** searches live PubMed using NCBI E-utilities.
3. **Drug Extraction Sub-Agent (temporary)** uses deterministic rules to extract candidate drug names from returned titles/abstracts.
4. **Clinical Safety Agent** queries FDA/openFDA drug adverse-event data for the extracted candidates.
5. **Orchestrator / Synthesis** creates a prototype literature + safety ranking.
6. **ChEMBL / Tester Agent** is intentionally left as the next integration stage.

## Why the extraction sub-agent is temporary

The major-project design calls for an intelligent extraction component. For today's demo, a small rule-based extractor makes the pipeline demonstrable without an LLM key. It can later be replaced by an OpenAI/LLM structured extractor without changing the overall workflow.

## Data sources

- PubMed / NCBI E-utilities: live literature search
- FDA/openFDA Drug Adverse Event API: FAERS-derived safety signals
- ChEMBL: planned next-stage bioactivity/Tester Agent
- PubChem + RDKit: planned next-stage molecular descriptors

## Vercel

The frontend is Vite/React. `api/analyze.ts` is a Vercel serverless function, so no separate backend deployment is required for the demo API route.

Deploy the project to Vercel with the default Vite build settings:
- Build command: `npm run build`
- Output directory: `dist`

No API key is required for the initial PubMed/openFDA demo. Both services are public APIs; openFDA recommends an API key for regular/high-volume use.

## Important

This is a research/educational prototype. FDA adverse-event reports are spontaneous reports and do not establish causality. The ranking is not a clinical recommendation.
