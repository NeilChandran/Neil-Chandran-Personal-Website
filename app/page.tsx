import { FoothillsScene } from "@/components/foothills-scene"
import { HomeContent } from "@/components/home-content"
import { ThemeToggle } from "@/components/theme-toggle"
import { VisitorCounter } from "@/components/visitor-counter"

export default function Page() {
  return (
    <div className="home">
      <FoothillsScene contentId="home-content" />
      <main className="home__main">
        <HomeContent />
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
