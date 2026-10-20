import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';
import { LinkSimple } from '@phosphor-icons/react/dist/ssr/LinkSimple';
import type { ReactElement } from 'react';

export function PublishingStory(): ReactElement {
  return <section id="how-it-works" className="publishing-story" data-motion-scene="publishing" aria-labelledby="publishing-title">
    <div className="publishing-layout landing-container">
      <div className="publishing-copy">
        <h2 id="publishing-title">A page that<br />comes together.<br />Like you do.</h2>
        <p>Start with a style. Add the things that matter. Make every detail your own, then give your world one address.</p>
        <Link className="landing-text-link" href="/studio?new=1">Find your starting point<ArrowUpRight size={19} /></Link>
      </div>
      <figure className="publishing-art">
        <div className="publish-settings publish-layer" aria-hidden="true">
          <div className="mini-panel-heading">A few personal touches<ArrowUpRight size={16} /></div>
          <div className="mini-setting"><span>Color</span><div className="mini-swatches"><i /><i /><i /></div></div>
          <div className="mini-setting"><span>Typography</span><strong>Aa <span>Geist</span></strong></div>
          <div className="mini-setting"><span>Shape</span><div className="mini-shapes"><i /><i /><i /></div></div>
        </div>
        <div className="publish-profile publish-layer" aria-hidden="true">
          <Image src="/showcase/stack-avatar.webp" alt="" width={76} height={76} unoptimized />
          <strong>Ari Lane</strong><span>Good ideas. Thoughtfully made.</span>
          <div className="mini-profile-link">Selected work<ArrowUpRight size={16} /></div>
          <div className="mini-profile-link">Notes from the studio<ArrowUpRight size={16} /></div>
          <div className="mini-profile-link">A good idea, occasionally<EnvelopeSimple size={16} /></div>
        </div>
        <div className="publish-address publish-layer" aria-hidden="true"><LinkSimple size={19} /><span>flought / your-world</span><span className="mini-published"><Check size={14} weight="bold" />Published</span></div>
        <figcaption>An example of a page taking shape, from draft to published.</figcaption>
      </figure>
    </div>
    <div className="publishing-details landing-container">
      <div><h3>More than a list of links.</h3><p>Your projects, music, videos, opening hours and next big thing. Give every part of your world a place.</p></div>
      <div><h3>A connection worth keeping.</h3><p>Add a newsletter signup, collect subscribers through your published page, and export your audience with Pro when you need it.</p></div>
    </div>
  </section>;
}
