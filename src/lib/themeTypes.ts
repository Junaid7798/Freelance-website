import type { TemplateCompositionId } from './templates/composition';
import type { ExtendedFontId } from './extendedFontCatalog';

export type BgStyle = 'solid' | 'gradient' | 'image' | 'blur' | 'mesh';
export type ButtonStyle = 'fill' | 'outline' | 'glass' | 'hard-shadow' | 'soft-shadow';
export type ButtonShape = 'pill' | 'rounded' | 'square' | 'rounded-lg';
export type FontId = 'geist' | 'inter' | 'playfair' | 'space-grotesk' | 'dm-serif' | 'jetbrains' | 'outfit' | 'crimson'
  | 'instrument-serif' | 'fraunces' | 'big-shoulders' | ExtendedFontId;
export type SocialIconStyle = 'circle' | 'pill' | 'minimal' | 'colored';
export type ProfileLayout = 'centered' | 'left-aligned' | 'card';
export type ContentLayout = 'stack' | 'grid' | 'editorial' | 'directory' | 'agenda';
export const PRESENTATIONS = ['portrait', 'portfolio', 'publication', 'media', 'hospitality', 'commerce', 'poster', 'professional'] as const;
export type Presentation = typeof PRESENTATIONS[number];
export const MESH_VARIANTS = ['mesh', 'blobs', 'haze'] as const;
export type MeshVariant = typeof MESH_VARIANTS[number];
export const MESH_MOTIONS = ['still', 'settle'] as const;
export type MeshMotion = typeof MESH_MOTIONS[number];
export type VisualEffect = 'none' | 'sparkle' | 'gradient-shift' | 'glow';

export interface ThemeConfig {
  designRevision?: string;
  reduceEffects?: boolean;
  composition?: TemplateCompositionId;
  presentation?: Presentation;
  contentLayout?: ContentLayout;
  productView?: 'showcase' | 'compact' | 'price-list';
  catalogImageMode?: 'auto' | 'hide';
  catalogDensity?: 'comfortable' | 'compact';
  catalogPosition?: 'before' | 'after';
  coverImageUrl?: string;
  showTitle?: boolean;
  showBio?: boolean;
  socialPosition?: 'above' | 'below';
  textSize?: 'small' | 'medium' | 'large';
  headerLayout?: 'classic' | 'hero' | 'banner';
  avatarSize?: 'small' | 'medium' | 'large';
  bgPosition?: string;
  density?: 'compact' | 'comfortable';
  contentWidth?: 'compact' | 'comfortable' | 'wide';
  // Core
  accentColor?: string;
  glassmorphism?: boolean;
  badgeEnabled?: boolean;

  // Background
  bgStyle?: BgStyle;
  bgColor?: string;
  bgGradient?: string;
  bgImageUrl?: string;
  bgFromBrand?: 'fill' | 'wash' | 'photo' | 'logo';
  logoUrl?: string;
  bgBlur?: number;
  bgOverlayOpacity?: number;
  /** Mesh background: 2-4 comma-joined lowercase #rrggbb stops, kept when bgStyle changes like bgGradient. */
  bgMeshColors?: string;
  bgMeshVariant?: MeshVariant;
  bgMeshScale?: number;
  bgMeshIntensity?: number;
  bgMeshMotion?: MeshMotion;
  bgMeshSeed?: number;

  // Buttons
  buttonStyle?: ButtonStyle;
  buttonShape?: ButtonShape;
  buttonColor?: string;
  buttonTextColor?: string;
  buttonBorderColor?: string;

  // Typography
  fontFamily?: FontId;
  titleFontFamily?: FontId;
  titleColor?: string;
  bioColor?: string;

  // Profile Layout
  profileLayout?: ProfileLayout;
  avatarShape?: 'circle' | 'rounded' | 'square';
  avatarBorderColor?: string;
  showVerifiedBadge?: boolean;

  // Social Icons
  socialIconStyle?: SocialIconStyle;
  socialIconColor?: string;

  // Effects
  visualEffect?: VisualEffect;
  animateEntrance?: boolean;

  // Theme preset ID (for quick-apply)
  themePresetId?: string;
}

