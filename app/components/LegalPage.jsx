import { SiteShell } from '@/components/SiteShell';
import { getDictionary } from '@/content/portfolio';

export function LegalPage({ locale }) {
  const copy = getDictionary(locale).legal;

  return (
    <SiteShell locale={locale}>
      <main id='main-content' className='legal'>
        <div className='container legal-container'>
          <span className='eyebrow'>{copy.eyebrow}</span>
          <h1>{copy.title}</h1>
          <p className='legal-intro'>{copy.intro}</p>
          {copy.sections.map(([heading, paragraphs]) => (
            <section key={heading} className='legal-section'>
              <h2>{heading}</h2>
              {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
          <p className='legal-updated'>{copy.updated}</p>
        </div>
      </main>
    </SiteShell>
  );
}
