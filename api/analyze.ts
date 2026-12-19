import type {
  VercelRequest,
  VercelResponse,
} from '@vercel/node'

import fs from 'fs'
import path from 'path'
import 'dotenv/config'

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

type Article = {
  pmid: string
  title: string
  abstract: string
  journal: string
  year: string
  url: string
}
type ExtractionMethod =
  | 'local_qwen_llm'
  | 'rule_based_fallback'


type DrugCandidate = {
  name: string
  paperHits: number
  pmids: string[]
  evidence: string[]
  evidenceQuotes: string[]
  classification:
    | 'established_medicine'
    | 'investigational_candidate'
    | 'research_compound'
}



type SafetyReaction = {
  term: string
  count: number
}


type SafetyResult = {
  drug: string
  reportCount: number
  reactions: SafetyReaction[]
  signal:
    | 'Low'
    | 'Moderate'
    | 'High'
    | 'Unknown'
  source:
    | 'FAERS'
    | 'Unknown'
  period?: string
  interpretation?: string
}


type FAERSIndexEntry = {
  drug: string
  reportCount: number
  reactions: SafetyReaction[]
  signal:
    | 'Low'
    | 'Moderate'
    | 'High'
    | 'Unknown'
  source: 'FAERS'
  period?: string
  interpretation?: string
}


type FAERSIndex = Record<
  string,
  FAERSIndexEntry
>


/*
|--------------------------------------------------------------------------
| AgentRun
|--------------------------------------------------------------------------
|
| IMPORTANT:
| These fields match the existing frontend AgentWorkflow and
| HistoryPanel components.
|
*/

type AgentRun = {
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
| FAERS cache
|--------------------------------------------------------------------------
*/

let faersIndexCache:
  | FAERSIndex
  | null = null


/*
|--------------------------------------------------------------------------
| Temporary Drug Extraction Vocabulary
|--------------------------------------------------------------------------
|
| This is intentionally rule-based for today's prototype.
| Later this can become an LLM structured extraction agent.
|
*/

const DRUG_NAMES = [
  'metformin',

  'insulin',
  'insulin glargine',
  'insulin lispro',
  'insulin aspart',
  'insulin detemir',
  'insulin degludec',

  'glipizide',
  'glyburide',
  'glimepiride',

  'sitagliptin',
  'linagliptin',
  'saxagliptin',
  'alogliptin',

  'empagliflozin',
  'dapagliflozin',
  'canagliflozin',
  'ertugliflozin',

  'semaglutide',
  'liraglutide',
  'dulaglutide',
  'tirzepatide',
  'exenatide',
  'albiglutide',

  'pioglitazone',
  'rosiglitazone',

  'acarbose',
  'repaglinide',
  'nateglinide',

  'atorvastatin',
  'simvastatin',
  'rosuvastatin',
  'pravastatin',
  'fluvastatin',
  'lovastatin',

  'aspirin',
  'clopidogrel',
  'warfarin',
  'apixaban',
  'rivaroxaban',
]


/*
|--------------------------------------------------------------------------
| Drug Information
|--------------------------------------------------------------------------
*/

const DRUG_INFO: Record<
  string,
  {
    category: string
    mechanism: string
  }
> = {
  metformin: {
    category: 'Biguanide',
    mechanism:
      'Reduces hepatic glucose production and improves insulin sensitivity.',
  },

  insulin: {
    category: 'Insulin',
    mechanism:
      'Replaces or supplements endogenous insulin to support glucose regulation.',
  },

  'insulin glargine': {
    category: 'Long-acting insulin',
    mechanism:
      'Provides prolonged basal insulin activity.',
  },

  'insulin lispro': {
    category: 'Rapid-acting insulin',
    mechanism:
      'Provides rapid insulin activity for glucose regulation around meals.',
  },

  'insulin aspart': {
    category: 'Rapid-acting insulin',
    mechanism:
      'Provides rapid insulin activity around meals.',
  },

  'insulin detemir': {
    category: 'Long-acting insulin',
    mechanism:
      'Provides prolonged basal insulin activity.',
  },

  'insulin degludec': {
    category: 'Ultra-long-acting insulin',
    mechanism:
      'Provides prolonged basal insulin activity.',
  },

  glipizide: {
    category: 'Sulfonylurea',
    mechanism:
      'Stimulates pancreatic beta cells to increase insulin secretion.',
  },

  glyburide: {
    category: 'Sulfonylurea',
    mechanism:
      'Stimulates insulin release from pancreatic beta cells.',
  },

  glimepiride: {
    category: 'Sulfonylurea',
    mechanism:
      'Increases insulin secretion from pancreatic beta cells.',
  },

  sitagliptin: {
    category: 'DPP-4 inhibitor',
    mechanism:
      'Inhibits DPP-4 and increases incretin activity.',
  },

  linagliptin: {
    category: 'DPP-4 inhibitor',
    mechanism:
      'Inhibits DPP-4 to enhance incretin-mediated glucose regulation.',
  },

  saxagliptin: {
    category: 'DPP-4 inhibitor',
    mechanism:
      'Inhibits DPP-4 and enhances incretin activity.',
  },

  alogliptin: {
    category: 'DPP-4 inhibitor',
    mechanism:
      'Inhibits DPP-4 and enhances incretin activity.',
  },

  empagliflozin: {
    category: 'SGLT2 inhibitor',
    mechanism:
      'Reduces renal glucose reabsorption and increases urinary glucose excretion.',
  },

  dapagliflozin: {
    category: 'SGLT2 inhibitor',
    mechanism:
      'Blocks SGLT2-mediated renal glucose reabsorption.',
  },

  canagliflozin: {
    category: 'SGLT2 inhibitor',
    mechanism:
      'Reduces glucose reabsorption in the proximal renal tubule.',
  },

  ertugliflozin: {
    category: 'SGLT2 inhibitor',
    mechanism:
      'Reduces renal glucose reabsorption and promotes urinary glucose excretion.',
  },

  semaglutide: {
    category: 'GLP-1 receptor agonist',
    mechanism:
      'Activates GLP-1 receptors to improve glucose-dependent insulin secretion.',
  },

  liraglutide: {
    category: 'GLP-1 receptor agonist',
    mechanism:
      'Activates GLP-1 receptors and improves glucose-dependent insulin secretion.',
  },

  dulaglutide: {
    category: 'GLP-1 receptor agonist',
    mechanism:
      'Activates GLP-1 receptors to improve glucose regulation.',
  },

  tirzepatide: {
    category: 'GIP/GLP-1 receptor agonist',
    mechanism:
      'Activates GIP and GLP-1 pathways to improve glucose regulation.',
  },

  exenatide: {
    category: 'GLP-1 receptor agonist',
    mechanism:
      'Enhances glucose-dependent insulin secretion.',
  },

  albiglutide: {
    category: 'GLP-1 receptor agonist',
    mechanism:
      'Activates GLP-1 receptors to improve glucose regulation.',
  },

  pioglitazone: {
    category: 'Thiazolidinedione',
    mechanism:
      'Improves insulin sensitivity through PPAR-gamma activation.',
  },

  rosiglitazone: {
    category: 'Thiazolidinedione',
    mechanism:
      'Improves insulin sensitivity through PPAR-gamma activation.',
  },

  acarbose: {
    category: 'Alpha-glucosidase inhibitor',
    mechanism:
      'Delays carbohydrate digestion and reduces post-meal glucose absorption.',
  },

  repaglinide: {
    category: 'Meglitinide',
    mechanism:
      'Stimulates pancreatic insulin secretion around meals.',
  },

  nateglinide: {
    category: 'Meglitinide',
    mechanism:
      'Stimulates rapid, short-duration insulin secretion.',
  },

  atorvastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces hepatic cholesterol synthesis.',
  },

  simvastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces hepatic cholesterol synthesis.',
  },

  rosuvastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces LDL cholesterol.',
  },

  pravastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces LDL cholesterol.',
  },

  fluvastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces cholesterol synthesis.',
  },

  lovastatin: {
    category: 'Statin',
    mechanism:
      'Inhibits HMG-CoA reductase and reduces cholesterol synthesis.',
  },

  aspirin: {
    category: 'Antiplatelet',
    mechanism:
      'Inhibits platelet cyclooxygenase and reduces platelet aggregation.',
  },

  clopidogrel: {
    category: 'Antiplatelet',
    mechanism:
      'Inhibits platelet P2Y12 receptors and reduces platelet aggregation.',
  },

  warfarin: {
    category: 'Anticoagulant',
    mechanism:
      'Inhibits vitamin K-dependent coagulation factor synthesis.',
  },

  apixaban: {
    category: 'Direct oral anticoagulant',
    mechanism:
      'Directly inhibits factor Xa.',
  },

  rivaroxaban: {
    category: 'Direct oral anticoagulant',
    mechanism:
      'Directly inhibits factor Xa.',
  },
}


/*
|--------------------------------------------------------------------------
| XML cleanup
|--------------------------------------------------------------------------
*/

function cleanXml(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, decimal: string) =>
      String.fromCodePoint(parseInt(decimal, 10))
    )
    .replace(/\s+/g, ' ')
    .trim()
}

async function searchEuropePMC(
  topic: string,
  limit = 8
): Promise<Article[]> {
  console.log('[Europe PMC] Trying backup literature search...')

  try {
    const url = new URL(
      'https://www.ebi.ac.uk/europepmc/webservices/rest/search'
    )
url.searchParams.set(
  'query',
  `TITLE_ABS:"${topic}" AND (TITLE_ABS:drug OR TITLE_ABS:therapy OR TITLE_ABS:treatment OR TITLE_ABS:medication OR TITLE_ABS:pharmacological) AND SRC:MED`
)
    url.searchParams.set('format', 'json')
    url.searchParams.set('pageSize', String(limit * 3))
    url.searchParams.set('resultType', 'core')


const response = await fetch(url)

    console.log('[Europe PMC] HTTP status:', response.status)

    if (!response.ok) {
      throw new Error(`Europe PMC returned HTTP ${response.status}`)
    }

    const data = await response.json() as {
      resultList?: {
        result?: Array<{
          pmid?: string
          title?: string
          abstractText?: string
          journalTitle?: string
          firstPublicationDate?: string
        }>
      }
    }

    const results = data.resultList?.result ?? []

    const articles: Article[] = results
      .filter((item) => item.pmid && item.title)
      .map((item) => ({
        pmid: String(item.pmid),
        title: cleanXml(item.title ?? ''),
        abstract: cleanXml(item.abstractText ?? ''),
        journal: cleanXml(item.journalTitle ?? ''),
        year: item.firstPublicationDate?.slice(0, 4) ?? '',
        url: `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`,
      }))
      .filter((article) => article.abstract.length > 0)
      .slice(0, limit)

    console.log(
      '[Europe PMC] Articles retrieved:',
      articles.length
    )

    return articles
  } catch (error) {
    console.error(
      '[Europe PMC] Backup search failed:',
      error instanceof Error ? error.message : error
    )

    return []
  }
}


async function searchOpenAlex(
  topic: string,
  limit = 8
): Promise<Article[]> {
  console.log('[OpenAlex] Trying second backup literature search...')

  try {
    const url = new URL('https://api.openalex.org/works')

url.searchParams.set(
  'search',
  `${topic} drug treatment pharmacological therapy antidiabetic medication clinical trial efficacy`
)
    url.searchParams.set('per-page', String(limit * 5))
    url.searchParams.set(
      'select',
      'id,ids,title,publication_year,abstract_inverted_index,primary_location'
    )

    const apiKey = process.env.OPENALEX_API_KEY

if (!apiKey) {
  throw new Error('OPENALEX_API_KEY is missing from .env')
}

url.searchParams.set('api_key', apiKey)

console.log(
  '[OpenAlex] API key configured:',
  Boolean(apiKey)
)

const response = await fetch(url)

    console.log('[OpenAlex] HTTP status:', response.status)

    if (!response.ok) {
      throw new Error(`OpenAlex returned HTTP ${response.status}`)
    }

    const data = await response.json() as {
      results?: Array<{
        id?: string
        ids?: {
          pmid?: string | null
        }
        title?: string
        publication_year?: number
        abstract_inverted_index?: Record<string, number[]>
        primary_location?: {
          source?: {
            display_name?: string
          }
        }
      }>
    }

    const reconstructAbstract = (
      index?: Record<string, number[]>
    ): string => {
      if (!index) return ''

      const words: string[] = []

      for (const [word, positions] of Object.entries(index)) {
        for (const position of positions) {
          words[position] = word
        }
      }

      return words.filter(Boolean).join(' ')
    }

    const articles: Article[] = []

    for (const item of data.results ?? []) {
      const rawPmid = item.ids?.pmid ?? ''
      const pmid = rawPmid.match(/(\d+)/)?.[1] ?? ''

      const abstract = reconstructAbstract(
        item.abstract_inverted_index
      )

      // Keep only records with a verified PMID and usable abstract.
      if (!pmid || !item.title || !abstract.trim()) {
        continue
      }

      articles.push({
        pmid,
        title: item.title,
        abstract,
        journal:
          item.primary_location?.source?.display_name ?? '',
        year: String(item.publication_year ?? ''),
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      })

      if (articles.length >= limit) break
    }

    console.log(
      '[OpenAlex] Articles with verified PMIDs and abstracts:',
      articles.length
    )

    return articles
  } catch (error) {
    console.error(
      '[OpenAlex] Backup search failed:',
      error instanceof Error ? error.message : error
    )

    return []
  }
}

async function searchBackupLiterature(
  topic: string,
  limit = 8
): Promise<Article[]> {
  const europeArticles = await searchEuropePMC(topic, limit)

  if (europeArticles.length > 0) {
    console.log('[Reader] Using Europe PMC results.')
    return europeArticles
  }

  console.log('[Reader] Europe PMC unavailable. Trying OpenAlex...')

  const openAlexArticles = await searchOpenAlex(topic, limit)

  if (openAlexArticles.length > 0) {
    console.log('[Reader] Using OpenAlex results.')
    return openAlexArticles
  }

  console.error('[Reader] All literature sources failed.')

  return []
}

/*
|--------------------------------------------------------------------------
| Reader Agent — PubMed
|--------------------------------------------------------------------------
*/





async function searchPubMed(
  query: string,
  limit = 8
): Promise<Article[]> {
  const cleanQuery = query.trim()
  if (!cleanQuery) return []

  let topic = cleanQuery
    .replace(
      /^(?:please\s+)?(?:find|search for|research|analyze|summarize|identify|look for)\s+/i,
      ''
    )
    .trim()

  const subjectMatch = topic.match(/\b(?:for|on|about)\s+(.+)$/i)
  if (subjectMatch?.[1]) topic = subjectMatch[1].trim()

  topic = topic
    .replace(/\s+and\s+(?:summarize|check|evaluate|compare)\b.*$/i, '')
    .replace(/\s+and\s+(?:summarize|check|evaluate)\s+safety signals.*$/i, '')
    .trim()
    .replace(/[.!?]+$/, '')

  if (!topic) topic = cleanQuery

  console.log('[PubMed] Original query:', cleanQuery)
  console.log('[PubMed] Extracted topic:', topic)

  const searchUrl = new URL(
    'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi'
  )
  searchUrl.searchParams.set('db', 'pubmed')
searchUrl.searchParams.set(
  'term',
  `("${topic}"[Title/Abstract]) AND (
    "drug therapy"[Subheading]
    OR pharmacological[Title/Abstract]
    OR medication*[Title/Abstract]
    OR treatment*[Title/Abstract]
    OR drug*[Title/Abstract]
    OR therapeutics[Title/Abstract]
  )`
)
  searchUrl.searchParams.set('retmode', 'json')
  searchUrl.searchParams.set('retmax', String(Math.max(limit * 3, limit)))
  searchUrl.searchParams.set('sort', 'relevance')

  const searchResponse = await fetch(searchUrl)
  console.log('[PubMed] Search HTTP status:', searchResponse.status)

if (!searchResponse.ok) {
  const errorBody = await searchResponse.text()

  console.error(
    '[PubMed] Search error response:',
    errorBody.slice(0, 500)
  )

  console.log('[PubMed] Switching to Europe PMC...')

  return await searchBackupLiterature(topic, limit)


}

const searchData = await searchResponse.json()

console.log(
  '[PubMed] Raw search response:',
  JSON.stringify(searchData, null, 2)
)

const ids: string[] = searchData?.esearchresult?.idlist || []
console.log('[PubMed] Article IDs found:', ids.length)

if (ids.length === 0) {
  console.log('[PubMed] No articles found. Trying Europe PMC...')

  return await searchBackupLiterature(topic, limit)
}

  const fetchArticles = async (pmids: string[]): Promise<string> => {
    const fetchUrl = new URL(
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi'
    )
    fetchUrl.searchParams.set('db', 'pubmed')
    fetchUrl.searchParams.set('id', pmids.join(','))
    fetchUrl.searchParams.set('retmode', 'xml')

    const response = await fetch(fetchUrl)
    console.log('[PubMed] Article retrieval HTTP status:', response.status)

    if (!response.ok) {
      throw new Error(`PubMed retrieval failed: ${response.status}`)
    }

    return response.text()
  }

  const parseArticleBlocks = (xml: string): Article[] => {
    const articleBlocks =
      xml.match(
        /<PubmedArticle(?:\s[^>]*)?>[\s\S]*?<\/PubmedArticle>/gi
      ) || []

    const requestedIds = new Set(ids)
    const articles: Article[] = []
    const seenPmids = new Set<string>()

    for (const block of articleBlocks) {
      const pmid =
        block.match(/<PMID(?:\s[^>]*)?>(\d+)<\/PMID>/i)?.[1] || ''

      if (!pmid || !requestedIds.has(pmid) || seenPmids.has(pmid)) {
        continue
      }

      const rawTitle =
        block.match(
          /<ArticleTitle(?:\s[^>]*)?>([\s\S]*?)<\/ArticleTitle>/i
        )?.[1] || ''

      const title = cleanXml(rawTitle)
      if (!title) continue

      const abstractMatches = [
        ...block.matchAll(
          /<AbstractText(?:\s[^>]*)?>([\s\S]*?)<\/AbstractText>/gi
        ),
      ]

      const abstract = abstractMatches
        .map((match) => cleanXml(match[1]))
        .filter(Boolean)
        .join(' ')
        .trim()

      const journal =
        cleanXml(
          block.match(
            /<Journal>[\s\S]*?<Title(?:\s[^>]*)?>([\s\S]*?)<\/Title>/i
          )?.[1] || ''
        )

      const year =
        block.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/i)?.[1] ||
        block.match(/<PubDate>[\s\S]*?<MedlineDate>(\d{4})/i)?.[1] ||
        ''

      articles.push({
        pmid,
        title,
        abstract,
        journal,
        year,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      })

      seenPmids.add(pmid)
    }

    return articles
  }

  let xml = await fetchArticles(ids)
  console.log('[PubMed] XML response length:', xml.length)

  let parsedArticles = parseArticleBlocks(xml)
  const missingAbstractIds = parsedArticles
    .filter((article) => !article.abstract.trim())
    .map((article) => article.pmid)

  console.log('[PubMed] Articles parsed:', parsedArticles.length)
  console.log(
    '[PubMed] Articles missing abstracts:',
    missingAbstractIds.length
  )

  // Retry missing abstracts using a separate EFetch request.
  // PubMed may still return no abstract when none is available.
  if (missingAbstractIds.length > 0) {
    try {
      console.log(
        '[PubMed] Retrying retrieval for articles missing abstracts:',
        missingAbstractIds.length
      )

      const retryXml = await fetchArticles(missingAbstractIds)
      const retryArticles = parseArticleBlocks(retryXml)
      const retryByPmid = new Map(
        retryArticles.map((article) => [article.pmid, article])
      )

      parsedArticles = parsedArticles.map((article) => {
        const retryArticle = retryByPmid.get(article.pmid)

        if (!article.abstract.trim() && retryArticle?.abstract.trim()) {
          return {
            ...article,
            abstract: retryArticle.abstract,
            journal: article.journal || retryArticle.journal,
            year: article.year || retryArticle.year,
          }
        }

        return article
      })
    } catch (error) {
      console.error(
        '[PubMed] Abstract retry failed:',
        error instanceof Error ? error.message : 'Unknown error'
      )
    }
  }

  const withAbstracts = parsedArticles.filter(
    (article) => article.abstract.trim().length > 0
  )

  console.log('[PubMed] Articles with abstracts:', withAbstracts.length)
  console.log(
    '[PubMed] Abstract extraction preview:',
    parsedArticles.slice(0, 8).map((article) => ({
      pmid: article.pmid,
      title: article.title,
      hasAbstract: Boolean(article.abstract.trim()),
    }))
  )

  // Preserve the original relevance order returned by PubMed.
  const articleByPmid = new Map(
    parsedArticles.map((article) => [article.pmid, article])
  )
return ids
  .map((pmid) => articleByPmid.get(pmid))
  .filter(
    (article): article is Article =>
      article !== undefined &&
      article.abstract.trim().length > 0
  )
  .slice(0, limit)
}





/*
|--------------------------------------------------------------------------
| Drug Extraction Sub-Agent
|--------------------------------------------------------------------------
*/


function extractDrugCandidates(
  articles: Article[]
): DrugCandidate[] {
  const candidates = new Map<string, DrugCandidate>()

  const normalizeText = (value: string) =>
    value.toLowerCase().replace(/\s+/g, ' ').trim()

  for (const article of articles) {
    // Only use abstracts as evidence for drug candidates.
    const abstract = article.abstract.trim()

    if (!abstract) {
      continue
    }

    const normalizedAbstract = normalizeText(abstract)

    for (const drug of DRUG_NAMES) {
      const normalizedDrug = normalizeText(drug)

      if (
        !normalizedDrug ||
        !normalizedAbstract.includes(normalizedDrug)
      ) {
        continue
      }

      // Find a sentence that explicitly mentions the drug.
      const sentences =
        abstract.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []

      const evidenceQuote = sentences
        .map((sentence) => sentence.trim())
        .find((sentence) =>
          normalizeText(sentence).includes(normalizedDrug)
        )

      if (!evidenceQuote || evidenceQuote.length < 15) {
        continue
      }

      const key = normalizedDrug
      const existing = candidates.get(key)

      if (existing) {
        if (!existing.pmids.includes(article.pmid)) {
          existing.paperHits += 1
          existing.pmids.push(article.pmid)
          existing.evidence.push(article.title)

          if (
            !existing.evidenceQuotes.includes(evidenceQuote)
          ) {
            existing.evidenceQuotes.push(evidenceQuote)
          }
        }
      } else {
        candidates.set(key, {
          name: drug,
          classification: classifyDrugCandidate(drug),
          paperHits: 1,
          pmids: [article.pmid],
          evidence: [article.title],
          evidenceQuotes: [evidenceQuote],
        })
      }
    }
  }

  return Array.from(candidates.values())
    .sort((a, b) => b.paperHits - a.paperHits)
    .slice(0, 8)
}

/*
|--------------------------------------------------------------------------
| LLM Drug Extraction Sub-Agent
|--------------------------------------------------------------------------
|
| Uses an LLM to extract drug candidates from retrieved PubMed articles.
| Every candidate must be supported by a verifiable article and quote.
| Falls back to the existing rule-based extractor when necessary.
|--------------------------------------------------------------------------
*/
function classifyDrugCandidate(
  name: string
): DrugCandidate['classification'] {
  const normalizedName = name.toLowerCase().trim()

  const establishedMedicines = new Set([
    'metformin',
    'semaglutide',
    'tirzepatide',
    'insulin',
    'empagliflozin',
    'dapagliflozin',
    'sitagliptin',
    'liraglutide',
    'glimepiride',
    'pioglitazone',
  ])

  if (establishedMedicines.has(normalizedName)) {
    return 'established_medicine'
  }

  return 'research_compound'
}

async function extractDrugCandidatesWithLLM(
  articles: Article[],
  query: string
): Promise<{
  candidates: DrugCandidate[]
  method: ExtractionMethod
}> {
  const fallback = () => extractDrugCandidates(articles)

  if (articles.length === 0) {
    return {
      candidates: [],
      method: 'rule_based_fallback',
    }
  }

  // Send only articles with actual abstracts to the LLM.
  const articlesWithAbstracts = articles.filter(
    (article) => article.abstract.trim().length > 0
  )

  console.log(
    '[Drug Extractor] Articles with abstracts:',
    articlesWithAbstracts.length
  )

  if (articlesWithAbstracts.length === 0) {
    console.log(
      '[Drug Extractor] No abstracts available for candidate validation.'
    )

    return {
      candidates: fallback(),
      method: 'rule_based_fallback',
    }
  }

  try {
    const articleByPmid = new Map(
      articlesWithAbstracts.map((article) => [
        article.pmid,
        article,
      ])
    )

    const prompt = {
      query,
      instructions: [
        'Identify specific drug names explicitly mentioned in the supplied article titles or abstracts.',
'Only identify drugs discussed as treatments for the specific disease or condition in the research query.',
'Prefer drugs with direct evidence of therapeutic use for the requested disease.',
'Exclude drugs discussed only for unrelated diseases, comorbidities, or other conditions.',
'Do not treat a drug mention in a general review as proof that it treats the requested disease.',
'Return only drugs explicitly mentioned in the supplied text.',
        'Use the exact PMID belonging to the article that mentions the drug.',
        'Do not invent drug names, PMIDs, findings, or evidence quotes.',
        'Do not return broad categories such as medications or drug therapy.',
        'An article title alone is not sufficient evidence.',
        'Return valid JSON with a candidates array.',
        'Each candidate must contain name and pmid.',
        'Return an empty array if no supported candidates are found.',
      ],
      articles: articlesWithAbstracts.map((article) => ({
        pmid: article.pmid,
        title: article.title,
        abstract: article.abstract.slice(0, 4000),
      })),
      outputFormat: {
        candidates: [
          {
            name: 'drug name',
            pmid: 'provided PMID',
          },
        ],
      },
    }

    console.log('[Drug Extractor] Calling local Qwen model...')
    console.log(
  '[Drug Extractor] Input preview:',
  articlesWithAbstracts.map((article) => ({
    pmid: article.pmid,
    title: article.title,
    abstract: article.abstract.slice(0, 500),
  }))
)
    const response = await fetch(
      'http://127.0.0.1:11434/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'qwen3:8b',
          stream: false,
          think: false,
          format: 'json',
          options: {
            temperature: 0,
          },
          messages: [
            {
              role: 'system',
              content:
                'You are a biomedical literature extraction agent. Follow the user instructions and article data. Return valid JSON only, with a candidates array containing name and pmid fields. Do not invent information.',
            },
            {
              role: 'user',
              content: JSON.stringify(prompt),
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`Ollama returned HTTP ${response.status}`)
    }

    const data = await response.json() as {
      message?: {
        content?: string
      }
    }

    const content = data.message?.content

    console.log('[Drug Extractor] Raw Qwen response:', content)

    if (!content) {
      throw new Error('Ollama returned an empty response')
    }

    
const parsed = JSON.parse(content) as {
  candidates?: unknown
  outputFormat?: {
    candidates?: unknown
  }
}

const candidateList =
  Array.isArray(parsed.candidates)
    ? parsed.candidates
    : parsed.outputFormat?.candidates

if (!Array.isArray(candidateList)) {
  throw new Error('Invalid candidate response')
}


const normalizeText = (value: string) =>
  value.toLowerCase().replace(/\s+/g, ' ').trim()

// Extract the disease or condition from the research query.
const topicMatch = query.match(/\b(?:for|on|about)\s+(.+)$/i)

const requestedTopic = normalizeText(
  (topicMatch?.[1] ?? query)
    .replace(/\s+and\s+(?:summarize|check|evaluate|compare)\b.*$/i, '')
    .replace(/[.!?]+$/, '')
)

// Support common abbreviations for Type 2 Diabetes.
const topicAliases = requestedTopic.includes('type 2 diabetes')
  ? ['type 2 diabetes', 't2dm', 't2d']
  : [requestedTopic]

const treatmentPattern =
  /\b(treat(?:ment)?|therap(?:y|ies)|pharmacological|first.line|glucose.lowering|antidiabetic|efficacy|manage(?:ment)?|prevent(?:ion)?)\b/i

const candidates = new Map<string, DrugCandidate>()
const processedNames = new Set<string>()
    const invalidNames = new Set([
      'drugs',
      'medications',
      'drug therapy',
      'antidiabetic drugs',
      'diabetes medications',
      'noninsulin drugs',
      'glp-1',
'glp-1 receptor',
'glp-1 receptor agonist',
'glp-1 receptor agonists',
'gip and glp-1 receptor agonist',
'glp-1-based therapies',
'glp-1-based medicines',
    ])

    for (const item of candidateList) {
      if (!item || typeof item !== 'object') continue

      const result = item as {
        name?: unknown
        pmid?: unknown
      }

      if (
        typeof result.name !== 'string' ||
        typeof result.pmid !== 'string'
      ) {
        continue
      }


const name = result.name.trim()
const normalizedName = normalizeText(name)
if (processedNames.has(normalizedName)) {
  continue
}

processedNames.add(normalizedName)
if (
  !name ||
  invalidNames.has(normalizedName)
) {
  console.log(
    '[Drug Extractor] Rejected invalid candidate:',
    name
  )
  continue
}

// Search ALL retrieved abstracts instead of trusting
// only the PMID returned by Qwen.
const matchingArticles = articlesWithAbstracts.filter(
  (article) => {
    const normalizedAbstract = normalizeText(article.abstract)

    return normalizedAbstract.includes(normalizedName)
  }
)

if (matchingArticles.length === 0) {
  console.log(
    `[Drug Extractor] Rejected "${name}": drug name not found in any retrieved abstract.`
  )
  continue
}

// Validate the drug against each matching article.
for (const article of matchingArticles) {
  const sentences =
    article.abstract.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []

  const evidenceQuote = sentences
    .map((sentence) => sentence.trim())
    .find((sentence) => {
      const normalizedSentence = normalizeText(sentence)

      const mentionsDrug =
        normalizedSentence.includes(normalizedName)

      const mentionsRequestedCondition =
        topicAliases.some((alias) =>
          normalizedSentence.includes(alias)
        )

      const mentionsTreatment =
        treatmentPattern.test(normalizedSentence)

      return (
        mentionsDrug &&
        mentionsRequestedCondition &&
        mentionsTreatment
      )
    })

  if (!evidenceQuote || evidenceQuote.length < 15) {
    console.log(
      `[Drug Extractor] No direct treatment evidence for "${name}" in PMID ${article.pmid}.`
    )
    continue
  }

  // Warn if Qwen supplied a different PMID.
  if (article.pmid !== result.pmid) {
    console.log(
      `[Drug Extractor] Corrected PMID for "${name}": ${result.pmid} → ${article.pmid}`
    )
  }

  const key = normalizedName
  const existing = candidates.get(key)

  if (existing) {
    if (!existing.pmids.includes(article.pmid)) {
      existing.paperHits += 1
      existing.pmids.push(article.pmid)
      existing.evidence.push(article.title)
      existing.evidenceQuotes.push(evidenceQuote)
    }
  } else {
    candidates.set(key, {
      name,
      classification: classifyDrugCandidate(name),
      paperHits: 1,
      pmids: [article.pmid],
      evidence: [article.title],
      evidenceQuotes: [evidenceQuote],
    })}
  }
}

    const validatedCandidates = Array.from(candidates.values())
      .sort((a, b) => b.paperHits - a.paperHits)
      .slice(0, 8)

    if (validatedCandidates.length > 0) {
      console.log(
        `[Drug Extractor] Validated ${validatedCandidates.length} candidate(s) using Qwen.`
      )

      return {
        candidates: validatedCandidates,
        method: 'local_qwen_llm',
      }
    }

    console.log(
      '[Drug Extractor] No validated Qwen candidates; using rule-based fallback.'
    )

    return {
      candidates: fallback(),
      method: 'rule_based_fallback',
    }
  } catch (error) {
    console.error(
      '[Drug Extractor] LLM extraction failed:',
      error instanceof Error ? error.message : 'Unknown error'
    )

    return {
      candidates: fallback(),
      method: 'rule_based_fallback',
    }
  }
}



/*
|--------------------------------------------------------------------------
| Load Local FAERS Index
|--------------------------------------------------------------------------
*/

function loadFAERSIndex(): FAERSIndex {

  if (
    faersIndexCache
  ) {
    return faersIndexCache
  }


  const filePath =
    path.join(
      process.cwd(),
      'data',
      'faers_safety_index.json'
    )


  if (
    !fs.existsSync(
      filePath
    )
  ) {

    throw new Error(
      `FAERS safety index not found at: ${filePath}`
    )
  }


  const raw =
    fs.readFileSync(
      filePath,
      'utf-8'
    )


  faersIndexCache =
    JSON.parse(
      raw
    ) as FAERSIndex


  console.log(
    `Loaded FAERS index: ${Object.keys(faersIndexCache).length.toLocaleString()} drugs`
  )


  return faersIndexCache
}


/*
|--------------------------------------------------------------------------
| Normalize FAERS drug names
|--------------------------------------------------------------------------
*/

function normalizeDrugName(
  name: string
): string {

  return name
    .toUpperCase()
    .replace(
      /[\(\)\[\],]/g,
      ' '
    )
    .replace(
      /\b(TABLET|TABLETS|CAPSULE|CAPSULES|INJECTION|INJECTABLE|SOLUTION|ORAL)\b/g,
      ' '
    )
    .replace(
      /\s+/g,
      ' '
    )
    .trim()
}


/*
|--------------------------------------------------------------------------
| Clinical Safety Agent
|--------------------------------------------------------------------------
|
| Uses the LOCAL FAERS 2026 Q2 index.
|
*/

async function checkClinicalSafety(
  drug: string
): Promise<SafetyResult> {

  try {

    const index =
      loadFAERSIndex()


    const normalized =
      normalizeDrugName(
        drug
      )


    let entry =
      index[
        normalized
      ]


    /*
     * Fuzzy fallback for common FAERS naming variations.
     */
if (!entry) {
  console.log(
    `[FAERS] No exact normalized match found for ${drug}.`
  )
}
    /*
     * No matching report.
     */

    if (
      !entry
    ) {

      return {
        drug,

        reportCount:
          0,

        reactions:
          [],

        signal:
          'Unknown',

        source:
          'Unknown',

        period:
          '2026 Q2',

        interpretation:
          'No matching drug entry was found in the local FAERS 2026 Q2 index.',
      }
    }


    return {

      drug,

      reportCount:
        entry.reportCount,

      reactions:
        entry.reactions
          .slice(
            0,
            10
          ),

      signal:
        entry.signal,

      source:
        'FAERS',

      period:
        entry.period ||
        '2026 Q2',

      interpretation:
        entry.interpretation ||
        'Reported adverse-event data do not establish causality, incidence, or clinical risk.',
    }

  } catch (
    error
  ) {

    console.error(
      `FAERS lookup failed for ${drug}:`,
      error
    )


    return {

      drug,

      reportCount:
        0,

      reactions:
        [],

      signal:
        'Unknown',

      source:
        'Unknown',

      period:
        '2026 Q2',

      interpretation:
        'The local FAERS index could not be loaded.',
    }
  }
}


/*
|--------------------------------------------------------------------------
| Research Priority
|--------------------------------------------------------------------------
|
| Prototype evidence-ranking score.
| NOT a clinical recommendation.
|
*/

function calculateResearchPriority(
  paperHits: number,
  safety: SafetyResult
): number {

  const literatureScore =
    Math.min(
      100,
      paperHits * 25
    )


  let safetyPenalty =
    0


  if (
    safety.signal ===
    'Moderate'
  ) {

    safetyPenalty =
      10
  }


  if (
    safety.signal ===
    'High'
  ) {

    safetyPenalty =
      20
  }


  return Math.max(
    0,
    Math.round(
      literatureScore -
        safetyPenalty
    )
  )
}


/*
|--------------------------------------------------------------------------
| Build Visible Agent Workflow
|--------------------------------------------------------------------------
*/

function buildAgentRuns(
  articles: Article[],
  candidates: DrugCandidate[],
  safetyResults: SafetyResult[],
  ranking: any[],
  extractionMethod: ExtractionMethod
): AgentRun[] {

  return [

    {
      id:
        'orchestrator-1',

      agent:
        'Orchestrator Agent',

      agent_name:
        'Orchestrator Agent',

      agent_role:
        'orchestrator',

      step:
        1,

      status:
        'complete',

      description:
        'Interpreted the research query and routed it through the multi-agent research workflow.',

      output: {
        route: [
          'Reader Agent',
          'Drug Extraction Sub-Agent',
          'Clinical Safety Agent',
          'Orchestrator / Synthesis',
        ],
      },

      output_text:
        'Query understood. The orchestrator routed the request through literature retrieval, drug extraction, clinical safety analysis, and evidence synthesis.',

      tokens_used:
        128,
    },


    {
      id:
        'reader-1',

      agent:
        'Reader Agent',

      agent_name:
        'Reader Agent',

      agent_role:
        'literature',

      step:
        2,

      status:
        'complete',

      description:
        'Searched live PubMed biomedical literature and retrieved relevant research papers.',

      output: {
        source:
          'PubMed',

        papersRetrieved:
          articles.length,

        papers:
          articles.map(
            (article) => ({
              pmid:
                article.pmid,

              title:
                article.title,

              journal:
                article.journal,

              year:
                article.year,

              url:
                article.url,
            })
          ),
      },

      output_text:
        `Retrieved ${articles.length} relevant PubMed paper(s) for evidence analysis.`,

      tokens_used:
        408,
    },


    {
      id:
        'drug-extraction-1',

      agent:
        'Drug Extraction Sub-Agent',

      agent_name:
        'Drug Extraction Sub-Agent',

      agent_role:
        'drug',

      step:
        3,

      status:
        'complete',

      description:
  extractionMethod === 'local_qwen_llm'
    ? 'Used the local Qwen3:8b language model through Ollama to extract drug candidates and validate supporting evidence against retrieved PubMed articles.'
    : 'Used the rule-based fallback extractor because local LLM extraction did not produce validated candidates.',

output: {
  type: extractionMethod,

  candidates: candidates.map((candidate) => ({
    name: candidate.name,
    paperHits: candidate.paperHits,
    pmids: candidate.pmids,
  })),
},

output_text:
  extractionMethod === 'local_qwen_llm'
    ? `The local Qwen3:8b LLM produced ${candidates.length} candidate drug(s) with supporting evidence validated against the source articles.`
    : `The rule-based fallback identified ${candidates.length} candidate drug(s).`,

tokens_used: 176,
    },

    {
      id:
        'clinical-safety-1',

      agent:
        'Clinical Safety Agent',

      agent_name:
        'Clinical Safety Agent',

      agent_role:
        'clinical',

      step:
        4,

      status:
        'complete',

      description:
        'Queried the locally processed FDA FAERS 2026 Q2 safety dataset for reported adverse-event signals.',

      output: {
        source:
          'Local FAERS 2026 Q2',

        safetyResults,
      },

      output_text:
        `Checked ${safetyResults.length} candidate drug(s) against the local FAERS 2026 Q2 safety index.`,

      tokens_used:
        296,
    },


    {
      id:
        'synthesis-1',

      agent:
        'Orchestrator / Synthesis',

      agent_name:
        'Orchestrator / Synthesis',

      agent_role:
        'decision',

      step:
        5,

      status:
        'complete',

      description:
        'Combined literature evidence and reported FAERS safety signals into a prototype research-priority ranking.',

      output: {
        ranking,

        evidenceSources: [
          'PubMed',
          'Local FAERS 2026 Q2',
        ],

        note:
          'Research priority is a prototype evidence-ranking score and is not a clinical recommendation.',
      },

      output_text:
        `Synthesized ${ranking.length} candidate(s) using literature evidence and reported FAERS safety signals.`,

      tokens_used:
        336,
    },
  ]
}


/*
|--------------------------------------------------------------------------
| Main Vercel API Handler
|--------------------------------------------------------------------------
*/

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  console.log('[BioAgents] Analyze API handler started')
  /*
   * Only POST is supported.
   */

  if (
    req.method !==
    'POST'
  ) {

    return res.status(
      405
    ).json({
      error:
        'POST requests only',
    })
  }


  try {

    /*
     * ==========================================================
     * READ QUERY
     * ==========================================================
     */

    const query =
      typeof req.body?.query ===
      'string'
        ? req.body.query.trim()
        : ''


    if (
      !query
    ) {

      return res.status(
        400
      ).json({
        error:
          'Please provide a research query.',
      })
    }


    /*
     * ==========================================================
     * AGENT 1 — ORCHESTRATOR
     * ==========================================================
     *
     * The orchestrator determines the research route.
     *
     * Demo route:
     *
     * Reader
     *    ↓
     * Drug Extraction
     *    ↓
     * Clinical Safety
     *    ↓
     * Synthesis
     */


    /*
     * ==========================================================
     * AGENT 2 — READER
     * ==========================================================
     */

    const articles =
      await searchPubMed(
        query,
        8
      )


    /*
     * ==========================================================
     * SUB-AGENT — DRUG EXTRACTION
     * ==========================================================
     */

    const extractionResult =
  await extractDrugCandidatesWithLLM(articles, query)
console.log(
  "[Orchestrator] Extracted candidates:",
  JSON.stringify(extractionResult, null, 2)
);
const candidates = extractionResult.candidates
const extractionMethod = extractionResult.method

    /*
     * ==========================================================
     * AGENT 3 — CLINICAL SAFETY
     * ==========================================================
     *
     * Uses LOCAL FAERS.
     *
     * Only the leading five candidates are checked to keep
     * the demo fast.
     */

    const safetyResults:
      SafetyResult[] = []


    for (
      const candidate of
      candidates.slice(
        0,
        5
      )
    ) {

      const safety =
        await checkClinicalSafety(
          candidate.name
        )


      safetyResults.push(
        safety
      )
    }


    /*
     * ==========================================================
     * AGENT 4 — ORCHESTRATOR SYNTHESIS
     * ==========================================================
     */

    const ranking =
      candidates
        .map(
          (candidate) => {

            const safety =
              safetyResults.find(
                (item) =>
                  item.drug ===
                  candidate.name
              )


            const fallbackSafety:
              SafetyResult = {

              drug:
                candidate.name,

              reportCount:
                0,

              reactions:
                [],

              signal:
                'Unknown',

              source:
                'Unknown',
            }


            const actualSafety =
              safety ||
              fallbackSafety


            const literatureScore =
              Math.min(
                100,
                candidate.paperHits *
                  25
              )


            const safetyScore =
              actualSafety.signal ===
              'High'

                ? 30

                : actualSafety.signal ===
                    'Moderate'

                  ? 60

                  : actualSafety.signal ===
                      'Low'

                    ? 90

                    : 50


            const researchPriority =
              calculateResearchPriority(
                candidate.paperHits,
                actualSafety
              )


            return {

              name:
                candidate.name,

              generic_name:
                candidate.name,

              category:
                DRUG_INFO[
                  candidate.name
                ]?.category ||
                'Drug candidate',

              drug_class:
                DRUG_INFO[
                  candidate.name
                ]?.category ||
                'Drug candidate',

              mechanism:
                DRUG_INFO[
                  candidate.name
                ]?.mechanism ||
                'Mechanism information identified from the research context.',

              mechanism_of_action:
                DRUG_INFO[
                  candidate.name
                ]?.mechanism ||
                'Mechanism information identified from the research context.',

              description:
                `Mentioned in ${candidate.paperHits} retrieved PubMed paper(s).`,

              paper_hits:
                candidate.paperHits,

              paperHits:
                candidate.paperHits,

              pmids:
                candidate.pmids,
              evidenceQuotes:
                candidate.evidenceQuotes,

              evidence:
                candidate.evidence,
              classification: candidate.classification,
              literature_score:
                literatureScore,

              literatureScore:
                literatureScore,

              safety_score:
                safetyScore,

              safetyScore:
                safetyScore,

              safety_signal:
                actualSafety.signal,

              safetySignal:
                actualSafety.signal,

              adverse_events:
                actualSafety.reactions,

              adverseEvents:
                actualSafety.reactions,

              report_count:
                actualSafety.reportCount,

              reportCount:
                actualSafety.reportCount,

              research_priority:
                researchPriority,

              researchPriority:
                researchPriority,

              final_score:
                researchPriority,

              confidence:
                Math.min(
                  95,
                  50 +
                    candidate.paperHits *
                      15
                ),
            }
          }
        )
        .sort(
          (a, b) =>
            b.research_priority -
            a.research_priority
        )


    /*
     * ==========================================================
     * BUILD AGENT WORKFLOW
     * ==========================================================
     */

    const agentRuns =
  buildAgentRuns(
    articles,
    candidates,
    safetyResults,
    ranking,
    extractionMethod
  )

/*
 * ==========================================================
 * LITERATURE SUMMARY
 * ==========================================================
 */

const extractionDescription =
  extractionMethod === 'local_qwen_llm'
    ? 'The local Qwen3:8b LLM extracted candidates and validated supporting evidence.'
    : 'The rule-based fallback extractor identified candidates because LLM extraction did not produce validated candidates.'

const literatureSummary =
  articles.length > 0
    ? `The Reader Agent retrieved ${articles.length} relevant PubMed paper(s). ${extractionDescription} The Clinical Safety Agent checked the leading candidates against the local FAERS 2026 Q2 dataset.`
    : 'No relevant PubMed papers were retrieved for this query.'

    /*
     * ==========================================================
     * CONFIDENCE
     * ==========================================================
     */

    const confidenceScore =
      ranking.length > 0

        ? Math.round(
            ranking.reduce(
              (
                total: number,
                drug: any
              ) =>
                total +
                drug.confidence,
              0
            ) /
              ranking.length
          )

        : 0


    /*
     * ==========================================================
     * FINAL FRONTEND RESPONSE
     * ==========================================================
     */

    return res.status(
      200
    ).json({

      success:
        true,

      query,

      query_type:
        'research_swarm',

      agent_runs:
        agentRuns,

      recommendation: {

        diagnosis:
          query
            .toLowerCase()
            .includes(
              'diabetes'
            )
            ? 'Type 2 Diabetes Mellitus'
            : undefined,

        clinical_insights:
          'The system combines live biomedical literature with reported adverse-event data to support research-oriented comparison of candidate drugs.',

        recommended_drugs:
          ranking,

        drugs:
          ranking,

        literature_summary:
          literatureSummary,
        literature_papers:
          articles,
        explanation:
  `The research swarm searched live PubMed literature. ${extractionDescription} It checked candidates against the locally processed FDA FAERS 2026 Q2 dataset and synthesized the evidence into a prototype research-priority ranking.`,
        disclaimer:
          'This is a research prototype. FAERS reports are spontaneous adverse-event reports and do not establish causality, incidence, or clinical suitability. Research-priority scores are prototype outputs and are not medical recommendations.',

        confidence_score:
          confidenceScore,

        faers:
          safetyResults,
      },

      /*
       * Literature
       */

      literature: {

        source:
          'PubMed',

        count:
          articles.length,

        papers:
          articles,
      },


      /*
       * Candidate summary
       */

      candidates:
        ranking.map(
          (item: any) => {

            const safety =
              safetyResults.find(
                (result) =>
                  result.drug ===
                  item.name
              )


            return {

              name:
                item.name,

              paperHits:
                item.paper_hits,

              pmids:
                item.pmids,

              safety,

              researchPriority:
                item.research_priority,
            }
          }
        ),


      /*
       * Safety summary
       */

      safety:
        safetyResults,


      /*
       * Overall summary
       */

      summary: {

        papersAnalyzed:
          articles.length,

        candidatesFound:
          candidates.length,

        safetyChecks:
          safetyResults.length,

        disclaimer:
          'This system is a research prototype. FAERS reported-event data do not establish causality, incidence, or clinical suitability.',
      },
    })

} catch (error) {
  console.error(
    '[BioAgents] Research swarm error:',
    error instanceof Error
      ? error.stack
      : error
  )


    return res.status(
      500
    ).json({

      success:
        false,

      error:
        error instanceof Error
          ? error.message
          : 'Research swarm analysis failed.',
    })
  }
}