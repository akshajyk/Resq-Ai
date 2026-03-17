"use client"

import type React from "react"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertTriangle, MapPin, Upload, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

const DISASTER_TYPES = ["Flood", "Fire", "Earthquake", "Accident", "Medical Emergency", "Landslide", "Other"]

export default function ReportDisasterPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    disasterType: "",
    latitude: "",
    longitude: "",
  })

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5242880) {
        setError("Image must be less than 5MB")
        return
      }
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleGetLocation = async () => {
    setGeoLoading(true)
    setError(null)
    try {
      const position = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
        )
      })

      setFormData((prev) => ({
        ...prev,
        latitude: position.latitude.toFixed(8),
        longitude: position.longitude.toFixed(8),
      }))
    } catch (err) {
      setError("Unable to get location. Please enter manually or enable location services.")
    } finally {
      setGeoLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (!formData.title.trim() || !formData.description.trim() || !formData.disasterType) {
        setError("Please fill in all required fields")
        setLoading(false)
        return
      }

      const supabase = createClient()

      let imageUrl = null
      if (imageFile) {
        const fileName = `disaster-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`

        try {
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("disaster-images")
            .upload(fileName, imageFile)

          if (uploadError) {
            // Image is optional, so we don't fail the entire submission
          } else if (uploadData) {
            const { data: urlData } = supabase.storage.from("disaster-images").getPublicUrl(fileName)
            imageUrl = urlData.publicUrl
          }
        } catch (uploadErr) {
          // Continue without image
        }
      }

      const { data: reportData, error: insertError } = await supabase
        .from("disaster_reports")
        .insert({
          title: formData.title,
          description: formData.description,
          disaster_type: formData.disasterType,
          latitude: formData.latitude ? Number.parseFloat(formData.latitude) : null,
          longitude: formData.longitude ? Number.parseFloat(formData.longitude) : null,
          image_url: imageUrl,
          created_by: "anonymous",
        })
        .select()
        .single()

      if (insertError) {
        throw insertError
      }

      router.push(`/report-success?id=${reportData.id}`)

      // Trigger AI classification in background (don't block user)
      if (reportData) {
        try {
          // Don't await - fire and forget
          fetch("/api/classify-disaster", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reportId: reportData.id,
              description: formData.description,
              disasterType: formData.disasterType,
            }),
          }).catch(() => {
            // Silent fail for background AI classification
          })
        } catch (aiError) {
          // Silent fail for background AI classification
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ</h1>
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12">
        <Card className="border border-border bg-card p-8">
          <h2 className="text-3xl font-bold mb-2">Report a Disaster</h2>
          <p className="text-muted-foreground mb-8">
            Help us respond quickly by providing accurate details about the emergency situation.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 bg-destructive/10 border border-destructive text-destructive rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="title" className="text-foreground">
                Incident Title *
              </Label>
              <Input
                id="title"
                placeholder="Brief title of the incident"
                required
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                className="bg-input border-border text-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type" className="text-foreground">
                Disaster Type *
              </Label>
              <Select
                value={formData.disasterType}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, disasterType: value }))}
              >
                <SelectTrigger className="bg-input border-border text-foreground">
                  <SelectValue placeholder="Select disaster type" />
                </SelectTrigger>
                <SelectContent>
                  {DISASTER_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-foreground">
                Description *
              </Label>
              <Textarea
                id="description"
                placeholder="Detailed description of the situation, injuries, damage, etc."
                required
                rows={5}
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                className="bg-input border-border text-foreground"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="latitude" className="text-foreground">
                  Latitude
                </Label>
                <Input
                  id="latitude"
                  type="number"
                  step="0.0000001"
                  placeholder="40.7128"
                  value={formData.latitude}
                  onChange={(e) => setFormData((prev) => ({ ...prev, latitude: e.target.value }))}
                  className="bg-input border-border text-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longitude" className="text-foreground">
                  Longitude
                </Label>
                <Input
                  id="longitude"
                  type="number"
                  step="0.0000001"
                  placeholder="-74.0060"
                  value={formData.longitude}
                  onChange={(e) => setFormData((prev) => ({ ...prev, longitude: e.target.value }))}
                  className="bg-input border-border text-foreground"
                />
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGetLocation}
              disabled={geoLoading}
              className="w-full border-border text-foreground hover:bg-card bg-transparent"
            >
              {geoLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Getting location...
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 mr-2" />
                  Use My Location
                </>
              )}
            </Button>

            <div className="space-y-2">
              <Label htmlFor="image" className="text-foreground">
                Upload Image (Optional)
              </Label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-card/50 transition"
              >
                {imagePreview ? (
                  <div className="space-y-2">
                    <img src={imagePreview || "/placeholder.svg"} alt="Preview" className="max-h-48 mx-auto rounded" />
                    <p className="text-sm text-muted-foreground">{imageFile?.name}</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Click to upload an image or drag and drop</p>
                  </div>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting Report...
                </>
              ) : (
                "Submit Disaster Report"
              )}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  )
}
