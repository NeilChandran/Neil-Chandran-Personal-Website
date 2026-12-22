"use client"

import { useEffect, useState } from "react"
import { formatPaloAltoTime } from "@/lib/palo-alto-time"

/** The current time in Palo Alto. Holds its space until the browser knows it. */
export function PaloAltoClock() {
  const [time, setTime] = useState<string | null>(null)

  useEffect(() => {
    const update = () => setTime(formatPaloAltoTime(new Date()))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <time className={`whitespace-nowrap tabular-nums ${time ? "" : "invisible"}`} suppressHydrationWarning>
      {time ?? "12:00 PM"}
    </time>
  )
}
