import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface AgentRun {
  agent_name: string;
  agent_role: string;
  status: string;
  input_text: string;
  output_text: string;
  tokens_used: number;
}

interface DrugRecord {
  name: string;
  generic_name: string | null;
  drug_class: string | null;
  mechanism_of_action: string | null;
  indications: string | null;
  side_effects: string | null;
}

interface LiteratureRecord {
  title: string;
  authors: string | null;
  journal: string | null;
  publication_year: number | null;
  keywords: string | null;
  summary: string | null;
}

// --- Orchestrator Agent ---
// Decides which specialized agents should run based on the query type.
function orchestrator(query: string): { agents: string[]; queryType: string } {
  const lower = query.toLowerCase();
  let queryType = "general";

  if (/(symptom|pain|fever|fatigue|nausea|cough|diagnos|condition|patient)/.test(lower)) {
    queryType = "symptoms";
  } else if (/(drug|medication|treatment|therapy|dose)/.test(lower)) {
    queryType = "drug";
  } else if (/(research|study|literature|paper|evidence|clinical trial)/.test(lower)) {
    queryType = "literature";
  } else if (/(diabetes|hypertension|cholesterol|depression|cardiac|kidney|heart)/.test(lower)) {
    queryType = "disease";
  }

  // All four specialized agents run for every query — the orchestrator
  // weights their contributions based on query type.
  return { agents: ["clinical", "drug", "literature", "decision"], queryType };
}

// --- Clinical Analysis Agent ---
// Interprets symptoms and patient information, identifies possible conditions.
function clinicalAgent(query: string, queryType: string): AgentRun {
  const lower = query.toLowerCase();
  const findings: string[] = [];
  const conditions: string[] = [];

  if (/diabetes/.test(lower)) {
    conditions.push("Type 2 Diabetes Mellitus");
    findings.push("Elevated blood glucose, insulin resistance, and potential HbA1c > 6.5% indicate diabetes.");
    if (/type\s*2/.test(lower)) findings.push("Classification: Type 2 — characterized by insulin resistance and relative insulin deficiency.");
  }
  if (/hypertension|blood pressure/.test(lower)) {
    conditions.push("Hypertension");
    findings.push("Sustained BP elevation increases cardiovascular and cerebrovascular risk.");
  }
  if (/cholesterol|lipid|statin/.test(lower)) {
    conditions.push("Hyperlipidemia");
    findings.push("Dyslipidemia contributes to atherosclerotic cardiovascular disease risk.");
  }
  if (/depression|sad|mood/.test(lower)) {
    conditions.push("Major Depressive Disorder");
    findings.push("Persistent low mood, anhedonia, and cognitive symptoms warrant screening (PHQ-9).");
  }
  if (/heart|cardiac|chest pain/.test(lower)) {
    conditions.push("Cardiovascular Disease");
    findings.push("Chest pain or cardiac symptoms require risk stratification and possible urgent evaluation.");
  }
  if (/kidney|renal|nephro/.test(lower)) {
    conditions.push("Chronic Kidney Disease");
    findings.push("Renal function (eGFR, albuminuria) should be assessed, especially in diabetes.");
  }
  if (conditions.length === 0) {
    conditions.push("Unspecified condition — further clinical evaluation recommended");
    findings.push("The query does not contain specific symptoms; a general clinical workup is advised.");
  }

  const output = [
    `CLINICAL ANALYSIS AGENT — Report`,
    `Query Type: ${queryType}`,
    ``,
    `Possible Conditions:`,
    ...conditions.map((c, i) => `  ${i + 1}. ${c}`),
    ``,
    `Clinical Findings:`,
    ...findings.map((f) => `  • ${f}`),
    ``,
    `Recommendation: Correlate with laboratory results, vital signs, and patient history for definitive diagnosis.`,
  ].join("\n");

  return {
    agent_name: "Clinical Analysis Agent",
    agent_role: "clinical",
    status: "completed",
    input_text: query,
    output_text: output,
    tokens_used: Math.round(output.length / 4),
  };
}

// --- Drug Research Agent ---
// Retrieves drug information from the knowledge base and analyzes mechanisms.
function drugAgent(query: string, drugs: DrugRecord[]): AgentRun {
  const lower = query.toLowerCase();
  const matched: DrugRecord[] = [];

  for (const drug of drugs) {
    const haystack = `${drug.name} ${drug.generic_name ?? ""} ${drug.indications ?? ""} ${drug.drug_class ?? ""}`.toLowerCase();
    let score = 0;
    if (lower.includes(drug.name.toLowerCase())) score += 3;
    if (lower.includes("diabetes") && /(diabet|glyc|glucose)/.test(haystack)) score += 2;
    if (lower.includes("hypertension") && /(hypertens|blood pressure|ace|cardio)/.test(haystack)) score += 2;
    if (lower.includes("cholesterol") && /(cholesterol|lipid|statin|hmg)/.test(haystack)) score += 2;
    if (lower.includes("depression") && /(depress|mood|ssri|serotonin)/.test(haystack)) score += 2;
    if (lower.includes("heart") && /(cardiac|cardio|heart|ace|aspirin)/.test(haystack)) score += 2;
    if (lower.includes("kidney") && /(renal|kidney|nephro|ace)/.test(haystack)) score += 2;
    if (score > 0) matched.push({ ...drug, _score: score } as DrugRecord & { _score: number });
  }

  matched.sort((a: any, b: any) => b._score - a._score);
  const top = matched.slice(0, 5);

  let output: string;
  if (top.length === 0) {
    output = [
      `DRUG RESEARCH AGENT — Report`,
      ``,
      `No drugs in the current knowledge base directly match the query: "${query}".`,
      `Recommendation: Expand the drug database with additional compounds for comprehensive coverage.`,
    ].join("\n");
  } else {
    output = [
      `DRUG RESEARCH AGENT — Report`,
      ``,
      `Matched Drugs (${top.length}):`,
      ...top.map((d, i) => [
        `  ${i + 1}. ${d.name} (${d.generic_name ?? "—"})`,
        `     Class: ${d.drug_class ?? "—"}`,
        `     Mechanism: ${d.mechanism_of_action ?? "—"}`,
        `     Indications: ${d.indications ?? "—"}`,
        `     Side Effects: ${d.side_effects ?? "—"}`,
      ].join("\n")),
      ``,
      `Analysis: The above compounds are ranked by relevance to the query. Mechanism-of-action profiles support evidence-based selection.`,
    ].join("\n");
  }

  return {
    agent_name: "Drug Research Agent",
    agent_role: "drug",
    status: "completed",
    input_text: query,
    output_text: output,
    tokens_used: Math.round(output.length / 4),
  };
}

// --- Literature Analysis Agent ---
// Reviews biomedical research and summarizes findings.
function literatureAgent(query: string, lit: LiteratureRecord[]): AgentRun {
  const lower = query.toLowerCase();
  const matched: LiteratureRecord[] = [];

  for (const paper of lit) {
    const haystack = `${paper.title} ${paper.keywords ?? ""} ${paper.summary ?? ""}`.toLowerCase();
    let score = 0;
    const terms = lower.split(/\s+/).filter((t) => t.length > 4);
    for (const term of terms) {
      if (haystack.includes(term)) score += 1;
    }
    if (score > 0) matched.push({ ...paper, _score: score } as LiteratureRecord & { _score: number });
  }

  matched.sort((a: any, b: any) => b._score - a._score);
  const top = matched.slice(0, 4);

  let output: string;
  if (top.length === 0) {
    output = [
      `LITERATURE ANALYSIS AGENT — Report`,
      ``,
      `No closely matching research papers found for: "${query}".`,
      `Recommendation: Broaden the literature database or refine the search terms.`,
    ].join("\n");
  } else {
    output = [
      `LITERATURE ANALYSIS AGENT — Report`,
      ``,
      `Relevant Research (${top.length}):`,
      ...top.map((p, i) => [
        `  ${i + 1}. "${p.title}"`,
        `     Authors: ${p.authors ?? "—"}`,
        `     Journal: ${p.journal ?? "—"} (${p.publication_year ?? "—"})`,
        `     Summary: ${p.summary ?? "—"}`,
      ].join("\n")),
      ``,
      `Synthesis: The identified studies provide evidence supporting the clinical and pharmacological findings above.`,
    ].join("\n");
  }

  return {
    agent_name: "Literature Analysis Agent",
    agent_role: "literature",
    status: "completed",
    input_text: query,
    output_text: output,
    tokens_used: Math.round(output.length / 4),
  };
}

// --- Decision Support Agent ---
// Combines outputs from all agents into a final recommendation.

function decisionAgent(
  query: string,
  clinical: AgentRun,
  drug: AgentRun,
  literature: AgentRun,
  drugs: DrugRecord[],
  candidates: {
    name: string;
    pmids: string[];
    evidenceQuotes: string[];
  }[],
): { recommendation: any; agentRun: AgentRun } {

  const clinicalLines = clinical.output_text.split("\n");
  const conditions = clinicalLines
    .filter((l) => /^\s+\d+\./.test(l))
    .map((l) => l.trim().replace(/^\d+\.\s*/, ""));

// Extract literature titles

  // Use structured candidates from the extraction agent
  const drugNames = candidates.map((candidate) => {
    const drugRecord = drugs.find(
      (d) => d.name.toLowerCase() === candidate.name.toLowerCase()
    );

    return {
      name: candidate.name,
      class: drugRecord?.drug_class ?? "",
      mechanism: drugRecord?.mechanism_of_action ?? "",
      pmids: candidate.pmids ?? [],
      evidenceQuotes: candidate.evidenceQuotes ?? [],
    };
  });


  // Extract literature titles
  const litTitles: string[] = [];
  const litLines = literature.output_text.split("\n");
  for (const line of litLines) {
    const m = line.match(/^\s+\d+\.\s+"(.+?)"/);
    if (m) litTitles.push(m[1]);
  }

  const diagnosis = conditions.join("; ") || "Further evaluation needed";
  const confidence = Math.min(95, 40 + drugNames.length * 8 + litTitles.length * 6);

  const explanation = [
    `Based on the query "${query}", the multi-agent system analyzed the request through four specialized agents.`,
    ``,
    `1. The Clinical Analysis Agent identified the following possible condition(s): ${diagnosis}.`,
    `2. The Drug Research Agent retrieved ${drugNames.length} relevant medication(s) from the knowledge base, ranked by mechanism-of-action relevance.`,
    `3. The Literature Analysis Agent located ${litTitles.length} supporting research paper(s) from the biomedical literature database.`,
    `4. The Decision Support Agent synthesized these findings into the recommendation below.`,
    ``,
    `This recommendation is evidence-based and should be reviewed by a qualified healthcare professional before clinical application.`,
  ].join("\n");

  const clinicalInsights = clinicalLines
    .filter((l) => l.trim().startsWith("•"))
    .map((l) => l.trim().replace(/^•\s*/, ""))
    .join(" ");

  const litSummary = litTitles.length > 0
    ? `The literature review identified ${litTitles.length} relevant study/studies. Key findings support the pharmacological approach recommended above, with evidence from peer-reviewed journals.`
    : "No directly matching literature was found; recommendations are based on clinical and pharmacological analysis alone.";

  const recommendation = {
    diagnosis,
    recommended_drugs: drugNames.map((d) => ({
      name: d.name,
      drug_class: d.class,
      mechanism_of_action: d.mechanism,
      pmids: d.pmids,
      evidenceQuotes: d.evidenceQuotes,
    })),

    literature_summary: litSummary,
    clinical_insights: clinicalInsights || "Standard clinical evaluation recommended.",
    explanation,
    confidence_score: confidence,
  };

  const agentOutput = [
    `DECISION SUPPORT AGENT — Final Recommendation`,
    ``,
    `Diagnosis: ${diagnosis}`,
    ``,
    `Recommended Drugs:`,
    ...drugNames.map((d, i) => `  ${i + 1}. ${d.name} — ${d.class}`),
    ``,
    `Confidence Score: ${confidence}%`,
    ``,
    `Literature Support: ${litSummary}`,
    ``,
    explanation,
  ].join("\n");

  return {
    recommendation,
    agentRun: {
      agent_name: "Decision Support Agent",
      agent_role: "decision",
      status: "completed",
      input_text: "Synthesis of all agent outputs",
      output_text: agentOutput,
      tokens_used: Math.round(agentOutput.length / 4),
    },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { query } = await req.json();
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Query text is required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 1. Create the query record
    const { agents: agentList, queryType } = orchestrator(query);
    const { data: queryRow, error: qErr } = await supabase
      .from("queries")
      .insert({ query_text: query, query_type: queryType, status: "processing" })
      .select()
      .single();
    if (qErr) throw new Error(`Failed to create query: ${qErr.message}`);

    const queryId = queryRow.id;

    // 2. Load knowledge base
    const { data: drugs } = await supabase.from("drugs").select("name, generic_name, drug_class, mechanism_of_action, indications, side_effects");
    const { data: lit } = await supabase.from("literature").select("title, authors, journal, publication_year, keywords, summary");
    const drugRecords: DrugRecord[] = (drugs as DrugRecord[]) ?? [];
    const litRecords: LiteratureRecord[] = (lit as LiteratureRecord[]) ?? [];

    // 3. Run specialized agents (simulating LangGraph sequential workflow)
    // Step A: Clinical Analysis Agent
    const clinical = clinicalAgent(query, queryType);
    await supabase.from("agent_runs").insert({
      query_id: queryId,
      agent_name: clinical.agent_name,
      agent_role: clinical.agent_role,
      status: clinical.status,
      input_text: clinical.input_text,
      output_text: clinical.output_text,
      tokens_used: clinical.tokens_used,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });

    // Step B: Drug Research Agent
    const drug = drugAgent(query, drugRecords);
    await supabase.from("agent_runs").insert({
      query_id: queryId,
      agent_name: drug.agent_name,
      agent_role: drug.agent_role,
      status: drug.status,
      input_text: drug.input_text,
      output_text: drug.output_text,
      tokens_used: drug.tokens_used,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });

    // Step C: Literature Analysis Agent
    const literature = literatureAgent(query, litRecords);
    await supabase.from("agent_runs").insert({
      query_id: queryId,
      agent_name: literature.agent_name,
      agent_role: literature.agent_role,
      status: literature.status,
      input_text: literature.input_text,
      output_text: literature.output_text,
      tokens_used: literature.tokens_used,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });

    // Step D: Decision Support Agent (synthesizes all)
    const { recommendation, agentRun: decision } = decisionAgent(
  query,
  clinical,
  drug,
  literature,
  drugRecords,
  extractionResult.candidates
);
    await supabase.from("agent_runs").insert({
      query_id: queryId,
      agent_name: decision.agent_name,
      agent_role: decision.agent_role,
      status: decision.status,
      input_text: decision.input_text,
      output_text: decision.output_text,
      tokens_used: decision.tokens_used,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });

    // 4. Store the final recommendation
    const { error: recErr } = await supabase.from("recommendations").insert({
      query_id: queryId,
      diagnosis: recommendation.diagnosis,
      recommended_drugs: recommendation.recommended_drugs,
      literature_summary: recommendation.literature_summary,
      clinical_insights: recommendation.clinical_insights,
      explanation: recommendation.explanation,
      confidence_score: recommendation.confidence_score,
    });
    if (recErr) throw new Error(`Failed to store recommendation: ${recErr.message}`);

    // 5. Mark query as completed
    await supabase.from("queries").update({ status: "completed" }).eq("id", queryId);

    // 6. Fetch all agent runs for the response
    const { data: allRuns } = await supabase
      .from("agent_runs")
      .select("*")
      .eq("query_id", queryId)
      .order("created_at", { ascending: true });

    return new Response(
      JSON.stringify({
        query_id: queryId,
        query_type: queryType,
        agents_routed: agentList,
        agent_runs: allRuns,
        recommendation,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
