import { useState } from 'react'
import { Send, Loader2, Lightbulb } from 'lucide-react'
import type { OrchestratorResponse } from '../lib/types'
import { edgeFunctionUrl } from '../lib/supabase'

const EXAMPLE_QUERIES = [
  { text: 'Find research evidence and candidate drugs for Type 2 Diabetes', tag: 'Research' },
  { text: 'Find literature and safety signals for metformin in Type 2 Diabetes', tag: 'Safety' },
  { text: 'Find research evidence on statins for cardiovascular disease prevention', tag: 'Cardiology' },
  { text: 'Research GLP-1 drugs for diabetes and summarize safety signals', tag: 'GLP-1' },
  { text: 'Find studies on empagliflozin and adverse-event signals', tag: 'SGLT2' },
]

export default function QueryInput({
  onResult, onError, loading, setLoading,
}: {
  onResult: (data: OrchestratorResponse) => void
  onError: (msg: string) => void
  loading: boolean
  setLoading: (v: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)

  const submit = async (text?: string) => {
    const q = (text ?? query).trim()
    if (!q || loading) return

    setLoading(true)
    onError('')
    try {
      let response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      })

      // Local/Supabase fallback if the Vercel API route is not available.
      if (response.status === 404) {
        response = await fetch(edgeFunctionUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q }),
        })
      }
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}))
        throw new Error(errBody.error || `Request failed (${response.status})`)
      }
      const data = await response.json()
      if (data.error) throw new Error(data.error)
      onResult(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process query'
      onError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Input card */}
      <div className={`glass rounded-2xl p-5 transition-all ${focused ? 'border-primary-500/40 glow-primary' : ''}`}>
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
          }}
          placeholder="Ask a biomedical research question — disease, drug, treatment, or safety..."
          rows={3}
          disabled={loading}
          className="w-full bg-transparent border-0 text-base text-neutral-100 placeholder-neutral-600 focus:outline-none resize-none leading-relaxed"
        />
        <div className="flex items-center justify-between pt-3 border-t border-neutral-800/50">
          <span className="text-xs text-neutral-600">
            {query.length > 0 ? `${query.length} chars` : 'Enter a medical query to begin'}
          </span>
          <button
            onClick={() => submit()}
            disabled={loading || !query.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:bg-neutral-800 disabled:text-neutral-600 disabled:cursor-not-allowed text-white text-sm font-medium transition-all shadow-lg shadow-primary-600/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Analyze
              </>
            )}
          </button>
        </div>
      </div>

      {/* Example queries */}
      <div>
        <div className="flex items-center gap-1.5 mb-2.5 px-1">
          <Lightbulb className="w-3.5 h-3.5 text-amber-400/70" />
          <span className="text-xs text-neutral-500">Try one of these examples</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUERIES.map((ex, i) => (
            <button
              key={i}
              onClick={() => { setQuery(ex.text); submit(ex.text) }}
              disabled={loading}
              className="group flex items-center gap-2 px-3.5 py-2 rounded-xl glass-light text-xs text-neutral-400 hover:text-neutral-200 hover:border-primary-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all card-hover"
            >
              <span className="text-[10px] text-primary-400/70 font-medium uppercase tracking-wide">{ex.tag}</span>
              <span className="text-neutral-600 group-hover:text-neutral-500">·</span>
              <span className="truncate max-w-[200px]">{ex.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
