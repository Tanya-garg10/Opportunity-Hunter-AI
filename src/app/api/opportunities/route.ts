import { NextResponse } from "next/server";
import { fetchOpportunities } from "@/lib/wire";
import { generateMatchScore, calculateHeuristicMatch } from "@/lib/cerebras";

// Cerebras free tier is generous (1M tokens/day, very high RPM), so we can
// enrich more opportunities than on tighter providers. Heuristic still
// fills in everything else instantly.
const MAX_AI_ENRICHMENTS = 12;
const AI_CONCURRENCY = 4;

async function enrichWithLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { skills, interests, wireApiKey, cerebrasApiKey } = body;

    if (!skills || !Array.isArray(skills) || skills.length === 0) {
      return NextResponse.json(
        { error: "Skills are required to run matching algorithms." },
        { status: 400 }
      );
    }

    const activeInterests = Array.isArray(interests)
      ? interests
      : ["Jobs", "Hackathons", "Remote Work"];

    const rawOpps = await fetchOpportunities(skills, activeInterests, wireApiKey);

    const heuristicScored = rawOpps.map((opp) => {
      const match = calculateHeuristicMatch(skills, opp);
      return {
        ...opp,
        matchScore: match.score,
        matchReason: match.reason,
        whyItMatches: match.whyItMatches,
        skillsGap: match.skillsGap,
        _aiEnriched: false,
      };
    });

    const sortedByHeuristic = [...heuristicScored].sort(
      (a, b) => (b.matchScore || 0) - (a.matchScore || 0)
    );
    const aiTargets = sortedByHeuristic.slice(0, MAX_AI_ENRICHMENTS);

    if (cerebrasApiKey || process.env.CEREBRAS_API_KEY) {
      const aiResults = await enrichWithLimit(aiTargets, AI_CONCURRENCY, async (opp) => {
        const match = await generateMatchScore(skills, opp, cerebrasApiKey);
        return { id: opp.id, match };
      });

      const aiById = new Map(aiResults.map((r) => [r.id, r.match]));
      for (const opp of heuristicScored) {
        const ai = aiById.get(opp.id);
        if (ai) {
          opp.matchScore = ai.score;
          opp.matchReason = ai.reason;
          opp.whyItMatches = ai.whyItMatches;
          opp.skillsGap = ai.skillsGap;
          opp._aiEnriched = true;
        }
      }
    }

    heuristicScored.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    return NextResponse.json({ opportunities: heuristicScored });
  } catch (error: any) {
    console.error("API opportunities handler failed:", error);
    return NextResponse.json(
      { error: "Failed to process opportunities.", details: error.message },
      { status: 500 }
    );
  }
}
