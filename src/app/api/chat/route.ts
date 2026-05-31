import { NextResponse } from "next/server";
import { getCareerAdvice } from "@/lib/cerebras";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { chatHistory, skills, interests, opportunities, cerebrasApiKey } = body;

    if (!chatHistory || !Array.isArray(chatHistory)) {
      return NextResponse.json({ error: "Chat history is required." }, { status: 400 });
    }

    const activeSkills = Array.isArray(skills) ? skills : [];
    const activeInterests = Array.isArray(interests) ? interests : [];
    const activeOpps = Array.isArray(opportunities) ? opportunities : [];

    const reply = await getCareerAdvice(
      chatHistory,
      activeSkills,
      activeInterests,
      activeOpps,
      cerebrasApiKey
    );

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("API chat handler failed:", error);
    return NextResponse.json(
      { error: "Failed to generate AI advice.", details: error.message },
      { status: 500 }
    );
  }
}
