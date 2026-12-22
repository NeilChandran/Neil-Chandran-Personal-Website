"use client"

import { usePathname } from "next/navigation"
import { TabLink } from "@/components/tabs"

const LINKS = [
  ["/", "Home"],
  ["/projects", "Projects"],
  ["/research", "Research"],
  ["/hobbies", "Hobbies"],
] as const

/** Links for the inner pages; the landing page carries its own. */
export function Navigation({ at }: { at?: string }) {
  const current = usePathname()
  const pathname = at ?? current
  if (pathname === "/") return null
  return (
    <nav className="home__tabs">
      {LINKS.map(([href, label]) => (
        <TabLink key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {label}
        </TabLink>
      ))}
    </nav>
  )
}
