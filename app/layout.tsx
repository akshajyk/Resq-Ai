import type React from "react"
import type { Metadata, Viewport } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Toaster } from "sonner"
import { siteUrl } from "@/lib/env"
import "leaflet/dist/leaflet.css"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "ResQ — disaster reporting, triage and volunteer dispatch",
    template: "%s · ResQ",
  },
  description:
    "Report a disaster in under a minute. ResQ triages every report, shows responders where help is needed, and keeps volunteers on the same page.",
  applicationName: "ResQ",
  keywords: ["disaster response", "emergency reporting", "volunteer dispatch", "AI triage", "situational awareness"],
  openGraph: {
    type: "website",
    url: siteUrl(),
    siteName: "ResQ",
    title: "ResQ — disaster reporting, triage and volunteer dispatch",
    description:
      "Report a disaster in under a minute. ResQ triages every report and routes volunteers to where help is needed.",
    images: [{ url: "/seed/hero.webp", width: 1792, height: 1024, alt: "Emergency responders moving through a flooded street at dusk" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ResQ — disaster reporting, triage and volunteer dispatch",
    description: "Report a disaster in under a minute. ResQ triages it and routes responders.",
    images: ["/seed/hero.webp"],
  },
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    apple: [{ url: "/logo.png" }],
    shortcut: ["/logo.png"],
  },
}

export const viewport: Viewport = {
  themeColor: "#080a0c",
  colorScheme: "dark",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
        <Toaster
          theme="dark"
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: "#12171c",
              border: "1px solid #2a323a",
              color: "#f4f6f8",
            },
          }}
        />
      </body>
    </html>
  )
}
