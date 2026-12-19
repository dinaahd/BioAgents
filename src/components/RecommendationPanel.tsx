import {
  Pill,
  FileSearch,
  Stethoscope,
  Brain,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  ShieldCheck,
  Database,
  ChevronRight,
  Network,
} from 'lucide-react'

import type { OrchestratorResponse } from '../lib/types'

export default function RecommendationPanel({
  recommendation,
  queryType,
}: {
  recommendation: OrchestratorResponse['recommendation']
  queryType: string
}) {
    console.log(
    '[RecommendationPanel] Candidate evidence:',
    recommendation.recommended_drugs.map((drug) => ({
      name: drug.name,
      pmids: drug.pmids,
      evidenceQuotes: drug.evidenceQuotes,
    }))
  )
  const confidence = Math.max(
    0,
    Math.min(100, Math.round(recommendation.confidence_score))
  )

  const confidenceLabel =
    confidence >= 75
      ? 'High'
      : confidence >= 50
        ? 'Moderate'
        : 'Low'

  const confidenceColor =
    confidence >= 75
      ? 'text-emerald-300'
      : confidence >= 50
        ? 'text-amber-300'
        : 'text-rose-300'

  return (
    <div className="space-y-5">

      {/* HERO RESULT */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan-400/10 bg-gradient-to-br from-cyan-400/[0.055] via-blue-500/[0.025] to-transparent">

        <div className="absolute right-0 top-0 w-72 h-72 bg-cyan-400/[0.04] blur-3xl rounded-full" />

        <div className="relative p-5 sm:p-6">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-400/10">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                </span>

                <span className="text-[10px] uppercase tracking-[0.18em] font-semibold text-emerald-300">
                  Research synthesis complete
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                Evidence Synthesis
              </h2>

              <p className="text-xs text-neutral-500 mt-1">
                {queryType} research query
              </p>
            </div>

            <div className="flex items-center gap-4">

              <div className="text-right">
                <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-600">
                  Evidence confidence
                </p>

                <div className={`text-3xl font-bold tracking-tight ${confidenceColor}`}>
                  {confidence}%
                </div>

                <div className="flex items-center justify-end gap-1">
                  <TrendingUp className={`w-3 h-3 ${confidenceColor}`} />
                  <span className={`text-[10px] ${confidenceColor}`}>
                    {confidenceLabel}
                  </span>
                </div>
              </div>

            </div>

          </div>

          <div className="mt-5 h-1 rounded-full bg-white/[0.05] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-1000"
              style={{ width: `${confidence}%` }}
            />
          </div>

        </div>
      </section>

      {/* RESEARCH SNAPSHOT */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">

        <MetricCard
          icon={<FileSearch />}
          label="Literature"
          value="Evidence"
          tone="amber"
        />

        <MetricCard
          icon={<Pill />}
          label="Candidates"
          value="Research"
          tone="violet"
        />

        <MetricCard
          icon={<ShieldCheck />}
          label="Safety"
          value="FAERS"
          tone="rose"
        />

        <MetricCard
          icon={<Database />}
          label="Mode"
          value="Prototype"
          tone="cyan"
        />

      </div>

      {/* DIAGNOSIS / INSIGHTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <SectionCard
          icon={<Stethoscope className="w-4 h-4" />}
          title="Research Context"
          tone="cyan"
        >
          <p className="text-sm text-neutral-300 leading-6">
            {recommendation.diagnosis}
          </p>
        </SectionCard>

        <SectionCard
          icon={<Brain className="w-4 h-4" />}
          title="Clinical Research Insight"
          tone="violet"
        >
          <p className="text-sm text-neutral-300 leading-6">
            {recommendation.clinical_insights}
          </p>
        </SectionCard>

      </div>

      {/* CANDIDATES */}
      <SectionCard
        icon={<Pill className="w-4 h-4" />}
        title="Research Candidates"
        tone="emerald"
        subtitle="Candidate drugs identified from the current evidence pipeline"
      >

        {recommendation.recommended_drugs.length === 0 ? (

          <div className="rounded-xl border border-dashed border-white/[0.08] bg-black/10 p-7 text-center">

            <div className="w-10 h-10 rounded-xl bg-neutral-800/50 mx-auto flex items-center justify-center mb-3">
              <Pill className="w-5 h-5 text-neutral-600" />
            </div>

            <p className="text-sm text-neutral-400">
              No drug candidates were extracted from the retrieved literature.
            </p>

            <p className="text-[10px] text-neutral-600 mt-2 max-w-md mx-auto leading-5">
              The literature retrieval stage completed, but the prototype
              extraction stage did not return candidate molecules.
            </p>

          </div>

        ) : (

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

            {recommendation.recommended_drugs.map((drug, index) => (

              <div
                key={`${drug.name}-${index}`}
                className="candidate-card group"
              >

                <div className="flex items-start gap-3">

                  <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-emerald-400/10 border border-emerald-400/10 flex items-center justify-center">
                    <span className="text-xs font-bold text-emerald-300">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex items-start justify-between gap-2">

                      <div>
<h4 className="text-sm font-semibold text-neutral-100 group-hover:text-emerald-300 transition-colors">
  {drug.name}
</h4>

<div className="mt-1">
  <Badge
    label={
      drug.classification === 'established_medicine'
        ? 'Established Medicine'
        : drug.classification === 'investigational_candidate'
          ? 'Investigational Candidate'
          : drug.classification === 'research_compound'
            ? 'Research Compound'
            : 'Classification Unavailable'
    }
    tone={
      drug.classification === 'established_medicine'
        ? 'emerald'
        : drug.classification === 'investigational_candidate'
          ? 'amber'
          : 'rose'
    }
  />
</div>

                        {drug.drug_class && (
                          <p className="text-[10px] text-neutral-600 mt-0.5">
                            {drug.drug_class}
                          </p>
                        )}
                      </div>

                      <ChevronRight className="w-4 h-4 text-neutral-700 group-hover:text-neutral-400 transition-colors" />

                    </div>

                    <p className="text-xs text-neutral-500 leading-5 mt-3">
                      {drug.mechanism_of_action ||
                        'Mechanism information is not available.'}
                    </p>
                    
                    {Array.isArray(drug.pmids) && drug.pmids.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-semibold text-neutral-300 mb-2">
                          Supporting literature
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {drug.pmids.map((pmid: string) => (
                            <a
                              key={pmid}
                              href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-emerald-300 hover:text-emerald-200 underline"
                            >
                              PubMed: {pmid}
                            </a>
                          ))}
                        </div>
{drug.evidenceQuotes?.length ? (
  <div className="mt-3 rounded-lg border border-white/[0.06] bg-black/10 p-3">
    <p className="text-xs font-semibold text-neutral-300 mb-1">
      Supporting evidence
    </p>

    {drug.evidenceQuotes.map((quote, quoteIndex) => (
      <blockquote
        key={`${drug.name}-quote-${quoteIndex}`}
        className="text-xs text-neutral-400 leading-5 mt-2"
      >
        “{quote}”
      </blockquote>
    ))}
  </div>
) : (
  <p className="text-xs text-neutral-600 mt-2">
    No verified evidence quote is available for this candidate.
  </p>
)}

                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 mt-3">

                      {drug.final_score !== undefined && (
                        <Badge
                          label={`Priority ${drug.final_score}/100`}
                          tone="emerald"
                        />
                      )}

                      {drug.literature_score !== undefined && (
                        <Badge
                          label={`Literature ${drug.literature_score}/100`}
                          tone="amber"
                        />
                      )}

                      {drug.safety_signal && (
                        <Badge
                          label={`Safety ${drug.safety_signal}`}
                          tone="rose"
                        />
                      )}

                    </div>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </SectionCard>

      
      {/* LITERATURE */}
      <SectionCard
        icon={<FileSearch className="w-4 h-4" />}
        title="Literature Evidence"
        tone="amber"
      >
        <div className="rounded-xl border border-white/[0.05] bg-black/10 p-4">
          <p className="text-sm text-neutral-300 leading-6">
            {recommendation.literature_summary}
          </p>

          <div className="flex items-center gap-2 mt-4 text-[10px] text-amber-300/70">
            <FileSearch className="w-3 h-3" />
            Biomedical literature evidence
          </div>

          <div className="mt-5 space-y-3">
            {recommendation.literature_papers?.length ? (
              recommendation.literature_papers.map((paper) => (
                <article
                  key={paper.pmid}
                  className="rounded-lg border border-white/[0.08] p-4"
                >
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-amber-300 hover:underline"
                  >
                    {paper.title}
                  </a>

                  <p className="mt-2 text-xs text-neutral-400">
                    {paper.journal}
                    {paper.year ? ` · ${paper.year}` : ""}
                    {" · PMID: "}
                    {paper.pmid}
                  </p>

                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs text-neutral-300">
                      View abstract
                    </summary>
                    <p className="mt-2 text-sm leading-6 text-neutral-400">
                      {paper.abstract ||
                        "No abstract is available for this paper."}
                    </p>
                  </details>
                </article>
              ))
            ) : (
              <p className="text-sm text-neutral-400">
                No PubMed papers are available for this analysis.
              </p>
            )}
          </div>
        </div>
      </SectionCard>


      {/* SYNTHESIS */}
      <SectionCard
        icon={<Brain className="w-4 h-4" />}
        title="Orchestrator Synthesis"
        tone="cyan"
      >
        <div className="rounded-xl border border-white/[0.05] bg-black/10 p-4">

          <div className="text-sm text-neutral-300 leading-7 whitespace-pre-wrap">
            {recommendation.explanation}
          </div>

        </div>
      </SectionCard>

      {/* HOW IT WORKS */}
      <section className="glass-panel rounded-2xl p-5">

        <div className="flex items-center gap-2 mb-4">
          <Network className="w-4 h-4 text-cyan-300" />
          <h3 className="text-sm font-semibold">
            How the Research Swarm Reached This Result
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">

          <MiniStep number="01" title="Orchestrate" text="Interpret query" />
          <MiniStep number="02" title="Read" text="Retrieve literature" />
          <MiniStep number="03" title="Extract" text="Identify candidates" />
          <MiniStep number="04" title="Check" text="Evaluate safety" />
          <MiniStep number="05" title="Synthesize" text="Rank evidence" />

        </div>

      </section>

      {/* DISCLAIMER */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-400/10 bg-amber-400/[0.025] p-4">

        <AlertCircle className="w-4 h-4 text-amber-300/70 mt-0.5 flex-shrink-0" />

        <p className="text-[10px] text-amber-200/50 leading-5">
          AI-generated for research and educational purposes only.
          Reported adverse-event data are safety signals and do not establish
          causality, incidence, or clinical suitability. This prototype does
          not replace professional medical advice.
        </p>

      </div>

    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  tone: string
}) {
  const classes: Record<string, string> = {
    cyan: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/10',
    violet: 'text-violet-300 bg-violet-400/10 border-violet-400/10',
    amber: 'text-amber-300 bg-amber-400/10 border-amber-400/10',
    rose: 'text-rose-300 bg-rose-400/10 border-rose-400/10',
  }

  return (
    <div className="metric-card">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${classes[tone]}`}>
        {icon}
      </div>

      <div className="mt-3">
        <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-600">
          {label}
        </p>
        <p className="text-xs font-semibold text-neutral-300 mt-1">
          {value}
        </p>
      </div>
    </div>
  )
}

function Badge({
  label,
  tone,
}: {
  label: string
  tone: string
}) {
  const classes: Record<string, string> = {
    emerald: 'text-emerald-300 bg-emerald-400/[0.07] border-emerald-400/10',
    amber: 'text-amber-300 bg-amber-400/[0.07] border-amber-400/10',
    rose: 'text-rose-300 bg-rose-400/[0.07] border-rose-400/10',
  }

  return (
    <span className={`px-2 py-1 rounded-md border text-[9px] ${classes[tone]}`}>
      {label}
    </span>
  )
}

function SectionCard({
  icon,
  title,
  subtitle,
  tone,
  children,
}: {
  icon: React.ReactNode
  title: string
  subtitle?: string
  tone: string
  children: React.ReactNode
}) {
  const iconClasses: Record<string, string> = {
    cyan: 'bg-cyan-400/10 text-cyan-300 border-cyan-400/10',
    violet: 'bg-violet-400/10 text-violet-300 border-violet-400/10',
    amber: 'bg-amber-400/10 text-amber-300 border-amber-400/10',
    emerald: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/10',
  }

  return (
    <section className="glass-panel rounded-2xl p-5">

      <div className="flex items-start gap-2.5 mb-4">

        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${iconClasses[tone]}`}>
          {icon}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-neutral-200">
            {title}
          </h3>

          {subtitle && (
            <p className="text-[10px] text-neutral-600 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

      </div>

      {children}

    </section>
  )
}

function MiniStep({
  number,
  title,
  text,
}: {
  number: string
  title: string
  text: string
}) {
  return (
    <div className="rounded-xl border border-white/[0.05] bg-white/[0.018] p-3">

      <div className="flex items-center justify-between">
        <span className="text-[9px] font-bold text-cyan-400/60">
          {number}
        </span>

        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/60" />
      </div>

      <p className="text-[11px] font-semibold text-neutral-300 mt-3">
        {title}
      </p>

      <p className="text-[9px] text-neutral-600 mt-1">
        {text}
      </p>

    </div>
  )
}