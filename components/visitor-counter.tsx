"use client"

import { useState, useEffect } from "react"

export function VisitorCounter({ className }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    async function fetchCount() {
      try {
        const res = await fetch("/api/visitors")
        const data = await res.json()
        setCount(data.count)
      } catch (error) {
        console.error("[v0] Failed to fetch visitor count:", error)
      }
    }

    fetchCount()
  }, [])

  if (count === null) return null

  return (
    <span className={className}>
      visitors: {count.toString().padStart(6, "0")}
    </span>
  )
}
