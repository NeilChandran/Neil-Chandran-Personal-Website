"use client"

import { Moon, Sun } from "lucide-react"
import { useEffect, useState } from "react"

export function ThemeToggle({ className }: { className?: string }) {
  const [isDark, setIsDark] = useState<boolean | null>(null)

  useEffect(() => setIsDark(document.documentElement.classList.contains("dark")), [])

  const toggle = () => {
    const next = !isDark
    document.documentElement.classList.toggle("dark", next)
    try {
      localStorage.setItem("theme", next ? "dark" : "light")
    } catch {
      // Private browsing: the theme still changes for this visit.
    }
    setIsDark(next)
  }

  const Icon = isDark ? Sun : Moon
  return (
    <button type="button" onClick={toggle} aria-label={isDark ? "Switch to day" : "Switch to night"} className={className}>
      {isDark !== null && <Icon className="w-4 h-4" />}
    </button>
  )
}
