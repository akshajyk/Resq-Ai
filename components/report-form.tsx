"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  Send,
  ShieldCheck,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { DisasterGlyph } from "@/components/disaster-icon"
import { DISASTER_TYPES, type DisasterType } from "@/lib/types"
import { cn } from "@/lib/utils"

const MAX_IMAGE_BYTES = 2_500_000

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-[#0d1114] px-3 text-[13.5px] text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60 disabled:opacity-60"
const labelClass = "mb-1.5 block font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground"

async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a JPEG, PNG, or WebP photo.")
  if (file.size > 12_000_000) throw new Error("That photo is too large. Use one under 12 MB.")

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("That photo could not be read. Try another file."))
      element.src = objectUrl
    })

    const maxEdge = 1600
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height))
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Photo processing is not available in this browser.")
    context.drawImage(image, 0, 0, width, height)

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error("Photo processing failed."))),
        "image/jpeg",
        0.82,
      )
    })

    if (blob.size > MAX_IMAGE_BYTES) throw new Error("The compressed photo is still too large. Try a smaller image.")
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error("Could not prepare the photo."))
      reader.readAsDataURL(blob)
    })
    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function ReportForm({
  defaultName = "",
  defaultContact = "",
}: {
  defaultName?: string
  defaultContact?: string
}) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [type, setType] = useState<DisasterType>("Flood")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [address, setAddress] = useState("")
  const [people, setPeople] = useState("")
  const [name, setName] = useState(defaultName)
  const [contact, setContact] = useState(defaultContact)
  const [coords, setCoords] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState("")
  const [locating, setLocating] = useState(false)
  const [processingPhoto, setProcessingPhoto] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function locate() {
    if (!("geolocation" in navigator)) {
      toast.error("This browser does not support location sharing.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy),
        })
        setLocating(false)
        toast.success("Location captured")
      },
      (error) => {
        setLocating(false)
        toast.error(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Type the address instead."
            : "Could not get a location fix. Type the address instead.",
        )
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    )
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setProcessingPhoto(true)
    try {
      const dataUrl = await compressImage(file)
      setPhoto(dataUrl)
      setPhotoName(file.name)
      toast.success("Photo attached and compressed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not attach that photo.")
    } finally {
      setProcessingPhoto(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  function validate() {
    const next: Record<string, string> = {}
    if (title.trim().length < 6) next.title = "Give the incident a clear title (6+ characters)."
    if (description.trim().length < 20) next.description = "Add at least 20 characters of detail."
    if (people !== "" && (Number(people) < 0 || !Number.isFinite(Number(people)))) {
      next.people = "Use a positive number or leave blank."
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!validate()) {
      toast.error("Check the highlighted fields.")
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          type,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          address: address.trim() || null,
          peopleAffected: people === "" ? 0 : Number(people),
          reporterName: name.trim() || null,
          reporterContact: contact.trim() || null,
          imageDataUrl: photo,
        }),
      })
      const payload = (await response.json()) as {
        incident?: { id: string; ref: string }
        error?: string
      }
      if (!response.ok) throw new Error(payload.error || "Could not submit the report.")
      toast.success(`Report ${payload.incident?.ref ?? ""} received. Triage complete.`)
      router.push(`/incidents/${payload.incident?.id}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit the report.")
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <section className="panel p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold">The situation</h2>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">Step 01</span>
        </div>

        <fieldset className="mt-4">
          <legend className={labelClass}>What kind of incident?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DISASTER_TYPES.map((item) => {
              const active = type === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setType(item)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-2.5 text-left text-[11.5px] transition-colors",
                    active
                      ? "border-primary/45 bg-primary/10 text-foreground"
                      : "border-border bg-white/[0.015] text-muted-foreground hover:border-[#3a444e] hover:text-foreground",
                  )}
                >
                  <DisasterGlyph type={item} className={cn("size-4 shrink-0", active ? "text-primary" : "")} />
                  <span className="leading-tight">{item}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="mt-5">
          <label htmlFor="title" className={labelClass}>
            Headline
          </label>
          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value.slice(0, 120))}
            placeholder="e.g. Water rising on Mission St near 24th"
            className={cn(fieldClass, errors.title && "border-destructive/60")}
            maxLength={120}
          />
          <div className="mt-1 flex items-center justify-between">
            {errors.title ? <p className="text-[10.5px] text-[#ff9a9b]">{errors.title}</p> : <span />}
            <span className="tabular text-[10px] text-muted-foreground">{title.length}/120</span>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="description" className={labelClass}>
            What is happening?
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(event) => setDescription(event.target.value.slice(0, 2000))}
            rows={5}
            placeholder="Who is affected, what changed in the last few minutes, and what is the immediate danger?"
            className={cn(
              "w-full resize-y rounded-lg border border-border bg-[#0d1114] px-3 py-2.5 text-[13.5px] leading-relaxed text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60",
              errors.description && "border-destructive/60",
            )}
          />
          <div className="mt-1 flex items-center justify-between">
            {errors.description ? (
              <p className="text-[10.5px] text-[#ff9a9b]">{errors.description}</p>
            ) : (
              <span className="text-[10px] text-muted-foreground">Concrete details help triage pick the right response.</span>
            )}
            <span className="tabular text-[10px] text-muted-foreground">{description.length}/2000</span>
          </div>
        </div>

        <div className="mt-4">
          <span className={labelClass}>Photo (optional)</span>
          {photo ? (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-[#0d1114] p-2.5">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-white/10">
                <img src={photo} alt="Attached report preview" className="size-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] text-foreground">{photoName || "Photo attached"}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-success">
                  <Check className="size-3" aria-hidden />
                  Compressed and ready to send
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhoto(null)
                  setPhotoName("")
                }}
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                aria-label="Remove photo"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={processingPhoto}
              className="flex w-full items-center gap-3 rounded-lg border border-dashed border-[#2c353d] bg-white/[0.015] px-4 py-4 text-left transition-colors hover:border-[#3f4a54] hover:bg-white/[0.03]"
            >
              <span className="grid size-9 place-items-center rounded-lg border border-border bg-[#12171c] text-muted-foreground">
                {processingPhoto ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
              </span>
              <span>
                <span className="block text-[12.5px] text-foreground">
                  {processingPhoto ? "Compressing photo…" : "Attach a photo"}
                </span>
                <span className="block text-[10.5px] text-muted-foreground">
                  JPEG, PNG or WebP. Compressed in your browser before upload.
                </span>
              </span>
              <ImagePlus className="ml-auto size-4 text-[#5c6771]" aria-hidden />
            </button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => void onPhoto(event.target.files?.[0])}
          />
        </div>
      </section>

      <section className="panel p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold">Where</h2>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">Step 02</span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label htmlFor="address" className={labelClass}>
              Street or landmark
            </label>
            <input
              id="address"
              value={address}
              onChange={(event) => setAddress(event.target.value.slice(0, 160))}
              placeholder="e.g. Mission St & 24th St, San Francisco"
              className={fieldClass}
            />
          </div>
          <Button type="button" variant="outline" onClick={locate} disabled={locating} className="h-11">
            {locating ? <Loader2 className="animate-spin" aria-hidden /> : <LocateFixed aria-hidden />}
            {locating ? "Locating…" : "Use my location"}
          </Button>
        </div>

        {coords ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/25 bg-success/[0.07] px-3 py-2.5">
            <span className="flex items-center gap-2 text-[11.5px] text-[#a9e8c9]">
              <MapPin className="size-3.5" aria-hidden />
              <span className="font-mono">
                {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
              </span>
              <span className="text-[10px] text-[#7dbb9b]">±{coords.accuracy} m</span>
            </span>
            <button
              type="button"
              onClick={() => setCoords(null)}
              className="text-[10.5px] text-[#7dbb9b] underline-offset-2 hover:underline"
            >
              Clear pin
            </button>
          </div>
        ) : (
          <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <LocateFixed className="size-3" aria-hidden />
            A pin lets responders navigate straight to the scene. Address alone still works.
          </p>
        )}

        <div className="mt-4 max-w-[220px]">
          <label htmlFor="people" className={labelClass}>
            People affected (optional)
          </label>
          <input
            id="people"
            type="number"
            inputMode="numeric"
            min={0}
            value={people}
            onChange={(event) => setPeople(event.target.value)}
            placeholder="0"
            className={cn(fieldClass, errors.people && "border-destructive/60")}
          />
          {errors.people && <p className="mt-1 text-[10.5px] text-[#ff9a9b]">{errors.people}</p>}
        </div>
      </section>

      <section className="panel p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold">Reach you (optional)</h2>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">Step 03</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={labelClass}>
              Your name
            </label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 80))}
              placeholder="Anonymous is fine"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="contact" className={labelClass}>
              Phone or email
            </label>
            <input
              id="contact"
              value={contact}
              onChange={(event) => setContact(event.target.value.slice(0, 120))}
              placeholder="Only shared with signed-in responders"
              className={fieldClass}
            />
          </div>
        </div>
        <p className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
          Your contact is hidden from the public board. The incident itself is public, so leave out names of
          uninvolved people.
        </p>
      </section>

      <div className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#ffb4b5]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          If someone is in immediate danger, call 911 first. ResQ does not replace emergency services.
        </p>
        <span className="shrink-0 font-mono text-[13px] font-semibold tracking-wider text-[#ff9a9b]">911</span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[10.5px] text-muted-foreground">
          Submitting files a public report and runs automated triage. You can report without an account.
        </p>
        <Button type="submit" size="lg" disabled={submitting} className="sm:min-w-[190px]">
          {submitting ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          {submitting ? "Filing report…" : "File report"}
        </Button>
      </div>
    </form>
  )
}
