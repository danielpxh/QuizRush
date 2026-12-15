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

const Terms: React.FC = () => (
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonBackButton defaultHref="/tabs/settings" />
        <div className="qr-tab-brand">
          <Logo size={28} />
          <span className="qr-tab-page">Terms of Service</span>
        </div>
      </IonToolbar>
    </IonHeader>
    <IonContent fullscreen>
      <div className="qr-legal">
        <div className="qr-legal-head">
          <h1>Terms of Service</h1>
          <IonNote>Effective {EFFECTIVE}</IonNote>
        </div>

        <section>
          <h2>1. Acceptance</h2>
          <p>
            These Terms of Service ("Terms") govern your use of the QuizRush app,
            website, and API (together, the "Service"). By creating an account or
            using the Service, you agree to these Terms. If you do not agree, do
            not use the Service.
          </p>
        </section>

        <section>
          <h2>2. The Service</h2>
          <p>
            QuizRush is a trivia quiz game. You can play quiz rounds, keep a
            local play history, appear on leaderboards when signed in, author
            your own question packs, and publish packs to the community catalog.
            Some features require an internet connection and a registered
            account.
          </p>
        </section>

        <section>
          <h2>3. Accounts</h2>
          <ul>
            <li>You must provide accurate registration information and keep it current.</li>
            <li>You are responsible for activity under your account and for keeping your password confidential.</li>
            <li>You must be at least 13 years old (or the minimum digital-consent age in your country, if higher) to create an account.</li>
            <li>We may suspend or terminate accounts that violate these Terms, abuse the Service, or attempt to manipulate scores or leaderboards.</li>
          </ul>
        </section>

        <section>
          <h2>4. User content and community packs</h2>
          <p>
            Question packs that you author or publish remain your content. By
            publishing a pack to the community catalog, you grant QuizRush a
            worldwide, non-exclusive, royalty-free licence to host, reproduce,
            and display that pack within the Service so other players can browse
            and play it. You may remove a published pack at any time from within
            the app.
          </p>
          <p>You agree not to publish content that:</p>
          <ul>
            <li>infringes anyone's copyright, trademark, privacy, or other rights;</li>
            <li>is unlawful, hateful, harassing, sexually explicit, or harmful to minors;</li>
            <li>impersonates another person or exposes another person's private information;</li>
            <li>contains malware, spam, or intentionally misleading answers designed to abuse players.</li>
          </ul>
          <p>
            We may remove published packs that violate these rules, without
            notice.
          </p>
        </section>

        <section>
          <h2>5. Acceptable use</h2>
          <ul>
            <li>Do not attempt to gain unauthorised access to the Service, other accounts, or our infrastructure.</li>
            <li>Do not scrape, resell, or re-host the Service or its content without permission.</li>
            <li>Do not interfere with leaderboards, scores, or other players' experience through automated abuse.</li>
          </ul>
        </section>

        <section>
          <h2>6. Third-party content</h2>
          <p>
            Quiz questions are partly sourced from the{' '}
            <a
              href="https://opentdb.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Trivia Database
            </a>{' '}
            and are used under{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CC BY-SA 4.0
            </a>
            . Community packs are provided by users and are not verified for
            accuracy. Profile pictures may be stored and delivered by
            Cloudinary.
          </p>
        </section>

        <section>
          <h2>7. No warranty</h2>
          <p>
            The Service is provided "as is" and "as available", without
            warranties of any kind, express or implied, including fitness for a
            particular purpose or uninterrupted availability. Question content
            may contain errors. Scores and leaderboards may occasionally be
            reset during maintenance.
          </p>
        </section>

        <section>
          <h2>8. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, QuizRush and its operators
            are not liable for indirect, incidental, or consequential damages
            arising from your use of, or inability to use, the Service.
          </p>
        </section>

        <section>
          <h2>9. Changes</h2>
          <p>
            We may update these Terms as the Service evolves. Material changes
            will be announced in the app, and the effective date above will be
            revised. Continued use after changes take effect means you accept
            the updated Terms.
          </p>
        </section>

        <section>
          <h2>10. Contact</h2>
          <p>
            Questions about these Terms can be sent to the developer via GitHub:{' '}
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

export default Terms;
