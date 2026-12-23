import { LEGAL_UPDATED, type LegalDocument } from '../lib/legal-documents'
import { SectionLink } from './section-link'

export function LegalArticle(props: {
  path: '/terms' | '/privacy'
  document: LegalDocument
}) {
  return (
    <main className='fa-legal'>
      <div className='fa-wrap fa-legal-layout'>
        <aside className='fa-legal-toc'>
          <div className='fa-eyebrow'>目录</div>
          <ol>
            {props.document.sections.map((section) => (
              <li key={section.id}>
                <SectionLink to={props.path} hash={section.id}>
                  {section.title}
                </SectionLink>
              </li>
            ))}
          </ol>
        </aside>
        <article>
          <h1 className='fa-legal-title'>{props.document.title}</h1>
          <p className='fa-legal-meta'>
            生效日期：{LEGAL_UPDATED} · 最近更新：{LEGAL_UPDATED}
          </p>
          {props.document.sections.map((section) => (
            <section key={section.id} id={section.id}>
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </main>
  )
}
