import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono, Libre_Baskerville } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { LandscapeShell } from "@/components/landscape-shell"
import { themeBootScript } from "@/lib/palo-alto-time"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
const _geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })
const libreBaskerville = Libre_Baskerville({ 
  subsets: ["latin"], 
  weight: ["400", "700"],
  variable: "--font-serif"
})

export const metadata: Metadata = {
  title: "Neil Chandran - Stanford Student",
  description: "Personal website of Neil Chandran, Stanford Class of 2029",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeBootScript,
          }}
        />
      </head>
      <body className={`${libreBaskerville.variable} font-sans antialiased`}>
        <LandscapeShell>{children}</LandscapeShell>
        <Analytics />
      </body>
    </html>
  )
}
