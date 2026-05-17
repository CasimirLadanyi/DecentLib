import type { PropsWithChildren } from 'react'

export function SectionCard({ children }: PropsWithChildren) {
  return <section className="section-card">{children}</section>
}
