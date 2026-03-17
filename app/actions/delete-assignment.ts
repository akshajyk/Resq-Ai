"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidateTag } from "next/cache"

export async function deleteAssignment(assignmentId: string) {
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
    throw new Error("Unauthorized to delete this assignment")
  }

  const { error: deleteError } = await supabase.from("assignments").delete().eq("id", assignmentId)

  if (deleteError) {
    throw new Error("Failed to delete assignment")
  }

  revalidateTag("assignments")
  return { success: true }
}
