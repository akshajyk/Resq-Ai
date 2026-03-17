import { createClient } from "@/lib/supabase/server"
import { classifyDisaster } from "@/lib/ai/groq-client"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { reportId, description, disasterType } = await request.json()

    if (!reportId || !description || !disasterType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Classify using Groq
    const classification = await classifyDisaster(description, disasterType)

    // Update the report with AI classification
    const supabase = await createClient()
    const { error: updateError } = await supabase
      .from("disaster_reports")
      .update({
        urgency_level: classification.urgencyLevel,
        ai_classification: JSON.stringify({
          actions: classification.recommendedActions,
          confidence: classification.confidence,
        }),
      })
      .eq("id", reportId)

    if (updateError) {
      console.error("Error updating report:", updateError)
      return NextResponse.json({ error: "Failed to update report" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      classification,
    })
  } catch (error) {
    console.error("Classification error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Classification failed" },
      { status: 500 },
    )
  }
}
