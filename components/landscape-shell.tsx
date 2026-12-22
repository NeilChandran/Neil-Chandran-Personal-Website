"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { FoothillsScene } from "@/components/foothills-scene"
import { Navigation } from "@/components/navigation"
import { TABS } from "@/components/tabs"
import { ThemeToggle } from "@/components/theme-toggle"
import { VisitorCounter } from "@/components/visitor-counter"

/**
 * Wraps every page in the root layout, so the landscape stays mounted while
 * only the text on its open sky changes.
 */
export function LandscapeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const Tab = TABS[pathname]
  const [warming, setWarming] = useState(false)
  useEffect(() => setWarming(true), [])

  return (
    <div className="home">
      <FoothillsScene contentId="page-content" />
      <main className="home__main">
        <div id="page-content">
          <Navigation />
          {Tab ? <Tab /> : children}
        </div>
        {/* Unseen copies the scene measures, to paint every tab's view ahead of time. */}
        {warming && (
          <div className="home__measure" aria-hidden="true" inert>
            {Object.entries(TABS).map(([href, Content]) => (
              <div key={href} data-measure={href}>
                <Navigation at={href} />
                <Content />
              </div>
            ))}
          </div>
        )}
      </main>
      <footer className="home__footer text-sm font-mono">
        <VisitorCounter className="home__visitors" />
        <p className="home__copyright">
          &copy; 2026 Neil Chandran.
          <br />
          All rights reserved.
        </p>
      </footer>
      <ThemeToggle className="home__toggle" />
    </div>
  )
}
