import { useState } from 'react'
import {
  Sparkles,
  BookOpen,
  History,
  Network,
  ArrowRight,
  RotateCcw,
  Activity,
  Database,
  ShieldCheck,
  FlaskConical,
} from 'lucide-react'

import QueryInput from './components/QueryInput'
import AgentWorkflow from './components/AgentWorkflow'
import RecommendationPanel from './components/RecommendationPanel'
import HistoryPanel from './components/HistoryPanel'
import KnowledgeBase from './components/KnowledgeBase'
import type { OrchestratorResponse } from './lib/types'

type View = 'analyze' | 'history' | 'knowledge'

export default function App() {
  const [view, setView] = useState<View>('analyze')
  const [result, setResult] = useState<OrchestratorResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = () => {
    setResult(null)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-[#05070d] text-neutral-100 app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#05070d]/85 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="flex items-center justify-between h-[72px]">

            <button
              onClick={() => {
                setView('analyze')
                reset()
              }}
              className="flex items-center gap-3 group"
            >
              <div className="relative">
                <div className="absolute inset-0 rounded-xl bg-cyan-500/20 blur-lg group-hover:bg-cyan-400/30 transition-all" />
                <div className="relative w-10 h-10 rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/20 to-blue-600/20 flex items-center justify-center">
                  <Network className="w-5 h-5 text-cyan-300" />
                </div>
              </div>

              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-bold tracking-tight">
                    Bio<span className="text-cyan-300">Agents</span>
                  </span>
                  <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest bg-cyan-400/10 border border-cyan-400/15 text-cyan-300">
                    Research
                  </span>
                </div>
                <p className="text-[10px] text-neutral-500 tracking-wide">
                  MULTI-AGENT DRUG DISCOVERY
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 mr-3 px-3 py-1.5 rounded-full bg-emerald-400/5 border border-emerald-400/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-emerald-300/80 font-medium">
                  RESEARCH SWARM ONLINE
                </span>
              </div>

              <NavButton
                active={view === 'analyze'}
                onClick={() => setView('analyze')}
                icon={<Sparkles className="w-4 h-4" />}
              >
                Analyze
              </NavButton>

              <NavButton
                active={view === 'knowledge'}
                onClick={() => setView('knowledge')}
                icon={<BookOpen className="w-4 h-4" />}
              >
                Knowledge Base
              </NavButton>

              <NavButton
                active={view === 'history'}
                onClick={() => setView('history')}
                icon={<History className="w-4 h-4" />}
              >
                History
              </NavButton>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="relative max-w-7xl mx-auto px-5 lg:px-8 py-8">

        {view === 'analyze' && (
          <div className="space-y-7">

            {/* LANDING */}
            {!result && !loading && (
              <div className="fade-in">

                <section className="relative overflow-hidden rounded-[28px] border border-white/[0.07] bg-gradient-to-br from-cyan-500/[0.07] via-blue-500/[0.03] to-transparent px-6 sm:px-10 py-12 sm:py-16">

                  <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-cyan-500/[0.05] blur-3xl" />
                  <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-blue-600/[0.05] blur-3xl" />

                  <div className="relative max-w-4xl mx-auto text-center">

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-cyan-400/15 bg-cyan-400/[0.06] text-[10px] text-cyan-300 uppercase tracking-[0.18em] font-semibold mb-6">
                      <Activity className="w-3 h-3" />
                      Evidence-driven research swarm
                    </div>

                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[1.05] mb-5">
                      From biomedical evidence
                      <br />
                      <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                        to drug discovery insight
                      </span>
                    </h2>

                    <p className="max-w-2xl mx-auto text-sm sm:text-base text-neutral-400 leading-7">
                      BioAgents coordinates specialized research agents to search
                      biomedical literature, identify candidate drugs, evaluate
                      reported safety signals, and synthesize evidence for research.
                    </p>

                    <div className="flex flex-wrap justify-center gap-2.5 mt-8">
                      <FeaturePill
                        icon={<Database className="w-3.5 h-3.5" />}
                        text="PubMed Literature"
                      />
                      <FeaturePill
                        icon={<ShieldCheck className="w-3.5 h-3.5" />}
                        text="FAERS Safety"
                      />
                      <FeaturePill
                        icon={<FlaskConical className="w-3.5 h-3.5" />}
                        text="Drug Extraction"
                      />
                      <FeaturePill
                        icon={<Network className="w-3.5 h-3.5" />}
                        text="Agent Synthesis"
                      />
                    </div>
                  </div>
                </section>

                {/* PIPELINE */}
                <section className="mt-7">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/70 font-semibold">
                        Research pipeline
                      </p>
                      <h3 className="text-sm font-semibold text-neutral-200 mt-1">
                        Five-stage evidence workflow
                      </h3>
                    </div>

                    <span className="text-[10px] text-neutral-600">
                      prototype architecture
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    <PipelineCard
                      number="01"
                      icon={<Network />}
                      title="Orchestrate"
                      subtitle="Interpret query"
                      tone="cyan"
                    />
                    <PipelineConnector />
                    <PipelineCard
                      number="02"
                      icon={<BookOpen />}
                      title="Read"
                      subtitle="Search PubMed"
                      tone="blue"
                    />
                    <PipelineConnector />
                    <PipelineCard
                      number="03"
                      icon={<FlaskConical />}
                      title="Extract"
                      subtitle="Identify drugs"
                      tone="violet"
                    />
                    <PipelineConnector />
                    <PipelineCard
                      number="04"
                      icon={<ShieldCheck />}
                      title="Check"
                      subtitle="Evaluate FAERS"
                      tone="amber"
                    />
                    <PipelineConnector />
                    <PipelineCard
                      number="05"
                      icon={<Sparkles />}
                      title="Synthesize"
                      subtitle="Rank evidence"
                      tone="emerald"
                    />
                  </div>
                </section>
              </div>
            )}

            {/* QUERY */}
            <QueryInput
              onResult={setResult}
              onError={setError}
              loading={loading}
              setLoading={setLoading}
            />

            {/* ERROR */}
            {error && (
              <div className="glass-panel rounded-2xl p-4 border border-rose-500/20 bg-rose-500/[0.04] slide-up">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <p className="text-sm text-rose-300">{error}</p>
                </div>
              </div>
            )}

            {/* LOADING */}
            {loading && !result && (
              <LoadingResearch />
            )}

            {/* RESULTS */}
            {result && (
              <div className="space-y-6 slide-up">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] uppercase tracking-[0.2em] text-emerald-300 font-semibold">
                        Analysis complete
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Research Swarm Results
                    </h2>
                  </div>

                  <button
                    onClick={reset}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-white/[0.08] bg-white/[0.03] text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    New analysis
                  </button>
                </div>

                <AgentWorkflow runs={result.agent_runs} />

                <RecommendationPanel
                  recommendation={result.recommendation}
                  queryType={result.query_type}
                />
              </div>
            )}
          </div>
        )}

        {view === 'history' && <HistoryPanel />}
        {view === 'knowledge' && <KnowledgeBase />}
      </main>

      {/* FOOTER */}
      <footer className="relative border-t border-white/[0.05] mt-16">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[10px] text-neutral-600">
              <Network className="w-3.5 h-3.5" />
              BioAgents Research Platform
            </div>

            <p className="text-[10px] text-neutral-600 text-center">
              AI-generated research outputs • Not for clinical decision-making
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function NavButton({
  children,
  active,
  onClick,
  icon,
}: {
  children: React.ReactNode
  active: boolean
  onClick: () => void
  icon: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
        active
          ? 'bg-cyan-400/[0.08] text-cyan-300 border border-cyan-400/15'
          : 'text-neutral-500 hover:text-neutral-200 hover:bg-white/[0.04] border border-transparent'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{children}</span>
    </button>
  )
}

function FeaturePill({
  icon,
  text,
}: {
  icon: React.ReactNode
  text: string
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/[0.07] bg-white/[0.025] text-[11px] text-neutral-400">
      <span className="text-cyan-300">{icon}</span>
      {text}
    </div>
  )
}

function PipelineCard({
  number,
  icon,
  title,
  subtitle,
  tone,
}: {
  number: string
  icon: React.ReactNode
  title: string
  subtitle: string
  tone: string
}) {
  const tones: Record<string, string> = {
    cyan: 'border-cyan-400/15 bg-cyan-400/[0.035] text-cyan-300',
    blue: 'border-blue-400/15 bg-blue-400/[0.035] text-blue-300',
    violet: 'border-violet-400/15 bg-violet-400/[0.035] text-violet-300',
    amber: 'border-amber-400/15 bg-amber-400/[0.035] text-amber-300',
    emerald: 'border-emerald-400/15 bg-emerald-400/[0.035] text-emerald-300',
  }

  return (
    <div className={`pipeline-card ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-bold tracking-widest opacity-50">
          {number}
        </span>
        <span className="opacity-80">
          {icon}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-neutral-200">
          {title}
        </p>
        <p className="text-[10px] text-neutral-500 mt-1">
          {subtitle}
        </p>
      </div>
    </div>
  )
}

function PipelineConnector() {
  return (
    <div className="hidden lg:flex items-center justify-center">
      <ArrowRight className="w-3.5 h-3.5 text-neutral-700" />
    </div>
  )
}

function LoadingResearch() {
  return (
    <div className="glass-panel rounded-2xl overflow-hidden fade-in">
      <div className="p-5 border-b border-white/[0.05]">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-cyan-400/10 flex items-center justify-center">
              <Network className="w-4 h-4 text-cyan-300 animate-pulse" />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-neutral-200">
              Research swarm active
            </p>
            <p className="text-[10px] text-neutral-500">
              Coordinating specialized evidence agents...
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-4">
        {[
          ['01', 'Orchestrator'],
          ['02', 'Reader'],
          ['03', 'Extractor'],
          ['04', 'Safety'],
          ['05', 'Synthesis'],
        ].map(([num, name]) => (
          <div
            key={num}
            className="rounded-xl border border-white/[0.05] bg-white/[0.018] p-3.5"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[9px] font-bold text-neutral-600">
                {num}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            </div>

            <p className="text-xs font-medium text-neutral-300">
              {name}
            </p>

            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 rounded-full shimmer-bg" />
              <div className="h-1.5 rounded-full shimmer-bg w-4/5" />
              <div className="h-1.5 rounded-full shimmer-bg w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}