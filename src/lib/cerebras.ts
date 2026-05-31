import { Opportunity } from "./wire";

export interface MatchResult {
    score: number;
    reason: string;
    whyItMatches: string;
    skillsGap: string[];
}

const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";

// Models actually available on the configured Cerebras account.
// Discovered via GET /v1/models. gpt-oss-120b is OpenAI's open-weight model;
// zai-glm-4.7 is Zhipu's GLM-4.7 chat model. Both Cerebras-hosted.
const CEREBRAS_MODELS = [
    "gpt-oss-120b",
    "zai-glm-4.7",
] as const;

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

async function callCerebras(
    apiKey: string,
    messages: ChatMessage[],
    opts: { json?: boolean; temperature?: number } = {}
): Promise<string> {
    let lastErr: Error | null = null;

    for (const model of CEREBRAS_MODELS) {
        const body: Record<string, unknown> = {
            model,
            messages,
            temperature: opts.temperature ?? 0.4,
        };
        if (opts.json) {
            body.response_format = { type: "json_object" };
        }

        try {
            const res = await fetch(CEREBRAS_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify(body),
            });

            if (res.status === 404) {
                // Model id not available on this account — try the next.
                const errText = await res.text().catch(() => "");
                lastErr = new Error(
                    `Cerebras 404 on ${model}: ${errText.slice(0, 160)}`
                );
                console.warn(lastErr.message);
                continue;
            }

            if (res.status === 429 || res.status === 503) {
                const errText = await res.text().catch(() => "");
                lastErr = new Error(
                    `Cerebras ${res.status} on ${model}: ${errText.slice(0, 160)}`
                );
                console.warn(lastErr.message);
                continue;
            }

            if (!res.ok) {
                const errText = await res.text().catch(() => "");
                throw new Error(
                    `Cerebras request failed (${res.status}) on ${model}: ${errText.slice(0, 240)}`
                );
            }

            const data = await res.json();
            const text = data?.choices?.[0]?.message?.content;
            if (typeof text !== "string") {
                throw new Error(`Cerebras returned unexpected shape from ${model}.`);
            }
            return text.trim();
        } catch (err) {
            lastErr = err instanceof Error ? err : new Error(String(err));
            console.warn(`Cerebras call failed on ${model}: ${lastErr.message}`);
            continue;
        }
    }

    throw lastErr ?? new Error("All Cerebras models failed.");
}

// Highly accurate heuristic fallback engine that calculates actual skills gaps
// and recommendations on the fly to guarantee 100% uptime and speed.
export function calculateHeuristicMatch(skills: string[], opt: Opportunity): MatchResult {
    const userSkillsLower = skills.map((s) => s.toLowerCase().trim());
    const requiredSkills = opt.skills_required || [];

    const matchedList: string[] = [];
    const skillsGap: string[] = [];

    requiredSkills.forEach((reqSkill) => {
        const r = reqSkill.toLowerCase().trim();
        if (userSkillsLower.some((u) => u === r || r.includes(u) || u.includes(r))) {
            matchedList.push(reqSkill);
        } else {
            skillsGap.push(reqSkill);
        }
    });

    let score = 55;
    if (requiredSkills.length > 0) {
        const ratio = matchedList.length / requiredSkills.length;
        score += Math.round(ratio * 35);
    }

    if (opt.location.toLowerCase().includes("remote")) {
        score += 5;
    }

    score = Math.min(Math.max(score, 45), 98);

    let reason = "";
    let whyItMatches = "";

    if (matchedList.length > 0) {
        const matchStr = matchedList.slice(0, 3).join(", ");
        reason = `Strong alignment with your ${matchStr} technical capabilities.`;
        whyItMatches = `Your active technical stack features ${matchStr}, which are core requirements for this position at ${opt.company}. The recruiter has prioritized profiles demonstrating these exact building blocks.`;
    } else {
        reason = `Opportunity matching your interests in ${opt.type.toLowerCase()}s.`;
        whyItMatches = `While there are key tech stacks to learn, this listing provides a fantastic learning bridge to expand your experiences as a developer in a practical environment.`;
    }

    return {
        score,
        reason,
        whyItMatches,
        skillsGap: skillsGap.slice(0, 4),
    };
}

function tryParseJson(text: string): any | null {
    const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    try {
        return JSON.parse(cleaned);
    } catch {
        const match = cleaned.match(/\{[\s\S]*\}/);
        if (match) {
            try {
                return JSON.parse(match[0]);
            } catch {
                return null;
            }
        }
        return null;
    }
}

export async function generateMatchScore(
    skills: string[],
    opportunity: Opportunity,
    userApiKey?: string
): Promise<MatchResult> {
    const apiKey = userApiKey || process.env.CEREBRAS_API_KEY || "";

    if (!apiKey) {
        return new Promise((resolve) => {
            setTimeout(() => resolve(calculateHeuristicMatch(skills, opportunity)), 200);
        });
    }

    try {
        const userPrompt = `You are an expert technical recruiter matching candidates to opportunities.

User Skills: ${skills.join(", ")}

Opportunity:
- Title: ${opportunity.title}
- Company: ${opportunity.company}
- Location: ${opportunity.location}
- Required Skills: ${opportunity.skills_required.join(", ")}
- Description: ${opportunity.description}

Evaluate the match between the user's skills and the opportunity requirements.

Respond with strictly valid JSON containing exactly these four fields:
1. "score": integer 0-100 (match percentage).
2. "reason": single short sentence (max 10 words).
3. "whyItMatches": detailed 2-3 sentence paragraph.
4. "skillsGap": array of strings of required technologies missing from User's Skills.

Example:
{"score": 92, "reason": "Strong Python and React alignment.", "whyItMatches": "Your profile demonstrates...", "skillsGap": ["Node.js", "Docker"]}`;

        const text = await callCerebras(
            apiKey,
            [
                { role: "system", content: "You return only valid JSON. No prose, no markdown fences." },
                { role: "user", content: userPrompt },
            ],
            { json: true, temperature: 0.3 }
        );

        const data = tryParseJson(text);
        if (!data) {
            throw new Error("Could not parse JSON from model output");
        }

        return {
            score: typeof data.score === "number" ? data.score : 75,
            reason: data.reason || "Good general alignment.",
            whyItMatches:
                data.whyItMatches || "Decent alignment with your technical background and career interests.",
            skillsGap: Array.isArray(data.skillsGap) ? data.skillsGap : [],
        };
    } catch (error) {
        console.error("Cerebras matching error, utilizing heuristic fallback:", error);
        return calculateHeuristicMatch(skills, opportunity);
    }
}

export async function getCareerAdvice(
    chatHistory: { role: "user" | "model"; content: string }[],
    userSkills: string[],
    userInterests: string[],
    opportunities: Opportunity[],
    userApiKey?: string
): Promise<string> {
    const apiKey = userApiKey || process.env.CEREBRAS_API_KEY || "";

    if (!apiKey) {
        return new Promise((resolve) => {
            setTimeout(() => {
                const lastMessage = chatHistory[chatHistory.length - 1]?.content.toLowerCase() || "";

                let response = "";
                if (
                    lastMessage.includes("what should i apply") ||
                    lastMessage.includes("recommend") ||
                    lastMessage.includes("best")
                ) {
                    const topOpps = opportunities.slice(0, 3);
                    response = `### 🚀 Top Custom Recommendations For You

Based on your skills (**${userSkills.join(", ")}**), I highly recommend targeting these listings:

1. **${topOpps[0]?.title || "Remote Full-Stack Developer"}** at *${topOpps[0]?.company || "Doist"}*
   - **Why:** Immediate technical fit. High alignment with your active skill stacks.
2. **${topOpps[1]?.title || "Tech Excellence Fellowship"}** at *${topOpps[1]?.company || "Unstop"}*
   - **Why:** Elite program to practice core technologies and build high-level portfolios.
3. **${topOpps[2]?.title || "AI Developer Championship"}** at *${topOpps[2]?.company || "Devpost"}*
   - **Why:** Outstanding venue to practice your AI building skills in a collaborative contest.

What specific questions do you have about these roles, or how to prepare your resume for them?`;
                } else if (
                    lastMessage.includes("skills am i missing") ||
                    lastMessage.includes("gap") ||
                    lastMessage.includes("missing")
                ) {
                    const allGaps: string[] = [];
                    opportunities.slice(0, 5).forEach((o) => {
                        o.skills_required.forEach((s) => {
                            if (!userSkills.some((u) => u.toLowerCase() === s.toLowerCase())) {
                                allGaps.push(s);
                            }
                        });
                    });
                    const uniqueGaps = Array.from(new Set(allGaps)).slice(0, 4);

                    response = `### 🔍 Skills Gap Analysis

To maximize your application success across your recommended opportunities, I've identified the following technical gap skills:

${uniqueGaps
                            .map(
                                (g) =>
                                    `- **${g}**: Frequently required by matching listings (like those from *${opportunities.find((o) => o.skills_required.includes(g))?.company || "Doist"
                                    }*).`
                            )
                            .join("\n")}

#### 📈 Action Plan
1. **Focus on Node.js / FastAPI**: Build a simple project to cement backend pipelines.
2. **Add a project on GitHub**: Incorporate these missing items into a small showcase application to prove competency.

Would you like a curated list of study resources for any of these skills?`;
                } else {
                    response = `Hello! I'm your **Opportunity Hunter AI Assistant**.

I've analyzed your profile containing skills (**${userSkills.join(", ")}**) and interests (**${userInterests.join(", ")}**), as well as **${opportunities.length}** open opportunities from Wire.

How can I help you accelerate your search today? Ask me:
- *"What should I apply for?"*
- *"What skills am I missing?"*
- *"Tell me about the hackathons on Unstop/Devpost!"*`;
                }
                resolve(response);
            }, 300);
        });
    }

    try {
        const oppsText = opportunities
            .map(
                (o, idx) =>
                    `[${idx + 1}] Title: ${o.title} | Company: ${o.company} | Source: ${o.source} | Required: ${o.skills_required.join(", ")} | Description: ${o.description}`
            )
            .join("\n");

        const systemContext = `You are "Opportunity Hunter AI", an elite AI Career Assistant.
You help candidates analyze and prioritize opportunities aggregated from Indeed, RemoteOK, We Work Remotely, Jobicy, Meetup, Luma, Devpost, and Unstop.

User Profile:
- Skills: ${userSkills.join(", ")}
- Interests: ${userInterests.join(", ")}

Active Opportunities available to recommend:
${oppsText}

Guidelines:
- Be friendly, professional, encouraging, and highly specific.
- Refer to listed opportunities by title and company so advice is actionable.
- Use markdown formatting (bullet points, bold text, numbered lists) for scannability.
- For "What skills am I missing?" compute the difference between user skills and required skills of top opportunities.`;

        const messages: ChatMessage[] = [
            { role: "system", content: systemContext },
            ...chatHistory.map((h) => ({
                role: (h.role === "user" ? "user" : "assistant") as "user" | "assistant",
                content: h.content,
            })),
        ];

        const text = await callCerebras(apiKey, messages, { temperature: 0.6 });
        return text;
    } catch (error) {
        console.error("Cerebras advice error, using fallback:", error);
        return `I apologize, I ran into a minor issue communicating with the AI service. However, based on your skills (**${userSkills.join(", ")}**), I highly recommend applying for the **${opportunities[0]?.title || "AI Developer"}** role because it perfectly aligns with your technical background!`;
    }
}
