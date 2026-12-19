import { useEffect, useState } from 'react'
import { Pill, FileSearch, Loader2, BookOpen, Microscope } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { DrugRecord, LiteratureRecord } from '../lib/types'

export default function KnowledgeBase() {
  const [drugs, setDrugs] = useState<DrugRecord[]>([])
  const [literature, setLiterature] = useState<LiteratureRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'drugs' | 'literature'>('drugs')
  const [search, setSearch] = useState('')

  useEffect(() => {
    (async () => {
      const [d, l] = await Promise.all([
        supabase.from('drugs').select('*').order('name'),
        supabase.from('literature').select('*').order('publication_year', { ascending: false }),
      ])
      if (d.data) setDrugs(d.data as DrugRecord[])
      if (l.data) setLiterature(l.data as LiteratureRecord[])
      setLoading(false)
    })()
  }, [])

  const filteredDrugs = drugs.filter(d => {
    const s = search.toLowerCase()
    return d.name.toLowerCase().includes(s) || (d.generic_name ?? '').toLowerCase().includes(s) || (d.drug_class ?? '').toLowerCase().includes(s)
  })

  const filteredLit = literature.filter(p => {
    const s = search.toLowerCase()
    return p.title.toLowerCase().includes(s) || (p.authors ?? '').toLowerCase().includes(s) || (p.keywords ?? '').toLowerCase().includes(s)
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-5 h-5 text-primary-400 animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-lg font-semibold">Knowledge Base</h2>
        <p className="text-sm text-neutral-500 mt-0.5">Drug database and biomedical literature the agents reason over</p>
      </div>

      {/* Tabs + search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="flex items-center gap-1.5">
          <TabButton active={tab === 'drugs'} onClick={() => setTab('drugs')} icon={<Pill className="w-4 h-4" />}>
            Drugs ({drugs.length})
          </TabButton>
          <TabButton active={tab === 'literature'} onClick={() => setTab('literature')} icon={<FileSearch className="w-4 h-4" />}>
            Literature ({literature.length})
          </TabButton>
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={tab === 'drugs' ? 'Search drugs by name or class...' : 'Search papers by title or keyword...'}
          className="flex-1 bg-neutral-900/50 border border-neutral-700/40 rounded-lg px-3.5 py-2 text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-primary-500/40 transition-all"
        />
      </div>

      {/* Drugs */}
      {tab === 'drugs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredDrugs.length === 0 ? (
            <p className="text-sm text-neutral-500 col-span-2 text-center py-8">No drugs match your search.</p>
          ) : (
            filteredDrugs.map((drug) => (
              <div key={drug.id} className="glass rounded-xl p-4 card-hover">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-accent-300">{drug.name}</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">{drug.generic_name}</p>
                  </div>
                  {drug.drug_class && (
                    <span className="text-[10px] text-neutral-400 px-2 py-0.5 rounded bg-neutral-800/50 whitespace-nowrap">
                      {drug.drug_class}
                    </span>
                  )}
                </div>
                <div className="space-y-2.5">
                  <InfoRow label="Mechanism" value={drug.mechanism_of_action} />
                  <InfoRow label="Indications" value={drug.indications} />
                  <InfoRow label="Side Effects" value={drug.side_effects} muted />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Literature */}
      {tab === 'literature' && (
        <div className="space-y-3">
          {filteredLit.length === 0 ? (
            <p className="text-sm text-neutral-500 text-center py-8">No papers match your search.</p>
          ) : (
            filteredLit.map((paper) => (
              <div key={paper.id} className="glass rounded-xl p-4 card-hover">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <BookOpen className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-amber-200 mb-1">{paper.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-neutral-500 mb-2.5">
                      <span>{paper.authors}</span>
                      <span>·</span>
                      <span>{paper.journal}</span>
                      <span>·</span>
                      <span>{paper.publication_year}</span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed mb-2">{paper.abstract}</p>
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {paper.keywords?.split(',').map((kw, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-neutral-800/50 text-neutral-400">
                          {kw.trim()}
                        </span>
                      ))}
                    </div>
                    <div className="pt-2.5 border-t border-neutral-800/40">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Microscope className="w-3 h-3 text-amber-400/60" />
                        <span className="text-[10px] text-neutral-500 uppercase tracking-wide">Key Finding</span>
                      </div>
                      <p className="text-xs text-neutral-300 leading-relaxed">{paper.summary}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

function TabButton({
  children, active, onClick, icon,
}: {
  children: React.ReactNode; active: boolean; onClick: () => void; icon: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
        active
          ? 'bg-primary-500/15 text-primary-300 border border-primary-500/30'
          : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

function InfoRow({ label, value, muted }: { label: string; value: string | null; muted?: boolean }) {
  return (
    <div>
      <span className="text-[10px] text-neutral-500 uppercase tracking-wide">{label}</span>
      <p className={`text-xs leading-relaxed mt-0.5 ${muted ? 'text-neutral-400' : 'text-neutral-300'}`}>{value || '—'}</p>
    </div>
  )
}
