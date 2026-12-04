import { isDemoMode } from "@/lib/env"
import { getDemoStore } from "@/lib/data/demo-store"
import { getSupabaseStore } from "@/lib/data/supabase-store"
import type { ResqStore } from "@/lib/data/types"

export function getStore(): ResqStore {
  return isDemoMode() ? getDemoStore() : getSupabaseStore()
}

export type { ResqStore }
