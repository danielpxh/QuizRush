import {
  IonBackButton,
  IonContent,
  IonHeader,
  IonNote,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import Logo from '../components/Logo';
import './Legal.css';

const EFFECTIVE = 'December 15, 2026';

const Privacy: React.FC = () => (
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonBackButton defaultHref="/tabs/settings" />
        <div className="qr-tab-brand">
          <Logo size={28} />
          <span className="qr-tab-page">Privacy Policy</span>
        </div>
      </IonToolbar>
    </IonHeader>
    <IonContent fullscreen>
      <div className="qr-legal">
        <div className="qr-legal-head">
          <h1>Privacy Policy</h1>
          <IonNote>Effective {EFFECTIVE}</IonNote>
        </div>

        <section>
          <h2>1. Summary</h2>
          <p>
            QuizRush is designed to collect as little data as possible. You can
            play entirely without an account, in which case your quiz history,
            settings, and custom packs stay on your device. If you create an
            account, a limited set of account data is stored on our server to
            power sign-in and the leaderboard. We never sell your data.
          </p>
        </section>

        <section>
          <h2>2. Data stored on your device only</h2>
          <ul>
            <li>Quiz results and play history (most recent games)</li>
            <li>Game settings (theme, language, sound and haptics preferences)</li>
            <li>Daily-challenge streak state</li>
            <li>Your locally authored custom question packs</li>
            <li>A sign-in session token so you stay logged in</li>
          </ul>
          <p>
            This data never leaves your device unless you use features that
            explicitly send data to our server. Signing out removes the session
            from the device; you can also clear your play history from the
            Achievements tab.
          </p>
        </section>

        <section>
          <h2>3. Data stored on our server (account holders)</h2>
          <ul>
            <li>Email address and display name, used to identify your account.</li>
            <li>A securely hashed password, or a Google account identifier if you sign in with Google. We never store your Google password.</li>
            <li>Your profile picture URL, if you upload one.</li>
            <li>Finished quiz summaries submitted to the leaderboard: score, correct/total counts, best streak, total time, category, difficulty, and mode.</li>
            <li>Share snapshots you explicitly create, which are viewable by anyone with the link.</li>
            <li>Packs you publish to the community catalog, together with your display name shown as the author.</li>
          </ul>
        </section>

        <section>
          <h2>4. Profile pictures</h2>
          <p>
            Uploaded profile pictures are transferred directly from your device
            to Cloudinary, our image-hosting provider, and delivered from
            Cloudinary's CDN. Only the resulting image URL is stored on our
            server. Cloudinary processes that data under its own privacy policy.
          </p>
        </section>

        <section>
          <h2>5. Google sign-in</h2>
          <p>
            When you use "Continue with Google", Google shares your email
            address and basic profile name with us for account creation. We do
            not receive, access, or store your Google password, contacts, or any
            other Google data.
          </p>
        </section>

        <section>
          <h2>6. Password reset emails</h2>
          <p>
            If you request a password reset, we send one email to your address
            via our email provider (Resend). The email contains a single-use,
            time-limited reset link; only a cryptographic hash of the token is
            stored.
          </p>
        </section>

        <section>
          <h2>7. Analytics, tracking, and ads</h2>
          <p>
            QuizRush does not embed advertising networks, cross-site trackers,
            or behavioural analytics SDKs. We do not build profiles of you and
            we do not sell, rent, or share your personal data with third
            parties for marketing.
          </p>
        </section>

        <section>
          <h2>8. Data retention and deletion</h2>
          <ul>
            <li>Leaderboard scores are retained while your account exists.</li>
            <li>Community packs you publish remain public until you delete them from the app.</li>
            <li>Share snapshots remain until you ask us to remove them.</li>
            <li>To request full deletion of your account and server-side data (scores, packs, profile picture reference), contact the developer via GitHub and we will action it promptly.</li>
          </ul>
        </section>

        <section>
          <h2>9. Children</h2>
          <p>
            The Service is not directed at children under 13 (or the minimum
            digital-consent age in your country). Accounts registered by
            ineligible users will be removed when we become aware of them.
          </p>
        </section>

        <section>
          <h2>10. Security</h2>
          <p>
            Passwords are hashed with bcrypt, sessions use signed JWTs, and
            traffic to our API is encrypted over HTTPS. "Log out all devices"
            immediately revokes every active session for your account.
          </p>
        </section>

        <section>
          <h2>11. Changes and contact</h2>
          <p>
            We may update this policy as the Service changes; the effective date
            above will be revised accordingly. Questions or data-deletion
            requests can be sent to the developer via GitHub:{' '}
            <a
              href="https://github.com/danielpxh"
              target="_blank"
              rel="noopener noreferrer"
            >
              @danielpxh
            </a>
            .
          </p>
        </section>
      </div>
    </IonContent>
  </IonPage>
);

export default Privacy;
