import { Suspense } from "react"
import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import ReportSuccessContent from "./content"

function LoadingState() {
  return null
}

export default function ReportSuccessPage() {
  return (
    <main className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ</h1>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <Suspense fallback={<LoadingState />}>
          <ReportSuccessContent />
        </Suspense>
      </div>
    </main>
  )
}
