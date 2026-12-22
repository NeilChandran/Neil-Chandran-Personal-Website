import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"

const LINKS = [
  ["/", "Home"],
  ["/projects", "Projects"],
  ["/research", "Research"],
  ["/hobbies", "Hobbies"],
] as const

/** Top bar for the inner pages; the landing page carries its own links. */
export function Navigation() {
  return (
    <nav className="py-6">
      <div className="max-w-2xl mx-auto px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="text-foreground/70 hover:text-foreground text-sm">
              {label}
            </Link>
          ))}
        </div>
        <ThemeToggle className="p-2 rounded-full border border-border hover:bg-muted" />
      </div>
    </nav>
  )
}
