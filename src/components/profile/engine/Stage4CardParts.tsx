import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import type { FlagshipId } from './theme';
import type { BlockPlan } from './stage4Layout';

export type Stage4CardProps = Readonly<{
  template: FlagshipId;
  block: ProfileBlock;
  image?: string;
  onImageError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
  copy: ReactElement;
  price: ReactElement | null;
  arrow: ReactElement | null;
  compact: boolean;
  firstRelease?: boolean;
  firstVisual: boolean;
  ordinal: number;
  plan?: BlockPlan;
}>;

type ArtworkProps = Pick<Stage4CardProps, 'image' | 'onImageError' | 'imageRef'>;
type ActionProps = Pick<Stage4CardProps, 'price' | 'arrow'>;
type CopyProps = ActionProps & Pick<Stage4CardProps, 'copy'>;
type Named = { readonly className: string };
type WithAction = { readonly actionClassName: string };

export function Artwork({ image, onImageError, imageRef, className, width = 1200, height = 900 }: ArtworkProps & Named & { readonly width?: number; readonly height?: number }): ReactElement | null {
  if (!image) return null;
  return <SafeImage src={image} alt="" width={width} height={height} className={className} onError={onImageError} imageRef={imageRef} />;
}

export function CardAction({ className, price, arrow }: ActionProps & Named): ReactElement {
  return <div className={className}>{price}{arrow}</div>;
}

export function CopyActionCard({ className, actionClassName, copy, ...action }: CopyProps & Named & WithAction): ReactElement {
  return <div className={className}>{copy}<CardAction {...action} className={actionClassName} /></div>;
}

export function CardCaption({ copy, actionClassName, leading, ...action }: CopyProps & WithAction & { readonly leading?: ReactElement }): ReactElement {
  return <figcaption>{leading}{copy}<CardAction {...action} className={actionClassName} /></figcaption>;
}

export function ArtworkFigure({ className, imageClassName, actionClassName, ...props }: ArtworkProps & CopyProps & Named & WithAction & { readonly imageClassName: string }): ReactElement {
  return <figure className={className}>
    <Artwork {...props} className={imageClassName} width={1200} height={800} />
    <CardCaption {...props} actionClassName={actionClassName} />
  </figure>;
}

export function CopyArtwork({ className, imageClassName, copy, ...artwork }: ArtworkProps & Pick<Stage4CardProps, 'copy'> & Named & { readonly imageClassName: string }): ReactElement {
  return <div className={className}>{copy}<Artwork {...artwork} className={imageClassName} width={600} height={400} /></div>;
}
