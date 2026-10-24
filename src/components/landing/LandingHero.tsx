import type { ReactElement } from 'react';
import { getTemplateMetadata } from '@/lib/templates/catalog';
import { HeroStage, type HeroStagePage } from './HeroStage';
import './hero-stage.css';

const STAGES = [
  { id: 'persona', stage: '#A5472B' },
  { id: 'frame', stage: '#15191F' },
  { id: 'sound', stage: '#27226B' },
  { id: 'table', stage: '#3E4A2C' },
  { id: 'gather', stage: '#5A2A63' },
] as const;

export function LandingHero(): ReactElement {
  const pages = STAGES.flatMap(({ id, stage }): HeroStagePage[] => {
    const template = getTemplateMetadata(id);
    return template ? [{ id, stage, name: template.name, purpose: template.purpose, thumbnail: template.thumbnail }] : [];
  });
  return <section className="landing-hero" aria-labelledby="landing-title"><HeroStage pages={pages} /></section>;
}
