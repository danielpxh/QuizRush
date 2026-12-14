import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import {
  codeSlashOutline,
  documentTextOutline,
  globeOutline,
  logoGithub,
  rocketOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import Logo from '../components/Logo';
import './About.css';

const APP_VERSION = '1.2.0';

const About: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">About</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {/* Hero */}
        <div className="qr-about-hero">
          <Logo size={72} />
          <h1>QuizRush</h1>
          <IonNote>Version {APP_VERSION}</IonNote>
          <p className="qr-about-tagline">
            Beat the clock, build a streak, climb the leaderboard.
          </p>
        </div>

        {/* App info */}
        <IonList inset>
          <IonListHeader>
            <IonLabel>App</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={rocketOutline} color="primary" />
            <IonLabel>
              <h3>Version</h3>
              <p>{APP_VERSION}</p>
            </IonLabel>
          </IonItem>
          <IonItem>
            <IonIcon slot="start" icon={codeSlashOutline} color="primary" />
            <IonLabel>
              <h3>Built with</h3>
              <p>Ionic · React · Capacitor · NestJS</p>
            </IonLabel>
          </IonItem>
        </IonList>

        {/* Links */}
        <IonList inset>
          <IonListHeader>
            <IonLabel>Links</IonLabel>
          </IonListHeader>
          <IonItem
            button
            detail
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <IonIcon slot="start" icon={logoGithub} color="dark" />
            <IonLabel>Source code</IonLabel>
          </IonItem>
          <IonItem
            button
            detail
            href="https://opentdb.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <IonIcon slot="start" icon={globeOutline} color="tertiary" />
            <IonLabel>
              <h3>Open Trivia DB</h3>
              <p>Question data source (CC BY-SA 4.0)</p>
            </IonLabel>
          </IonItem>
          <IonItem
            button
            detail
            href="https://opentdb.com/api_config.php"
            target="_blank"
            rel="noopener noreferrer"
          >
            <IonIcon slot="start" icon={documentTextOutline} color="medium" />
            <IonLabel>Open Trivia DB License</IonLabel>
          </IonItem>
        </IonList>

        {/* Legal */}
        <IonList inset>
          <IonListHeader>
            <IonLabel>Legal</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={shieldCheckmarkOutline} color="success" />
            <IonLabel className="ion-text-wrap">
              <h3>Privacy</h3>
              <p>
                QuizRush stores your quiz history and settings on-device. If
                you create an account, your display name, email, and best scores
                are saved on our server to power the leaderboard. We never sell
                your data.
              </p>
            </IonLabel>
          </IonItem>
        </IonList>

        {/* Attribution */}
        <div className="qr-about-attribution">
          <IonNote>
            Trivia questions provided by the{' '}
            <a
              href="https://opentdb.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Trivia Database
            </a>{' '}
            under{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CC BY-SA 4.0
            </a>
            .
          </IonNote>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default About;
