type OrgLinkProps = {
  href: string
  label: string
  className?: string
}

export function OrgLink({ href, label, className }: OrgLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`home__link ${className ?? ""}`}
    >
      {label}
    </a>
  )
}
