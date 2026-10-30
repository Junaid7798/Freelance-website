import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { LegalContact, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../../legal.css';

export const metadata = pageMetadata({
  title: 'Acceptable use policy',
  description: 'What you may not publish or do with Flought, how to report a page, and how we enforce the rules.',
  canonicalPath: '/terms/acceptable-use',
});

const S = {
  illegal: { id: 'illegal', title: 'Illegal content and activity' },
  harm: { id: 'hate-harassment', title: 'Hate, harassment and violence' },
  security: { id: 'malware-phishing', title: 'Malware, phishing and security abuse' },
  spam: { id: 'spam', title: 'Spam and manipulation' },
  adult: { id: 'adult-content', title: 'Adult content' },
  ip: { id: 'intellectual-property', title: 'Intellectual property' },
  impersonation: { id: 'impersonation', title: 'Impersonation and deception' },
  affiliate: { id: 'affiliate-links', title: 'Affiliate, sponsored and product links' },
  goods: { id: 'prohibited-goods', title: 'Prohibited goods and services' },
  privacy: { id: 'others-data', title: 'Other people’s personal data' },
  platform: { id: 'platform-abuse', title: 'Abusing the service' },
  report: { id: 'report', title: 'Reporting a page' },
  enforcement: { id: 'enforcement', title: 'How we enforce' },
} as const;

export default function AcceptableUsePage(): ReactElement {
  return (
    <LegalPage
      title="Acceptable use policy"
      current="/terms/acceptable-use"
      contents={Object.values(S)}
      intro={<p>This policy is part of our <Link href="/terms">Terms of service</Link>. It applies to everything on a page published with Flought: text, images, links, products, embeds and forms, and to how you use Studio and our systems. Linking to something counts the same as hosting it.</p>}
    >
      <LegalSection {...S.illegal}>
        <ul>
          <li>Content or activity that is illegal where you are, where Flought operates, or where it is aimed.</li>
          <li>Child sexual abuse material, or any sexualisation of minors. We report it to the authorities.</li>
          <li>Terrorist or violent extremist content, or support for such groups.</li>
          <li>Promotion of self-harm or suicide, or content that encourages eating disorders.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.harm}>
        <ul>
          <li>Attacks, threats or incitement to violence or discrimination against people based on race, ethnicity, national origin, caste, religion, sex, gender identity, sexual orientation, disability, age, serious disease or similar characteristics.</li>
          <li>Harassment, bullying, stalking, or sharing someone&apos;s private information (doxxing).</li>
          <li>Sexual content shared without the consent of the person shown, including fakes.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.security}>
        <ul>
          <li>Links to, or hosting of, malware, spyware, ransomware or unwanted software.</li>
          <li>Phishing, credential collection, fake login pages, or forms that request passwords, card numbers, government IDs or one-time codes.</li>
          <li>Probing, scanning, overloading or bypassing the security, rate limits or plan limits of Flought, or using another account without permission.</li>
          <li>Hiding a link&apos;s real destination to slip past safety checks, such as chains of redirects to blocked content.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.spam}>
        <ul>
          <li>Sending unsolicited messages that advertise a Flought page, or creating pages in bulk or automatically.</li>
          <li>Adding people to a subscriber list without their agreement, or importing purchased or scraped lists.</li>
          <li>Fake engagement, click farms, or inflating traffic or click counts.</li>
          <li>Pyramid schemes, &quot;get rich quick&quot; schemes, and misleading financial or investment promotions.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.adult}>
        <p>No pornography or sexually explicit images or video on Flought pages, and no links that go directly to explicit material. Artistic nudity, sex education and health information are allowed if they are not explicit. Do not aim age-restricted products or content at people under 18.</p>
      </LegalSection>

      <LegalSection {...S.ip}>
        <p>Only publish content you own or have permission to use. No pirated software, music, films, books, courses or fonts, no links to unlicensed streams or downloads, and no counterfeit goods or misuse of other people&apos;s trademarks. Copyright owners can use our <Link href="/terms/copyright">Copyright and DMCA policy</Link>.</p>
      </LegalSection>

      <LegalSection {...S.impersonation}>
        <ul>
          <li>Pretending to be another person, brand or organisation, or implying an affiliation or endorsement that does not exist. Parody and fan pages must say so clearly.</li>
          <li>Using a handle, name or logo to mislead visitors, or squatting on handles to sell them.</li>
          <li>Fake reviews, fake giveaways or fake urgency.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.affiliate}>
        <ul>
          <li>Mark every affiliate, sponsored, paid or gifted item accurately. Do not mark a paid promotion as an ordinary link.</li>
          <li>Do not disguise affiliate links, hide where a link goes, or send visitors to a different product than the one shown.</li>
          <li>Keep prices, discounts, availability and claims about products accurate and current, and follow the rules of the affiliate programmes you use.</li>
          <li>No false health, medical, financial or earnings claims.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.goods}>
        <p>You may not use a Flought page to sell, promote or facilitate:</p>
        <ul>
          <li>Illegal drugs, drug paraphernalia, or prescription medicines without a prescription.</li>
          <li>Weapons, firearms, ammunition, explosives or their parts, or instructions to make them.</li>
          <li>Stolen goods, counterfeit products, fake documents or IDs.</li>
          <li>Unlicensed gambling, betting or lotteries.</li>
          <li>Hacking services, account sales, followers or reviews for sale.</li>
          <li>Human trafficking, sexual services or escorting.</li>
          <li>Endangered wildlife products, or anything else that is illegal to sell where it is offered.</li>
          <li>Tobacco, vaping or alcohol to people below the legal age, or without the warnings the law requires.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.privacy}>
        <p>Do not publish other people&apos;s personal data without a lawful reason, and do not collect visitors&apos; data in ways they would not expect. If you collect emails or add pixels, tell visitors what you do with their data and get any consent the law requires.</p>
      </LegalSection>

      <LegalSection {...S.platform}>
        <ul>
          <li>Reselling Flought, or running pages for others in a way that avoids plan limits.</li>
          <li>Scraping Flought at scale, or copying our templates or code into another product.</li>
          <li>Using Flought to host files or content unrelated to a creator page.</li>
        </ul>
      </LegalSection>

      <LegalSection {...S.report}>
        <p>To report a page, contact us at <LegalContact /> with the page address and what is wrong. For copyright, follow the <Link href="/terms/copyright">copyright notice process</Link>. If someone is in immediate danger, contact your local emergency services first.</p>
      </LegalSection>

      <LegalSection {...S.enforcement}>
        <p>We review reports and may act on our own findings. Depending on how serious the problem is, we may ask you to fix it, remove a block or image, hide a link, unpublish a page, limit features, or suspend or close the account. For serious harm, such as malware, phishing, child sexual abuse material or credible threats, we act without notice and may report to the authorities. Otherwise we will usually tell you what we did and why. If you think we made a mistake, contact us and we will review it.</p>
        <p>We are not required to monitor every page, and not acting on a page is not approval of it.</p>
      </LegalSection>
    </LegalPage>
  );
}
