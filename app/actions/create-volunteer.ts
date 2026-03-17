"use server"

import { getServiceRoleClient } from "@/lib/supabase/service-role-client"

interface VolunteerData {
  id: string
  full_name: string
  email: string
  phone: string
}

interface Result {
  success: boolean
  error?: string
}

export async function createVolunteerProfile(data: VolunteerData): Promise<Result> {
  try {
    const supabase = getServiceRoleClient()

    const { error } = await supabase.from("volunteers").insert({
      id: data.id,
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
    })

    if (error) {
      console.error("[v0] Volunteer profile creation error:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err) {
    console.error("[v0] Server action error:", err)
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" }
  }
}
