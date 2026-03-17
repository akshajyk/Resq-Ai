import Groq from "groq-sdk"

export function createGroqClient() {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    console.error("[v0] GROQ_API_KEY not configured")
  }
  return new Groq({
    apiKey: apiKey || "",
    dangerouslyAllowBrowser: true,
  })
}

export interface DisasterClassification {
  category: string
  urgencyLevel: "low" | "medium" | "high" | "critical"
  recommendedActions: string[]
  confidence: number
}

export async function classifyDisaster(description: string, disasterType: string): Promise<DisasterClassification> {
  try {
    const client = createGroqClient()

    const prompt = `You are an emergency response AI that classifies disaster reports.

Analyze the following disaster report and provide:
1. Urgency Level (low/medium/high/critical)
2. Recommended actions (list 2-3 specific actions)
3. Confidence score (0-100)

Disaster Type: ${disasterType}
Description: ${description}

Respond ONLY with valid JSON (no markdown, no code blocks):
{
  "urgencyLevel": "critical" | "high" | "medium" | "low",
  "recommendedActions": ["action1", "action2", "action3"],
  "confidence": 85,
  "reasoning": "brief explanation"
}`

    const message = await client.messages.create({
      model: "mixtral-8x7b-32768",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    const responseText = message.content[0]?.type === "text" ? message.content[0].text : ""

    if (!responseText) {
      throw new Error("Empty response from Groq")
    }

    // Extract JSON - handle potential markdown code blocks
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error("[v0] Failed to parse response:", responseText)
      return {
        category: disasterType,
        urgencyLevel: "medium",
        recommendedActions: ["Contact emergency services", "Evacuate if necessary"],
        confidence: 50,
      }
    }

    const parsed = JSON.parse(jsonMatch[0])

    return {
      category: disasterType,
      urgencyLevel: parsed.urgencyLevel || "medium",
      recommendedActions: parsed.recommendedActions || [],
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 50,
    }
  } catch (error) {
    console.error("[v0] Groq classification error:", error)
    return {
      category: disasterType,
      urgencyLevel: "medium",
      recommendedActions: ["Contact emergency services", "Evacuate if necessary"],
      confidence: 50,
    }
  }
}
