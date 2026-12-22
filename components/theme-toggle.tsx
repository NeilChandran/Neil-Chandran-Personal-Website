"use client"

import { Moon, Sun } from "lucide-react"
import { useEffect, useState } from "react"
import { rememberChoice, shouldBeNight } from "@/lib/palo-alto-time"

/** Follows Palo Alto's day and night; a click overrides it until the next change. */
export function ThemeToggle({ className }: { className?: string }) {
  const [isDark, setIsDark] = useState<boolean | null>(null)

  const apply = (night: boolean) => {
    document.documentElement.classList.toggle("dark", night)
    setIsDark(night)
  }

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"))
    const check = () => {
      const night = shouldBeNight(new Date())
      if (night !== document.documentElement.classList.contains("dark")) apply(night)
    }
    const timer = setInterval(check, 5000)
    document.addEventListener("visibilitychange", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [])

  const toggle = () => {
    rememberChoice(!isDark, new Date())
    apply(!isDark)
  }

  const Icon = isDark ? Sun : Moon
  return (
    <button type="button" onClick={toggle} aria-label={isDark ? "Switch to day" : "Switch to night"} className={className}>
      {isDark !== null && <Icon className="w-4 h-4" />}
    </button>
  )
}
