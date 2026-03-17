"use server"

import { getServiceRoleClient } from "@/lib/supabase/service-role-client"
import { revalidatePath } from "next/cache"

export async function deletDisaster(disasterId: string) {
  const supabase = getServiceRoleClient()

  try {
    console.log("[v0] Attempting to delete disaster:", disasterId)

    // Delete all assignments for this disaster first (ON DELETE CASCADE handles this, but explicit is safer)
    const { error: assignmentError } = await supabase.from("assignments").delete().eq("disaster_report_id", disasterId)

    if (assignmentError) {
      console.log("[v0] Assignment delete error:", assignmentError)
      throw assignmentError
    }

    // Delete the disaster report using service role (bypasses RLS)
    const { error: reportError } = await supabase.from("disaster_reports").delete().eq("id", disasterId)

    if (reportError) {
      console.log("[v0] Report delete error:", reportError)
      throw reportError
    }

    console.log("[v0] Successfully deleted disaster:", disasterId)

    revalidatePath("/admin/dashboard")
    revalidatePath("/volunteer/dashboard")
    revalidatePath("/")

    return { success: true }
  } catch (error) {
    console.log("[v0] Delete error:", error)
    return { success: false, error: String(error) }
  }
}
