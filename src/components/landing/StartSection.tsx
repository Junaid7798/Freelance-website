import type { ReactElement } from 'react';
import Link from 'next/link';
import { LandingIcon } from './LandingIcon';

/** The closing call to action is the last thing before the footer; the Linktree importer lives with the questions above it. */
export function StartSection(): ReactElement {
  return <>
    <section className="landing-final" aria-labelledby="start-title" data-reveal>
      <div className="final-grain" aria-hidden="true" />
      <div className="landing-container final-inner">
        <h2 id="start-title">Your page,<br /><em>your way.</em></h2>
        <div className="final-side">
          <p>Start privately. Publish when it feels right.</p>
          <form className="final-claim" action="/studio" method="get">
            <input type="hidden" name="new" value="1" />
            <label className="final-field"><span aria-hidden="true">flought.com/</span><input name="handle" type="text" placeholder="yourname" aria-label="Your page address, flought.com/" maxLength={60} pattern="[A-Za-z0-9._\-]{1,60}" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" /></label>
            <button type="submit" className="landing-button">Claim your page <LandingIcon /></button>
          </form>
          <Link href="/templates" prefetch={false} className="landing-text-link">Browse templates <LandingIcon /></Link>
        </div>
      </div>
    </section>
  </>;
}
