"use client"

import Link from "next/link"
import type { ComponentProps, ComponentType } from "react"
import HobbiesPage from "@/app/hobbies/page"
import ProjectsPage from "@/app/projects/page"
import ResearchPage from "@/app/research/page"
import { HomeContent } from "@/components/home-content"

/** Tabs whose content ships with the site, so switching never waits on a request. */
export const TABS: Record<string, ComponentType> = {
  "/": HomeContent,
  "/projects": ProjectsPage,
  "/research": ResearchPage,
  "/hobbies": HobbiesPage,
}

/** A real link that swaps tabs in place: new URL, no page load. */
export function TabLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        event.preventDefault()
        if (window.location.pathname !== href) window.history.pushState(null, "", href)
        window.scrollTo(0, 0)
      }}
      {...props}
    />
  )
}
