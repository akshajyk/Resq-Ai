"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateAssignmentStatus(assignmentId: string, status: string) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Unauthorized")
  }

  const { data: assignment, error: fetchError } = await supabase
    .from("assignments")
    .select("volunteer_id")
    .eq("id", assignmentId)
    .single()

  if (fetchError || !assignment || assignment.volunteer_id !== user.id) {
    throw new Error("Unauthorized to update this assignment")
  }

  const { error: updateError } = await supabase
    .from("assignments")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", assignmentId)

  if (updateError) {
    throw new Error("Failed to update assignment status")
  }

  revalidatePath("/volunteer/disaster/[id]")
  return { success: true }
}
