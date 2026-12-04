"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { UPDATE_KINDS, type UpdateKind } from "@/lib/types"

const KIND_LABEL: Record<UpdateKind, string> = {
  note: "Field note",
  status: "Status",
  resource: "Resource",
}

export function AddUpdateForm({ incidentId }: { incidentId: string }) {
  const router = useRouter()
  const [body, setBody] = useState("")
  const [kind, setKind] = useState<UpdateKind>("note")
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (body.trim().length < 3) {
      toast.error("Write a short update first.")
      return
    }
    setBusy(true)
    try {
      const response = await fetch(`/api/incidents/${incidentId}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), kind }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not post the update.")
      setBody("")
      toast.success("Update posted to the timeline")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not post the update.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="update-body" className="text-[13px] font-medium text-foreground">
          Post a field update
        </label>
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as UpdateKind)}
          aria-label="Update type"
          className="h-8 rounded-md border border-border bg-[#101418] px-2 text-[11px] text-muted-foreground outline-none focus:border-primary/60"
        >
          {UPDATE_KINDS.map((item) => (
            <option key={item} value={item}>
              {KIND_LABEL[item]}
            </option>
          ))}
        </select>
      </div>
      <textarea
        id="update-body"
        value={body}
        onChange={(event) => setBody(event.target.value.slice(0, 600))}
        rows={3}
        placeholder="What changed on the ground?"
        className="mt-2.5 w-full resize-y rounded-lg border border-border bg-[#0d1114] px-3 py-2.5 text-[13px] leading-relaxed text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60"
      />
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <span className="tabular text-[10.5px] text-muted-foreground">{body.length}/600</span>
        <Button type="submit" size="sm" disabled={busy || body.trim().length < 3}>
          <Send aria-hidden />
          {busy ? "Posting…" : "Post update"}
        </Button>
      </div>
    </form>
  )
}
