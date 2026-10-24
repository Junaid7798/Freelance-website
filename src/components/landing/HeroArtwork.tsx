import Image from 'next/image';
import type { ReactElement } from 'react';
import { getTemplateMetadata } from '@/lib/templates/catalog';

const HERO_TEMPLATES = ['frame', 'persona', 'sound'] as const;

export function HeroArtwork(): ReactElement {
  return <div className="hero-collection" aria-label="Three illustrative pages made with Flought">
    <div className="collection-halo" aria-hidden="true" />
    <div className="collection-track">{HERO_TEMPLATES.map((id, index) => {
      const template = getTemplateMetadata(id);
      if (!template) return null;
      return <figure className={`hero-poster poster-${id}`} key={id}>
        <a href={`/?template=${id}#templates`} aria-label={`Explore the ${template.name} template`}>
          <div className="poster-browser" aria-hidden="true"><i /><i /><i /><span>flought / {template.id}</span></div>
          <Image src={template.thumbnail} alt={`${template.name}, an illustrative ${template.purpose.toLowerCase()} page`} width={390} height={650} unoptimized preload={index === 1} sizes="(max-width: 759px) 42vw, 240px" />
        </a><figcaption><strong>{template.name}</strong><span>{template.purpose}</span></figcaption>
      </figure>;
    })}</div>
    <span className="collection-note"><span aria-hidden="true">✳</span> A little more you.<br /><small>Illustrative creator pages</small></span>
  </div>;
}
