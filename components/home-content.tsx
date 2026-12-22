"use client"

import { useState } from "react"
import { ChevronDown, Linkedin, Github } from "lucide-react"
import { TabLink } from "@/components/tabs"
import { OrgLink } from "@/components/org-link"
import { PaloAltoClock } from "@/components/palo-alto-clock"
import { HedwigMark } from "@/components/hedwig-mark"

export function HomeContent() {
  const [isAwardsExpanded, setIsAwardsExpanded] = useState(false)
  const [isFellowshipsExpanded, setIsFellowshipsExpanded] = useState(false)

  const linkClass = "home__link"

  return (
    <div className="home__content">
      <h1 className="home__title mb-3.5">Neil Chandran</h1>

      <p>
        I study <strong>Computer Science</strong> and <strong>Mathematics</strong> at{" "}
        <OrgLink href="https://www.stanford.edu/" label="Stanford" />
        .
      </p>

      <p>
        Currently building{" "}
        <a
          href="https://hedwig-ai.com"
          target="_blank"
          rel="noopener noreferrer"
          className="mx-[0.2em] inline-flex items-baseline gap-[0.4em] whitespace-nowrap"
        >
          <HedwigMark />
          <span className={`hedwig-wordmark ${linkClass}`}>Hedwig</span>
        </a>{" "}
        and doing multimodal research at{" "}
        <OrgLink href="https://ai.stanford.edu/" label="SAIL" />
        .
      </p>

      <p>
        Before, I was the youngest intern at{" "}
        <OrgLink href="https://yougov.com/" label="YouGov" />
        , scouted for{" "}
        <OrgLink href="https://afore.vc/" label="Afore Capital" />{" "}
        ($500M AUM), helped with GTM and growth for{" "}
        <a href="https://www.perplexity.ai/" target="_blank" rel="noopener noreferrer" className={linkClass}>
          Perplexity
        </a>
        , and worked with the{" "}
        <OrgLink href="https://www.un.org/" label="United Nations" />{" "}
        as a Youth Advisor.
      </p>

      <p>
        I have done AI, government, policy, and tech research at the{" "}
        <OrgLink href="https://www.hoover.org/" label="Hoover Institution" />
        ,{" "}
        <OrgLink
          href="https://hsph.harvard.edu/"
          label="Harvard T.H. Chan School of Public Health"
        />
        ,{" "}
        <OrgLink href="https://www.ucsc.edu/" label="UC Santa Cruz" />
        , and{" "}
        <OrgLink href="https://fsi.stanford.edu/" label="Stanford FSI" />{" "}
        in partnership with{" "}
        <OrgLink href="https://about.meta.com/" label="Meta" />
        .
      </p>

      <div className="home__more">
        <div className="flex gap-6">
          <button onClick={() => setIsAwardsExpanded(!isAwardsExpanded)} aria-expanded={isAwardsExpanded}>
            Awards &amp; Honors
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isAwardsExpanded ? "rotate-180" : ""}`} />
          </button>
          <button onClick={() => setIsFellowshipsExpanded(!isFellowshipsExpanded)} aria-expanded={isFellowshipsExpanded}>
            Fellowships
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isFellowshipsExpanded ? "rotate-180" : ""}`} />
          </button>
        </div>

        {isAwardsExpanded && (
          <p>
            <a href="https://www.coca-colascholarsfoundation.org/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              Coca-Cola Scholar
            </a>
            ,{" "}
            <a href="https://treehacks.com/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              TreeHacks 1st Place: Sustainability Track
            </a>
            ,{" "}
            <a href="http://www.usaco.org/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              USA Computing Olympiad Gold
            </a>
            , U.S. Presidential Lifetime Achievement Award, MIT Solve Finalist, U.S. Presidential Scholar Finalist, Hershey Grant Recipient
          </p>
        )}

        {isFellowshipsExpanded && (
          <p>
            <a href="https://www.zfellows.com/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              Z Fellow
            </a>
            , Slavin Fellow, Grata Scholar, Hoover Student Fellow
          </p>
        )}
      </div>

      <p>
        I&apos;m based in Palo Alto, California, where it&apos;s currently <PaloAltoClock />.
      </p>

      <p>
        Reach out:{" "}
        <a href="mailto:neilchandran@stanford.edu" className={linkClass}>
          neilchandran@stanford.edu
        </a>
        .
      </p>

      <div className="home__nav">
        <nav className="flex gap-5">
          <TabLink href="/projects">Projects</TabLink>
          <TabLink href="/research">Research</TabLink>
          <TabLink href="/hobbies">Hobbies</TabLink>
        </nav>
        <div className="flex items-center gap-4">
          <a
            href="https://x.com/Ne1lChandran"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X (Twitter)"
          >
            <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a
            href="https://www.linkedin.com/in/neil-chandran-02aa69167/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
          >
            <Linkedin className="w-[18px] h-[18px]" />
          </a>
          <a
            href="https://github.com/NeilChandran"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            <Github className="w-[18px] h-[18px]" />
          </a>
        </div>
      </div>
    </div>
  )
}
