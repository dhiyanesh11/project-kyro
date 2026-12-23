import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MIN_ACCOUNT_AGE } from '@ark/shared';
import { ButtonLink } from '../components/ui';
import { CONTACT_EMAIL, INSTAGRAM, OPERATOR } from '../lib/site';
import s from './Page.module.css';

const UPDATED = '22 December 2026';
const ADS_ON = !!import.meta.env.VITE_ADSENSE_CLIENT;

function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  ) : (
    <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
      @storiesbykyro on Instagram
    </a>
  );
}

function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className={`container ${s.legal}`}>
      <header className={s.pageHead}>
        <h1>{title}</h1>
        <p>{intro}</p>
        <p className={s.updated}>Last changed {UPDATED}</p>
      </header>
      {children}
    </div>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Privacy" intro="We keep as little as we can to give you a pod and keep it yours. No selling, no tracking across other sites.">
      <h2>Who runs this</h2>
      <p>
        ARK-100K is run by {OPERATOR}. For anything about your data, including a complaint, write to <Contact />. We answer within 30 days.
      </p>

      <h2>What we store, and for how long</h2>
      <div className={s.tableWrap}>
        <table className={s.specTable}>
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Why</th>
              <th scope="col">Kept until</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Username, email (encrypted), password (only a scrambled form we can’t read)</th>
              <td data-label="Why">So you can log in</td>
              <td data-label="Kept until">You delete your account. Sign-ups that never enter the code go after 7 days</td>
            </tr>
            <tr>
              <th scope="row">Pod number, passenger number, job, and whether your name is shown</th>
              <td data-label="Why">To show your pod on the ship and print your boarding pass. Anyone can open the page of a booked pod: it shows the pod, the job and the passenger number, and your name only if you switched it on</td>
              <td data-label="Kept until">You delete your account</td>
            </tr>
            <tr>
              <th scope="row">Whether you are under 18</th>
              <td data-label="Why">Under-18 names are never shown. Your date of birth itself is not kept</td>
              <td data-label="Kept until">You delete your account</td>
            </tr>
            <tr>
              <th scope="row">Your devices: browser type and when it was last used</th>
              <td data-label="Why">So a device you confirmed doesn’t need a code again</td>
              <td data-label="Kept until">You remove the device or your account</td>
            </tr>
            <tr>
              <th scope="row">Security log: log-ins and other sensitive actions, with IP address</th>
              <td data-label="Why">To spot and stop break-ins</td>
              <td data-label="Kept until">180 days</td>
            </tr>
            <tr>
              <th scope="row">Backups</th>
              <td data-label="Why">To recover from a failure</td>
              <td data-label="Kept until">7 days, then deleted data is gone from them too</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>We don’t ask for your phone number, location, photos or real name.</p>

      <h2>Cookies</h2>
      <p>
        Only the ones that make logging in work: one that remembers this device, two that keep you logged in, and one that stops other sites acting in your name.
        Your browser also remembers small choices, like picture quality.
      </p>

      <h2>Who helps us run it</h2>
      <ul>
        <li>Cloudflare delivers the site, checks that visitors are human, and stores the backups.</li>
        <li>Oracle Cloud hosts the server.</li>
        <li>Brevo sends the emails with your codes.</li>
        <li>Have I Been Pwned tells us if a new password has leaked before. It only ever sees the first five characters of a scrambled version.</li>
        {ADS_ON && <li>Google AdSense shows the ads. We ask Google for ads that are not based on your interests. Google may still use cookies to limit how often you see an ad and to stop fraud.</li>}
      </ul>
      <p>Some of these companies work outside India.</p>

      <h2>Age</h2>
      <p>
        You need to be {MIN_ACCOUNT_AGE} or older to make an account. {MIN_ACCOUNT_AGE < 18 && 'If you are under 18, ask a parent first. '}
        Anyone can look around the ship without one. A parent can ask us to delete their child’s account at <Contact />.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          See, download or delete everything we hold about you on <Link to="/me">your pod page</Link>. Deleting is immediate.
        </li>
        <li>Hide your name from the ship at any time, on the same page.</li>
        <li>Wrong or missing something? Write to <Contact /> and we’ll fix it.</li>
        <li>If you’re not happy with our answer, you can complain to the Data Protection Board of India or your local authority.</li>
      </ul>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms" intro="ARK-100K is a story. The ship is fictional, and a pod is a free, symbolic spot in that story. It is not a ticket, an investment or anything you can sell.">
      <h2>Your account</h2>
      <ul>
        <li>One account and one pod for each person. Once you book a pod, you can’t change it. You need to be {MIN_ACCOUNT_AGE} or older.</li>
        <li>Keep your password to yourself, and tell us if someone else gets in.</li>
        <li>You can leave at any time from your pod page. Your pod then goes to someone else.</li>
      </ul>
      <h2>Names</h2>
      <ul>
        <li>No crude, hateful or impersonating usernames. We may rename or remove accounts that break this.</li>
        <li>If you choose to show your name, it can appear on the ship, on the link to your boarding pass and in future @storiesbykyro videos.</li>
      </ul>
      <h2>Fair use</h2>
      <ul>
        <li>Don’t break in, scrape, flood the site or book pods with fake accounts.</li>
        <li>The ship, rooms, pictures and story belong to @storiesbykyro. Share screenshots and clips as much as you like, with credit.</li>
      </ul>
      <h2>What we can’t promise</h2>
      <p>The site is free and made by a small team. It may change, pause or stop, and it comes without guarantees as far as the law allows. Indian law applies.</p>
      <h2>Questions</h2>
      <p>
        Write to <Contact />.
      </p>
    </LegalPage>
  );
}

export function NotFound() {
  return (
    <div className={`container ${s.lost}`}>
      <h1>This deck doesn’t exist</h1>
      <p>The address is wrong, or the page has moved.</p>
      <div className={s.row}>
        <ButtonLink to="/">Back to the launch pad</ButtonLink>
        <ButtonLink to="/ship" variant="ghost">
          Visit the ship
        </ButtonLink>
      </div>
    </div>
  );
}
