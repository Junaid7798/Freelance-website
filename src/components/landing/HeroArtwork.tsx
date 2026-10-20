import Image from 'next/image';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr/ArrowRight';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { Play } from '@phosphor-icons/react/dist/ssr/Play';
import type { ReactElement } from 'react';
import { LANDING_EXAMPLES } from '@/lib/landing/catalog';

export function HeroArtwork(): ReactElement {
  return <div className="hero-collection" data-motion-scene="collection">
    <div className="collection-orbit" aria-hidden="true" />
    <div className="collection-track">
      {LANDING_EXAMPLES.map((example, index) => <figure className={`hero-poster poster-${example.key}`} key={example.key}>
        <div className="poster-page" aria-hidden="true">
          <div className="poster-masthead"><span>flought.</span><ArrowUpRight size={14} /></div>
          <div className="poster-person">
            <Image src={example.avatar} width={72} height={72} alt="" sizes="72px" priority={index === 0} fetchPriority={index === 0 ? 'high' : undefined} />
            <div><strong>{example.name}</strong><span>{example.key === 'shop' ? 'Coffee. Company. Community.' : example.key === 'player' ? 'Music for the in-between.' : example.key === 'story' ? 'Finding a different perspective.' : 'Making good things, thoughtfully.'}</span></div>
          </div>
          <div className="poster-work">
            <Image src={example.artwork} width={360} height={260} alt="" sizes="(max-width: 768px) 42vw, 180px" />
            {example.key === 'player' && <span className="poster-play"><Play size={20} weight="fill" /></span>}
          </div>
          <div className="poster-destination"><span>{example.key === 'player' ? 'The latest release' : example.key === 'shop' ? 'Something good is brewing' : example.key === 'story' ? 'A moment, captured' : 'Selected work'}</span><ArrowUpRight size={15} /></div>
          <div className="poster-small-link"><span>{example.key === 'shop' ? 'Come say hello' : 'A little more about me'}</span><ArrowRight size={14} /></div>
        </div>
        <figcaption><strong>{example.label}</strong><span>{example.name} · Example page</span></figcaption>
      </figure>)}
    </div>
  </div>;
}
