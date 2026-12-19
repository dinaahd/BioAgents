export type Article = {
  pmid: string
  title: string
  abstract: string
  journal: string
  year: string
  url: string
}

export type SafetyReaction = {
  term: string
  count: number
}

export type SafetyResult = {
  drug: string
  reportCount: number
  reactions: SafetyReaction[]
  signal: 'Low' | 'Moderate' | 'High' | 'Unknown'
  source?: 'FAERS' | 'Unknown'
  period?: string
  interpretation?: string
}

export type DrugCandidate = {
  name: string
  paperHits: number
  pmids: string[]
  safety?: SafetyResult
  researchPriority?: number
}

/*
|--------------------------------------------------------------------------
| DrugRecord
|--------------------------------------------------------------------------
*/

export type DrugRecord = {
  id: string
  name: string

  generic_name: string | null

  drug_class: string | null
  category: string | null

  mechanism_of_action: string | null
  mechanism?: string | null

  indications: string | null
  side_effects: string | null

  description?: string | null

  literature_score?: number
  safety_score?: number
  final_score?: number

  safety_signal?: string
  safetySignal?: string

  reportCount?: number
  report_count?: number

  paperHits?: number
  paper_hits?: number

  pmids?: string[]

  researchPriority?: number
  research_priority?: number

  adverse_events?: SafetyReaction[]
  adverseEvents?: SafetyReaction[]
}

/*
|--------------------------------------------------------------------------
| LiteratureRecord
|--------------------------------------------------------------------------
*/

export type LiteratureRecord = {
  id: string

  pmid: string

  title: string

  abstract?: string

  summary: string

  authors: string

  journal?: string

  publication_year: string

  year?: string

  url?: string

  keywords: string
}

/*
|--------------------------------------------------------------------------
| Recommendation Drug
|--------------------------------------------------------------------------
*/

export type RecommendationDrug = {
  name: string
    classification?:
    | 'established_medicine'
    | 'investigational_candidate'
    | 'research_compound'
  evidenceQuotes?: string[]
  generic_name?: string

  drug_class?: string
  category?: string

  mechanism_of_action?: string
  mechanism?: string

  description?: string

  final_score?: number
  literature_score?: number
  safety_score?: number

  confidence?: number

  safety_signal?: string
  safetySignal?: string

  reportCount?: number
  report_count?: number

  paperHits?: number
  paper_hits?: number

  pmids?: string[]

  researchPriority?: number
  research_priority?: number

  adverse_events?: SafetyReaction[]
  adverseEvents?: SafetyReaction[]
}

/*
|--------------------------------------------------------------------------
| Recommendation
|--------------------------------------------------------------------------
*/

export type Recommendation = {
  diagnosis?: string
  evidenceQuotes?: string[]
  clinical_insights: string

  recommended_drugs: RecommendationDrug[]

  drugs?: RecommendationDrug[]

  literature_summary: string
  literature_papers?: Article[]
  explanation: string

  disclaimer?: string

  confidence_score: number

  faers?: SafetyResult[]
}

/*
|--------------------------------------------------------------------------
| AgentRun
|--------------------------------------------------------------------------
|
| These fields are required because the existing UI directly indexes them.
|
*/

export type AgentRun = {
  id: string

  agent: string

  agent_name: string

  agent_role: string

  step: number

  status: string

  description: string

  output?: any

  output_text: string

  tokens_used: number
}

/*
|--------------------------------------------------------------------------
| OrchestratorResponse
|--------------------------------------------------------------------------
*/

export type OrchestratorResponse = {
  success?: boolean

  query?: string

  query_type: string

  agent_runs: AgentRun[]

  recommendation: Recommendation

  literature?: {
    source: string
    count: number
    papers: Article[]
  }

  candidates?: DrugCandidate[]

  safety?: SafetyResult[]

  summary?: {
    papersAnalyzed: number
    candidatesFound: number
    safetyChecks: number
    disclaimer: string
  }
}

/*
|--------------------------------------------------------------------------
| AnalysisResult
|--------------------------------------------------------------------------
*/

export type AnalysisResult = {
  success: boolean

  query: string

  possibleDiagnosis?: string

  agents: AgentRun[]

  literature: {
    source: string
    count: number
    papers: Article[]
  }

  candidates: DrugCandidate[]

  summary: {
    papersAnalyzed: number
    candidatesFound: number
    safetyChecks: number
    disclaimer: string
  }
}

/*
|--------------------------------------------------------------------------
| QueryRecord
|--------------------------------------------------------------------------
*/

export type QueryRecord = {
  id: string

  query_text: string

  created_at: string

  query_type: string

  status?: string

  recommendation?: Recommendation

  agent_runs?: AgentRun[]

  agents?: AgentRun[]

  response?: OrchestratorResponse
}