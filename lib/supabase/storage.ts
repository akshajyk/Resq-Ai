import { randomUUID } from "node:crypto"
import { getServiceRoleClient } from "@/lib/supabase/service-role-client"
import type { DecodedImage } from "@/lib/images"

export async function uploadIncidentImage(image: DecodedImage): Promise<string | null> {
  try {
    const supabase = getServiceRoleClient()
    const path = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${image.ext}`
    const { error } = await supabase.storage.from("incident-images").upload(path, image.buffer, {
      contentType: image.mime,
      upsert: false,
    })
    if (error) {
      console.error("[resq] image upload failed:", error.message)
      return null
    }
    return supabase.storage.from("incident-images").getPublicUrl(path).data.publicUrl
  } catch (error) {
    console.error("[resq] image upload failed:", error)
    return null
  }
}
