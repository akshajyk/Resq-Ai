"use client"

import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

export default function ReportSuccessContent() {
  const searchParams = useSearchParams()
  const disasterId = searchParams.get("id")

  return (
    <Card className="border border-border bg-card p-8 max-w-md text-center">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold mb-2">Report Submitted Successfully</h2>
      <p className="text-muted-foreground mb-8">
        Thank you for reporting this disaster. Our volunteers have been notified and will respond shortly. Stay safe.
      </p>

      <div className="space-y-3">
        {disasterId && (
          <Link href={`/disaster/${disasterId}`} className="block">
            <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">View Disaster Report</Button>
          </Link>
        )}
        <Link href="/" className="block">
          <Button className="w-full bg-primary hover:bg-primary/90">Return to Home</Button>
        </Link>
        <Link href="/report-disaster" className="block">
          <Button variant="outline" className="w-full border-border bg-transparent">
            Report Another Disaster
          </Button>
        </Link>
      </div>
    </Card>
  )
}
