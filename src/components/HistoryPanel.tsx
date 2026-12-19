import { useEffect, useState } from 'react'
import { History, ChevronRight, Loader2, Clock, Stethoscope, Pill, FileSearch, Brain } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { QueryRecord, AgentRun, Recommendation } from '../lib/types'

const AGENT_ICONS: Record<string, React.ReactNode> = {
  clinical: <Stethoscope className="w-3.5 h-3.5" />,
  drug: <Pill className="w-3.5 h-3.5" />,
  literature: <FileSearch className="w-3.5 h-3.5" />,
  decision: <Brain className="w-3.5 h-3.5" />,
}

export default function HistoryPanel() {
  const [queries, setQueries] = useState<QueryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<{
    query: QueryRecord
    runs: AgentRun[]
    recommendation: Recommendation | null
  } | null>(null)

  useEffect(() => { loadQueries() }, [])

  const loadQueries = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('queries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)
    if (!error && data) setQueries(data as QueryRecord[])
    setLoading(false)
  }

  const selectQuery = async (q: QueryRecord) => {
    const [runsRes, recRes] = await Promise.all([
      supabase.from('agent_runs').select('*').eq('query_id', q.id).order('created_at', { ascending: true }),
      supabase.from('recommendations').select('*').eq('query_id', q.id).maybeSingle(),
    ])
    setSelected({
      query: q,
      runs: (runsRes.data as AgentRun[]) ?? [],
      recommendation: (recRes.data as Recommendation) ?? null,
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-5 h-5 text-primary-400 animate-spin" />
      </div>
    )
  }

  if (queries.length === 0) {
    return (
      <div className="glass rounded-2xl p-12 text-center">
        <History className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
        <p className="text-sm text-neutral-500">No queries yet. Submit a medical query on the Analyze tab to get started.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-lg font-semibold">Query History</h2>
        <p className="text-sm text-neutral-500 mt-0.5">Past analyses and their AI-generated recommendations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Query list */}
        <div className="lg:col-span-1 space-y-2">
          {queries.map((q) => (
            <button
              key={q.id}
              onClick={() => selectQuery(q)}
              className={`block w-full text-left p-3.5 rounded-xl border transition-all card-hover ${
                selected?.query.id === q.id
                  ? 'glass border-primary-500/30 bg-primary-500/5'
                  : 'glass-light border-neutral-800/40 hover:border-neutral-700'
              }`}
            >
              <p className="text-sm text-neutral-200 line-clamp-2 leading-snug">{q.query_text}</p>
              <div className="flex items-center gap-2 mt-2.5">
                <span className="text-[10px] text-neutral-500 px-1.5 py-0.5 rounded bg-neutral-800/50 uppercase tracking-wide">
                  {q.query_type}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase ${
                  q.status === 'completed' ? 'text-accent-400 bg-accent-500/10' : 'text-amber-400 bg-amber-500/10'
                }`}>
                  {q.status}
                </span>
                <span className="text-[10px] text-neutral-600 ml-auto flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {new Date(q.created_at).toLocaleDateString()}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Detail view */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="space-y-4 slide-up">
              <div className="glass rounded-2xl p-5">
                <span className="text-[11px] text-neutral-500 uppercase tracking-wide">Query</span>
                <p className="text-sm text-neutral-100 mt-1.5 leading-relaxed">{selected.query.query_text}</p>
              </div>

              {selected.recommendation && (
                <div className="glass rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold">Recommendation</h3>
                    <span className="text-sm font-bold text-accent-400">
                      {Math.round(Number(selected.recommendation.confidence_score))}%
                    </span>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <span className="text-[11px] text-neutral-500 uppercase tracking-wide">Diagnosis</span>
                      <p className="text-sm text-neutral-200 mt-1">{selected.recommendation.diagnosis}</p>
                    </div>
                    {Array.isArray(selected.recommendation.recommended_drugs) && selected.recommendation.recommended_drugs.length > 0 && (
                      <div>
                        <span className="text-[11px] text-neutral-500 uppercase tracking-wide">Recommended Drugs</span>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {selected.recommendation.recommended_drugs.map((d: any, i: number) => (
                            <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-accent-500/10 text-accent-300 border border-accent-500/20">
                              {d.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-[11px] text-neutral-500 uppercase tracking-wide">Clinical Insights</span>
                      <p className="text-sm text-neutral-300 mt-1 leading-relaxed">{selected.recommendation.clinical_insights}</p>
                    </div>
                    <div>
                      <span className="text-[11px] text-neutral-500 uppercase tracking-wide">Literature Summary</span>
                      <p className="text-sm text-neutral-300 mt-1 leading-relaxed">{selected.recommendation.literature_summary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Agent runs */}
              <div className="glass rounded-2xl p-5">
                <h3 className="text-sm font-semibold mb-3">Agent Activity</h3>
                <div className="space-y-2">
                  {selected.runs.map((run) => (
                    <div key={run.id} className="glass-light rounded-lg p-3 flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-neutral-800/50 flex items-center justify-center text-neutral-400">
                        {AGENT_ICONS[run.agent_role] ?? <Brain className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-neutral-200">{run.agent_name}</span>
                        {run.output_text && (
                          <pre className="text-xs text-neutral-500 mt-1 whitespace-pre-wrap font-mono max-h-24 overflow-y-auto leading-relaxed">
                            {run.output_text.slice(0, 300)}{run.output_text.length > 300 ? '...' : ''}
                          </pre>
                        )}
                      </div>
                      <span className="text-[11px] text-neutral-600 flex-shrink-0">{run.tokens_used} tok</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass rounded-2xl p-12 text-center h-full flex items-center justify-center min-h-[300px]">
              <div>
                <ChevronRight className="w-8 h-8 text-neutral-700 mx-auto mb-2" />
                <p className="text-sm text-neutral-500">Select a query to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
