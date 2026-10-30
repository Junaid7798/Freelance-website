import type { ReactElement } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/metadata';
import { LegalContact, LegalOperator, LegalPage, LegalSection } from '@/components/legal/LegalPage';
import '@/components/account/account.css';
import '../../legal.css';

export const metadata = pageMetadata({
  title: 'Copyright and DMCA policy',
  description: 'How to report copyright infringement on a Flought page, how creators can send a counter-notice, and our repeat-infringer policy.',
  canonicalPath: '/terms/copyright',
});

const S = {
  scope: { id: 'scope', title: 'Scope' },
  notice: { id: 'notice', title: 'Filing a copyright notice' },
  after: { id: 'what-happens', title: 'What happens next' },
  counter: { id: 'counter-notice', title: 'Filing a counter-notice' },
  repeat: { id: 'repeat-infringers', title: 'Repeat infringers' },
  misuse: { id: 'misuse', title: 'False claims' },
  trademarks: { id: 'trademarks', title: 'Trademarks and other rights' },
  contact: { id: 'contact', title: 'Where to send notices' },
} as const;

export default function CopyrightPage(): ReactElement {
  return (
    <LegalPage
      title="Copyright and DMCA policy"
      current="/terms/copyright"
      contents={Object.values(S)}
      intro={<p>Flought respects intellectual property and expects creators to do the same. This policy is part of our <Link href="/terms">Terms of service</Link> and follows the notice-and-takedown process of the US Digital Millennium Copyright Act (17 U.S.C. &sect; 512). We apply the same process to notices under similar laws elsewhere, including India&apos;s Information Technology rules.</p>}
    >
      <LegalSection {...S.scope}>
        <p>This process covers content hosted by Flought: text, images and media on a published page. If the problem is on a site a Flought page links to, please also contact that site, because only it can remove the material itself. We can remove the link.</p>
      </LegalSection>

      <LegalSection {...S.notice}>
        <p>If you own a copyright, or are authorised to act for the owner, and believe a Flought page infringes it, send a written notice that includes:</p>
        <ul>
          <li>Your physical or electronic signature.</li>
          <li>The copyrighted work you say is infringed, or a representative list if there are several.</li>
          <li>The Flought page address (flought.com/handle) and enough detail to find the material on it.</li>
          <li>Your name, postal address, telephone number and email address.</li>
          <li>A statement that you have a good-faith belief that the use is not authorised by the copyright owner, its agent or the law.</li>
          <li>A statement that the information in the notice is accurate and, under penalty of perjury, that you are the owner or authorised to act on the owner&apos;s behalf.</li>
        </ul>
        <p>Before sending a notice, consider whether the use could be fair use or fair dealing. Incomplete notices may delay action.</p>
      </LegalSection>

      <LegalSection {...S.after}>
        <p>When we receive a complete notice, we act promptly to remove or disable access to the material. We tell the creator, and share a copy of the notice with them, which includes the complainant&apos;s contact details.</p>
      </LegalSection>

      <LegalSection {...S.counter}>
        <p>If your content was removed and you believe it was a mistake or misidentification, or you have permission to use it, you can send a counter-notice that includes:</p>
        <ul>
          <li>Your physical or electronic signature.</li>
          <li>The material that was removed and where it appeared before removal.</li>
          <li>A statement under penalty of perjury that you have a good-faith belief the material was removed as a result of mistake or misidentification.</li>
          <li>Your name, address and telephone number, and a statement that you consent to the jurisdiction of the federal district court for your address (or, if you are outside the United States, any judicial district in which Flought may be found), and that you will accept service of process from the person who filed the original notice or their agent.</li>
        </ul>
        <p>We forward a complete counter-notice to the person who filed the original notice. Unless they tell us within 10 to 14 business days that they have filed a court action to stop the infringement, we may restore the material.</p>
      </LegalSection>

      <LegalSection {...S.repeat}>
        <p>We close the accounts of repeat infringers in appropriate circumstances. An account that receives valid notices for separate infringements on three occasions, which are not withdrawn or successfully countered, will normally be closed, and we may close an account sooner for a clear or serious infringement.</p>
      </LegalSection>

      <LegalSection {...S.misuse}>
        <p>Under US law, anyone who knowingly misrepresents that material is infringing, or that it was removed by mistake, may be liable for damages. Do not use this process to remove content you simply disagree with.</p>
      </LegalSection>

      <LegalSection {...S.trademarks}>
        <p>For trademark misuse, impersonation or other rights such as privacy or publicity, contact us with the page address, the right concerned and evidence that you hold it. We handle these under our <Link href="/terms/acceptable-use">Acceptable use policy</Link>.</p>
      </LegalSection>

      <LegalSection {...S.contact}>
        <p>Flought is operated by <LegalOperator />. We have not registered a designated agent with the US Copyright Office, and we review notices from anywhere in the world. Contact us at <LegalContact /> to send a copyright notice or counter-notice, and we will confirm where to send the signed written version. Please mark it &quot;Copyright notice&quot; or &quot;Counter-notice&quot;.</p>
      </LegalSection>
    </LegalPage>
  );
}
