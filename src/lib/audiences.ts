import type { TemplateId } from './templates/catalog';
import type { WaitlistAudience } from './waitlist';

// Hand-written copy for the three audience pages. One entry per page, no generated variants. Prices, the trial
// length and the early-customer cap are not written here: the page reads them from the pricing catalog.
export const AUDIENCE_SLUGS = ['influencers', 'musicians', 'visual-makers'] as const;
export type AudienceSlug = (typeof AUDIENCE_SLUGS)[number] & WaitlistAudience;

export interface AudienceTemplate { id: TemplateId; angle: string }
export interface AudienceThing { title: string; body: string }
export interface AudienceQuestion { question: string; answer: string }

export interface AudiencePageContent {
  slug: AudienceSlug;
  label: string;
  metaTitle: string;
  metaDescription: string;
  shareDescription: string;
  eyebrow: string;
  headline: readonly [string, string];
  lede: string;
  primary: TemplateId;
  templatesHeading: string;
  templatesIntro: string;
  templates: readonly AudienceTemplate[];
  thingsHeading: string;
  things: readonly [AudienceThing, AudienceThing, AudienceThing];
  importHeading: string;
  importBody: string;
  faq: readonly AudienceQuestion[];
  waitlistHeading: string;
  waitlistBody: string;
}

export function isAudienceSlug(value: unknown): value is AudienceSlug {
  return typeof value === 'string' && (AUDIENCE_SLUGS as readonly string[]).includes(value);
}

export function audiencePath(slug: AudienceSlug): string {
  return `/for/${slug}`;
}

// The primary call to action: Studio opens on the chosen template and carries the audience tag.
export function audienceStudioHref(slug: AudienceSlug, template: TemplateId): string {
  return `/studio?new=1&template=${template}&audience=${slug}`;
}

export const AUDIENCE_PAGES: Record<AudienceSlug, AudiencePageContent> = {
  influencers: {
    slug: 'influencers',
    label: 'Influencers',
    metaTitle: 'A link in bio for influencers and creators',
    metaDescription: 'Give the people who find you on social something better than a list of buttons. Start from a template made for creators, bring your Linktree across, and try Pro for 14 days with no card.',
    shareDescription: 'A link in bio built to be looked at. Templates for creators, Linktree import, and a 14-day Pro trial with no card.',
    eyebrow: 'For influencers and creators',
    headline: ['The link in your bio,', 'built to be looked at.'],
    lede: 'Your posts get people to your profile. Give them a page that feels like you: your best content up front, your shop and partners close by, and an easy way to reach you.',
    primary: 'persona',
    templatesHeading: 'Three starting points for creators.',
    templatesIntro: 'Each one is a finished page you can open and scroll below. Your name, photo and links replace the example content when you start.',
    templates: [
      { id: 'persona', angle: 'A portrait-led front page with one featured story and a few chosen destinations. For the creator whose face is the brand.' },
      { id: 'canvas', angle: 'Large project tiles and a strong featured piece. For the creator whose best content deserves more than a thumbnail.' },
      { id: 'market', angle: 'Image-led products with direct links to wherever you already sell. For merch, picks and the things you recommend.' },
    ],
    thingsHeading: 'Three things your page does.',
    things: [
      { title: 'It gives your best work the front row.', body: 'A featured story or video sits above the rest, then your other destinations follow in the order you choose. Nobody has to scroll a wall of identical buttons.' },
      { title: 'It follows your calendar.', body: 'Schedule a link to appear when a launch, drop or campaign begins and to leave when it ends, so your bio is never out of date. Scheduled links are part of Pro.' },
      { title: 'It lets you keep the people who stop by.', body: 'Add an email sign-up to your page and export every address as a CSV file whenever you like. Subscriber export works on every plan, including after your trial.' },
    ],
    importHeading: 'Already on Linktree? Bring your links across.',
    importBody: 'Paste your Linktree address and your links arrive in a private draft, ready for you to restyle. Your Linktree stays exactly as it is until you decide to swap the link in your bio.',
    faq: [
      { question: 'How do I use it on Instagram or TikTok?', answer: 'Publish your page and you get an address like flought.com/yourname. Paste that address in your bio, the same way you would any other link.' },
      { question: 'Can I track what people do on my page?', answer: 'Pro includes traffic analytics for page views and link clicks, and lets you add Meta, TikTok and GA4 pixels. Without Pro your page still works; the analytics view is simply locked.' },
      { question: 'What happens when the 14-day trial ends?', answer: 'Your page stays live with a small Flought badge. You can still edit your text, swap your photo and keep up to 5 links, and you can still import from Linktree and export subscribers. Premium design controls, analytics, scheduling, a custom domain and extra links need Pro.' },
      { question: 'Do I need a card to try it?', answer: 'No. The trial is 14 days of Pro and asks for no card. You only enter payment details if you decide to subscribe.' },
      { question: 'Can I change my template later?', answer: 'Yes. Preview another template in Studio and apply it. Your content comes with you, so you can try a new look without starting again.' },
      { question: 'What does joining the waitlist do?', answer: 'It puts your email on a list for news about Flought for creators. You can also ask us to hold the handle you want. You do not need to join the waitlist to start a page; the button at the top opens Studio straight away.' },
    ],
    waitlistHeading: 'Not ready to build yet?',
    waitlistBody: 'Leave your email and we will write when there is news for creators. Add the handle you want and we will note it for you.',
  },
  musicians: {
    slug: 'musicians',
    label: 'Musicians and DJs',
    metaTitle: 'A link in bio for musicians and DJs',
    metaDescription: 'Put your release, your sets, your next show and your press kit on one page that looks like your music. Templates for musicians and DJs, Linktree import, and a 14-day Pro trial with no card.',
    shareDescription: 'A link in bio that sounds like your record. Templates for musicians and DJs, with a 14-day Pro trial and no card.',
    eyebrow: 'For musicians and DJs',
    headline: ['A link in bio that', 'sounds like your record.'],
    lede: 'Lead with the release, not a menu. One page for the track people should hear first, the shows they can still get to, and the press kit a promoter asks for.',
    primary: 'sound',
    templatesHeading: 'Three pages made for the way music travels.',
    templatesIntro: 'Open any of them and scroll the real page. The example artists are placeholders; your cover, name and links take their place.',
    templates: [
      { id: 'sound', angle: 'A record-sleeve introduction, a first listen and the next show. For the artist with a release to push this month.' },
      { id: 'press', angle: 'An editorial masthead, your biography, press assets and selected coverage. For the booking email that says, send me your press kit.' },
      { id: 'relay', angle: 'A broadcast-style page for the latest episode or mix, with the archive below. For DJs, residencies and shows that come out on a schedule.' },
    ],
    thingsHeading: 'Three things your page does.',
    things: [
      { title: 'It puts the music first.', body: 'Add a track people can play on the page, or embed Spotify, Apple Music, SoundCloud or YouTube. Your artwork sets the tone and the listening link is the first thing anyone sees.' },
      { title: 'It keeps your shows current.', body: 'Add a show with its date, venue and a link to wherever you sell tickets. Flought links out to your ticket seller; it does not sell tickets itself.' },
      { title: 'It keeps the people who came.', body: 'Add an email sign-up to your page and export the list as a CSV file at any time, on every plan. The list is yours to take wherever you send your newsletter.' },
    ],
    importHeading: 'Switching from Linktree? It takes a minute.',
    importBody: 'Paste your Linktree address and your links arrive in a private draft. Restyle it with Sound, Press or Relay, then swap the link in your bio when you are happy. Your Linktree stays untouched until then.',
    faq: [
      { question: 'Can I embed Spotify, Apple Music or SoundCloud?', answer: 'Yes. A media block can embed YouTube, Spotify, Apple Music and SoundCloud, and you can add a track people play straight from your page.' },
      { question: 'Do you sell tickets or music?', answer: 'No. Your page links to wherever you already sell tickets, merch and releases. Flought is the page that sends people there.' },
      { question: 'What happens when the 14-day trial ends?', answer: 'Your page stays live with a small Flought badge. You can still edit your text, swap your photo and keep up to 5 links, and you can still import from Linktree and export subscribers. Premium design controls, analytics, scheduling, a custom domain and extra links need Pro.' },
      { question: 'Do I need a card to try it?', answer: 'No. The trial is 14 days of Pro and asks for no card. You only enter payment details if you decide to subscribe.' },
      { question: 'Can I use my own domain?', answer: 'Yes, with Pro. Without it your page lives at flought.com with your handle.' },
      { question: 'What does joining the waitlist do?', answer: 'It puts your email on a list for news about Flought for musicians and DJs. You can also ask us to hold the handle you want. You do not need to join the waitlist to start a page; the button at the top opens Studio straight away.' },
    ],
    waitlistHeading: 'Not ready to build yet?',
    waitlistBody: 'Leave your email and we will write when there is news for musicians and DJs. Add the handle you want and we will note it for you.',
  },
  'visual-makers': {
    slug: 'visual-makers',
    label: 'Photographers, designers and illustrators',
    metaTitle: 'A link in bio for photographers, designers and illustrators',
    metaDescription: 'Show your work at full size and make it easy to hire you. Templates for photographers, designers, illustrators and filmmakers, Linktree import, and a 14-day Pro trial with no card.',
    shareDescription: 'Let the work do the talking. Templates for photographers, designers and illustrators, with a 14-day Pro trial and no card.',
    eyebrow: 'For photographers, designers and illustrators',
    headline: ['Let the work do the talking.', 'Then take the enquiry.'],
    lede: 'Your pictures, projects and films at a size that does them justice, with a clear next step for the client who has just seen them.',
    primary: 'frame',
    templatesHeading: 'Three ways to hang your work.',
    templatesIntro: 'These are the real pages, not pictures of pages. Open one and scroll it; your own images replace the examples when you start.',
    templates: [
      { id: 'frame', angle: 'A cinematic cover and image-led projects with the photographs given room. For photographers who want the picture to arrive first.' },
      { id: 'canvas', angle: 'Graphic project tiles, a strong featured piece and a considered studio introduction. For designers and illustrators with a point of view.' },
      { id: 'motion', angle: 'A cinematic introduction, a featured film and the stories behind it. For filmmakers and anyone whose work moves.' },
    ],
    thingsHeading: 'Three things your page does.',
    things: [
      { title: 'It shows the work at size.', body: 'A full-width cover and image-led projects replace a grid of tiny thumbnails. Pick the one piece that opens the page and the rest follow behind it.' },
      { title: 'It makes the next step obvious.', body: 'Add a booking or enquiry link, a WhatsApp chat button or a mailing-list sign-up under your best work, so the person who likes it knows how to get in touch.' },
      { title: 'It holds stills and film together.', body: 'Embed a YouTube film next to your photographs or project images, so a showreel and a portfolio live at the same address.' },
    ],
    importHeading: 'Switching from Linktree? It takes a minute.',
    importBody: 'Paste your Linktree address and your links arrive in a private draft. Restyle it with Frame, Canvas or Motion, then swap the link in your bio when you are happy. Your Linktree stays untouched until then.',
    faq: [
      { question: 'Can I use it as a portfolio?', answer: 'Yes. Each project can have its own image or film and a link to a longer case study elsewhere. After the trial you keep up to 5 links; Pro has no limit on links.' },
      { question: 'Can I sell prints or commissions through it?', answer: 'Your page links to wherever you already take orders, bookings or payments. Flought does not process sales itself.' },
      { question: 'What happens when the 14-day trial ends?', answer: 'Your page stays live with a small Flought badge. You can still edit your text, swap your photo and keep up to 5 links, and you can still import from Linktree and export subscribers. Premium design controls, analytics, scheduling, a custom domain and extra links need Pro.' },
      { question: 'Do I need a card to try it?', answer: 'No. The trial is 14 days of Pro and asks for no card. You only enter payment details if you decide to subscribe.' },
      { question: 'Can I use my own domain?', answer: 'Yes, with Pro. Without it your page lives at flought.com with your handle.' },
      { question: 'What does joining the waitlist do?', answer: 'It puts your email on a list for news about Flought for photographers, designers and illustrators. You can also ask us to hold the handle you want. You do not need to join the waitlist to start a page; the button at the top opens Studio straight away.' },
    ],
    waitlistHeading: 'Not ready to build yet?',
    waitlistBody: 'Leave your email and we will write when there is news for photographers, designers and illustrators. Add the handle you want and we will note it for you.',
  },
};
