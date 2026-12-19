import { useState } from 'react'
import {
  Brain,
  BookOpen,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  CheckCircle2,
  Loader2,
  Network,
} from 'lucide-react'
import type { AgentRun } from '../lib/types'

const AGENT_META: Record<
  string,
  {
    label: string
    description: string
    icon: React.ReactNode
    color: string
    glow: string
  }
> = {
  orchestrator: {
    label: 'Orchestrator',
    description: 'Interprets the research request and coordinates the swarm.',
    icon: <Network className="w-4 h-4" />,
    color: 'cyan',
    glow: 'shadow-cyan-500/10',
  },

  clinical: {
    label: 'Clinical Safety',
    description: 'Evaluates clinical context and reported safety signals.',
    icon: <ShieldCheck className="w-4 h-4" />,
    color: 'blue',
    glow: 'shadow-blue-500/10',
  },

  clinical_safety: {
    label: 'Clinical Safety',
    description: 'Evaluates clinical context and reported safety signals.',
    icon: <ShieldCheck className="w-4 h-4" />,
    color: 'blue',
    glow: 'shadow-blue-500/10',
  },

  reader: {
    label: 'Reader',
    description: 'Retrieves relevant biomedical literature from PubMed.',
    icon: <BookOpen className="w-4 h-4" />,
    color: 'amber',
    glow: 'shadow-amber-500/10',
  },

  extractor: {
    label: 'Drug Extractor',
    description: 'Identifies drug candidates mentioned in retrieved literature.',
    icon: <FlaskConical className="w-4 h-4" />,
    color: 'violet',
    glow: 'shadow-violet-500/10',
  },

  drug_extractor: {
    label: 'Drug Extractor',
    description: 'Identifies drug candidates mentioned in retrieved literature.',
    icon: <FlaskConical className="w-4 h-4" />,
    color: 'violet',
    glow: 'shadow-violet-500/10',
  },

  safety: {
    label: 'FAERS Safety',
    description: 'Checks reported adverse-event signals from the safety dataset.',
    icon: <ShieldCheck className="w-4 h-4" />,
    color: 'rose',
    glow: 'shadow-rose-500/10',
  },

  synthesis: {
    label: 'Research Synthesis',
    description: 'Combines evidence into a research-oriented ranking.',
    icon: <Sparkles className="w-4 h-4" />,
    color: 'emerald',
    glow: 'shadow-emerald-500/10',
  },

  decision: {
    label: 'Research Synthesis',
    description: 'Combines evidence into a research-oriented ranking.',
    icon: <Sparkles className="w-4 h-4" />,
    color: 'emerald',
    glow: 'shadow-emerald-500/10',
  },
}

const FALLBACK_META = {
  label: 'Research Agent',
  description: 'Specialized evidence analysis.',
  icon: <Brain className="w-4 h-4" />,
  color: 'cyan',
  glow: 'shadow-cyan-500/10',
}

const COLOR_CLASSES: Record<string, {
  border: string
  bg: string
  icon: string
  badge: string
  line: string
}> = {
  cyan: {
    border: 'border-cyan-400/15',
    bg: 'bg-cyan-400/[0.045]',
    icon: 'bg-cyan-400/10 text-cyan-300',
    badge: 'bg-cyan-400/10 text-cyan-300 border-cyan-400/15',
    line: 'bg-cyan-400',
  },
  blue: {
    border: 'border-blue-400/15',
    bg: 'bg-blue-400/[0.045]',
    icon: 'bg-blue-400/10 text-blue-300',
    badge: 'bg-blue-400/10 text-blue-300 border-blue-400/15',
    line: 'bg-blue-400',
  },
  amber: {
    border: 'border-amber-400/15',
    bg: 'bg-amber-400/[0.045]',
    icon: 'bg-amber-400/10 text-amber-300',
    badge: 'bg-amber-400/10 text-amber-300 border-amber-400/15',
    line: 'bg-amber-400',
  },
  violet: {
    border: 'border-violet-400/15',
    bg: 'bg-violet-400/[0.045]',
    icon: 'bg-violet-400/10 text-violet-300',
    badge: 'bg-violet-400/10 text-violet-300 border-violet-400/15',
    line: 'bg-violet-400',
  },
  rose: {
    border: 'border-rose-400/15',
    bg: 'bg-rose-400/[0.045]',
    icon: 'bg-rose-400/10 text-rose-300',
    badge: 'bg-rose-400/10 text-rose-300 border-rose-400/15',
    line: 'bg-rose-400',
  },
  emerald: {
    border: 'border-emerald-400/15',
    bg: 'bg-emerald-400/[0.045]',
    icon: 'bg-emerald-400/10 text-emerald-300',
    badge: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/15',
    line: 'bg-emerald-400',
  },
}

export default function AgentWorkflow({
  runs,
}: {
  runs: AgentRun[]
}) {
  const [expanded, setExpanded] = useState<string | number | null>(null)

  return (
    <section className="glass-panel rounded-2xl overflow-hidden">

      {/* HEADER */}
      <div className="px-5 py-4 border-b border-white/[0.05]">
        <div className="flex items-center justify-between">

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-400/10 text-cyan-300 flex items-center justify-center">
              <Network className="w-4 h-4" />
            </div>

            <div>
              <p className="text-sm font-semibold text-neutral-200">
                Research Swarm
              </p>
              <p className="text-[10px] text-neutral-500">
                Agent execution trace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-[10px] text-emerald-300">
              {runs.length} stages
            </span>
          </div>

        </div>
      </div>

      {/* WORKFLOW */}
      <div className="p-4 sm:p-5">

        <div className="relative">

          {/* vertical line */}
          <div className="absolute left-[20px] top-5 bottom-5 w-px bg-gradient-to-b from-cyan-400/40 via-violet-400/30 to-emerald-400/40" />

          <div className="space-y-2.5">

            {runs.map((run, index) => {

              const role = String(
                (run as any).agent_role ??
                (run as any).agent ??
                'orchestrator'
              ).toLowerCase()

              const meta =
                AGENT_META[role] ??
                (String((run as any).agent_name ?? '').toLowerCase().includes('reader')
                  ? AGENT_META.reader
                  : String((run as any).agent_name ?? '').toLowerCase().includes('safety')
                    ? AGENT_META.safety
                    : String((run as any).agent_name ?? '').toLowerCase().includes('extract')
                      ? AGENT_META.extractor
                      : String((run as any).agent_name ?? '').toLowerCase().includes('synth')
                        ? AGENT_META.synthesis
                        : FALLBACK_META)

              const colors = COLOR_CLASSES[meta.color]

              const runId =
                (run as any).id ??
                `${index}-${run.step}`

              const isExpanded = expanded === runId

              const status = String(
                (run as any).status ?? 'complete'
              ).toLowerCase()

              const isRunning =
                status.includes('run') ||
                status.includes('progress')

              return (
                <div
                  key={String(runId)}
                  className={`relative ml-0 rounded-xl border ${colors.border} ${colors.bg} transition-all duration-300 ${isExpanded ? 'shadow-lg ' + meta.glow : ''}`}
                >

                  <button
                    onClick={() =>
                      setExpanded(isExpanded ? null : runId)
                    }
                    className="w-full text-left p-3.5 sm:p-4"
                  >

                    <div className="flex items-center gap-3">

                      {/* NODE */}
                      <div className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-xl ${colors.icon} border ${colors.border} flex items-center justify-center`}>
                        {isRunning ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          meta.icon
                        )}
                      </div>

                      {/* INFO */}
                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[9px] uppercase tracking-[0.16em] text-neutral-600 font-bold">
                            Step {run.step ?? index + 1}
                          </span>

                          <span className={`px-2 py-0.5 rounded-md border text-[9px] font-medium ${colors.badge}`}>
                            {meta.label}
                          </span>

                          {!isRunning && (
                            <span className="flex items-center gap-1 text-[9px] text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" />
                              Complete
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm font-medium text-neutral-200 mt-1">
                          {(run as any).description ||
                            meta.description}
                        </p>

                      </div>

                      {/* TOKENS */}
                      <div className="hidden sm:block text-right flex-shrink-0">
                        {(run as any).tokens_used !== undefined && (
                          <p className="text-[9px] text-neutral-600">
                            {(run as any).tokens_used} tok
                          </p>
                        )}
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-neutral-600 transition-transform flex-shrink-0 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />

                    </div>

                  </button>

                  {/* EXPANDED */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pl-[62px]">

                      <div className="border-t border-white/[0.05] pt-3">

                        <p className="text-[9px] uppercase tracking-[0.18em] text-neutral-600 font-semibold mb-2">
                          Agent output
                        </p>

                        <div className="rounded-xl border border-white/[0.05] bg-black/20 p-3.5">

                          <p className="text-xs text-neutral-400 leading-6 whitespace-pre-wrap">
                            {(run as any).output_text ||
                              meta.description}
                          </p>

                        </div>

                      </div>
                    </div>
                  )}

                </div>
              )
            })}

          </div>
        </div>

        {/* FOOTER */}
        <div className="mt-5 pt-4 border-t border-white/[0.05] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] text-neutral-600">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            Evidence pipeline
          </div>

          <span className="text-[10px] text-neutral-700">
            Reader → Extractor → Safety → Synthesis
          </span>
        </div>

      </div>
    </section>
  )
}