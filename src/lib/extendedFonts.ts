import {
  Abril_Fatface,
  Anton,
  Archivo_Black,
  Bebas_Neue,
  Bitter,
  Bricolage_Grotesque,
  Caveat,
  Cinzel,
  Cormorant_Garamond,
  DM_Mono,
  DM_Sans,
  Dancing_Script,
  EB_Garamond,
  Figtree,
  Gloock,
  IBM_Plex_Mono,
  Instrument_Sans,
  Lexend,
  Libre_Baskerville,
  Lora,
  Manrope,
  Marcellus,
  Montserrat,
  Newsreader,
  Oswald,
  Plus_Jakarta_Sans,
  Poppins,
  Rubik,
  Sora,
  Source_Serif_4,
  Space_Mono,
  Syne,
  Unbounded,
  Urbanist,
  Work_Sans,
  Young_Serif,
} from 'next/font/google';
import { EXTENDED_FONT_IDS, type ExtendedFontId } from './extendedFontCatalog';

// One next/font call per typeface: the compiler needs every option written out as a literal. Weights are listed only for fonts that are not variable.

const ManropeFont = Manrope({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-manrope' });
const DMSansFont = DM_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-dm-sans' });
const PlusJakartaSansFont = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-plus-jakarta-sans' });
const SoraFont = Sora({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-sora' });
const PoppinsFont = Poppins({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-poppins', weight: ['400', '500', '600', '700'] });
const MontserratFont = Montserrat({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-montserrat' });
const WorkSansFont = Work_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-work-sans' });
const RubikFont = Rubik({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-rubik' });
const LexendFont = Lexend({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-lexend' });
const FigtreeFont = Figtree({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-figtree' });
const BricolageGrotesqueFont = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bricolage-grotesque' });
const UrbanistFont = Urbanist({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-urbanist' });
const InstrumentSansFont = Instrument_Sans({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-instrument-sans' });
const LoraFont = Lora({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-lora' });
const CormorantGaramondFont = Cormorant_Garamond({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-cormorant-garamond' });
const LibreBaskervilleFont = Libre_Baskerville({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-libre-baskerville' });
const EBGaramondFont = EB_Garamond({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-eb-garamond' });
const NewsreaderFont = Newsreader({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-newsreader' });
const SourceSerif4Font = Source_Serif_4({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-source-serif' });
const BitterFont = Bitter({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bitter' });
const YoungSerifFont = Young_Serif({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-young-serif', weight: '400' });
const GloockFont = Gloock({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-gloock', weight: '400' });
const AntonFont = Anton({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-anton', weight: '400' });
const BebasNeueFont = Bebas_Neue({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-bebas-neue', weight: '400' });
const AbrilFatfaceFont = Abril_Fatface({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-abril-fatface', weight: '400' });
const UnboundedFont = Unbounded({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-unbounded' });
const ArchivoBlackFont = Archivo_Black({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-archivo-black', weight: '400' });
const OswaldFont = Oswald({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-oswald' });
const SyneFont = Syne({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-syne' });
const CinzelFont = Cinzel({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-cinzel' });
const MarcellusFont = Marcellus({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-marcellus', weight: '400' });
const CaveatFont = Caveat({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-caveat' });
const DancingScriptFont = Dancing_Script({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-dancing-script' });
const SpaceMonoFont = Space_Mono({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-space-mono', weight: ['400', '700'] });
const IBMPlexMonoFont = IBM_Plex_Mono({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-ibm-plex-mono', weight: ['400', '500', '600'] });
const DMMonoFont = DM_Mono({ subsets: ['latin'], display: 'swap', preload: false, variable: '--font-dm-mono', weight: ['400', '500'] });

/** The class that defines each typeface's CSS variable. Apply it only where the font is used. */
export const EXTENDED_FONT_CLASS: Record<ExtendedFontId, string> = {
  'manrope': ManropeFont.variable,
  'dm-sans': DMSansFont.variable,
  'plus-jakarta-sans': PlusJakartaSansFont.variable,
  'sora': SoraFont.variable,
  'poppins': PoppinsFont.variable,
  'montserrat': MontserratFont.variable,
  'work-sans': WorkSansFont.variable,
  'rubik': RubikFont.variable,
  'lexend': LexendFont.variable,
  'figtree': FigtreeFont.variable,
  'bricolage-grotesque': BricolageGrotesqueFont.variable,
  'urbanist': UrbanistFont.variable,
  'instrument-sans': InstrumentSansFont.variable,
  'lora': LoraFont.variable,
  'cormorant-garamond': CormorantGaramondFont.variable,
  'libre-baskerville': LibreBaskervilleFont.variable,
  'eb-garamond': EBGaramondFont.variable,
  'newsreader': NewsreaderFont.variable,
  'source-serif': SourceSerif4Font.variable,
  'bitter': BitterFont.variable,
  'young-serif': YoungSerifFont.variable,
  'gloock': GloockFont.variable,
  'anton': AntonFont.variable,
  'bebas-neue': BebasNeueFont.variable,
  'abril-fatface': AbrilFatfaceFont.variable,
  'unbounded': UnboundedFont.variable,
  'archivo-black': ArchivoBlackFont.variable,
  'oswald': OswaldFont.variable,
  'syne': SyneFont.variable,
  'cinzel': CinzelFont.variable,
  'marcellus': MarcellusFont.variable,
  'caveat': CaveatFont.variable,
  'dancing-script': DancingScriptFont.variable,
  'space-mono': SpaceMonoFont.variable,
  'ibm-plex-mono': IBMPlexMonoFont.variable,
  'dm-mono': DMMonoFont.variable,
};

/** Class names for the extended fonts a page actually uses (heading and body), so a page never carries the whole library. */
export function extendedFontClasses(...ids: readonly (string | undefined)[]): string {
  const used = new Set(ids.filter((id): id is ExtendedFontId => Boolean(id) && (EXTENDED_FONT_IDS as readonly string[]).includes(id as string)));
  return [...used].map(id => EXTENDED_FONT_CLASS[id]).join(' ');
}

/** Every extended font, for the Studio editor where the font picker previews them all. */
export const ALL_EXTENDED_FONT_CLASSES = Object.values(EXTENDED_FONT_CLASS).join(' ');

/** The same classes with a leading space, or nothing at all, so a page that uses no extended font keeps its markup byte for byte. */
export function extendedFontSuffix(...ids: readonly (string | undefined)[]): string {
  const classes = extendedFontClasses(...ids);
  return classes ? ` ${classes}` : '';
}
