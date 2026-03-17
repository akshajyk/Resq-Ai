import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AlertTriangle, CheckCircle } from "lucide-react"

export default function SignupSuccessPage() {
  return (
    <main className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <Link href="/" className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ</h1>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <Card className="border border-border bg-card p-8 max-w-md text-center">
          <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Account Created Successfully</h2>
          <p className="text-muted-foreground mb-8">
            Please check your email to verify your account. Once verified, you can log in to the volunteer dashboard.
          </p>

          <Link href="/volunteer-login" className="block">
            <Button className="w-full bg-primary hover:bg-primary/90">Go to Login</Button>
          </Link>
        </Card>
      </div>
    </main>
  )
}
