import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonPage,
  IonToolbar,
  setupIonicReact
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  globeOutline,
  albumsOutline,
  homeOutline,
  podiumOutline,
  settingsOutline,
  trophyOutline,
  ellipsisHorizontalOutline,
} from 'ionicons/icons';
import { lazy } from 'react';
import { QuizProvider } from './context/QuizContext';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import BrandLink from './components/BrandLink';

/* Tab pages — eagerly imported so the inner IonRouterOutlet's route
   structure exists on the first commit (lazy + Suspense inside
   IonRouterOutlet breaks deep-link first-paint). */
import Home from './pages/Home';
import History from './pages/History';
import Settings from './pages/Settings';
import Leaderboard from './pages/Leaderboard';
import CommunityPacks from './pages/CommunityPacks';
import About from './pages/About';
import Packs from './pages/Packs';

/* Full-screen pages — pre-warmed lazy imports. We kick off the dynamic
   import immediately so the chunk is in-flight before the user navigates.
   We do NOT use Suspense inside IonRouterOutlet: Suspense's fallback
   gets wrapped in an ion-page div at z-index:101 that is never cleaned up,
   covering every page with a black overlay. Pre-warming means the lazy()
   Promise resolves instantly and no fallback is ever needed. */
const QuizModule          = import('./pages/Quiz');
const ResultsModule       = import('./pages/Results');
const AccountModule       = import('./pages/Account');
const PackEditorModule    = import('./pages/PackEditor');
const SharedResultModule  = import('./pages/SharedResult');
const ForgotPasswordModule = import('./pages/ForgotPassword');
const ResetPasswordModule  = import('./pages/ResetPassword');
const AuthCallbackModule   = import('./pages/AuthCallback');
const TermsModule          = import('./pages/Terms');
const PrivacyModule        = import('./pages/Privacy');

const Quiz          = lazy(() => QuizModule);
const Results       = lazy(() => ResultsModule);
const Account       = lazy(() => AccountModule);
const PackEditor    = lazy(() => PackEditorModule);
const SharedResult  = lazy(() => SharedResultModule);
const ForgotPassword = lazy(() => ForgotPasswordModule);
const ResetPassword  = lazy(() => ResetPasswordModule);
const AuthCallback   = lazy(() => AuthCallbackModule);
const Terms          = lazy(() => TermsModule);
const Privacy        = lazy(() => PrivacyModule);

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

import '@ionic/react/css/palettes/dark.class.css';
import './theme/variables.css';

const underTest =
  typeof window !== 'undefined' &&
  window.localStorage?.getItem('qr-e2e') === '1';

setupIonicReact({ animated: !underTest });

/**
 * Tab shell — routes live under /tabs/* so the outer IonRouterOutlet's
 * <Route path="/tabs"> never accidentally matches /quiz, /account etc.
 * Tab buttons use /tabs/home etc.; the root / redirects here too.
 */
/**
 * Five tabs are shown in the bar. The rest (Achievements, Settings) sit behind "More",
 * a small menu page, so each label stays readable on a narrow phone.
 */
const MoreMenu: React.FC = () => {
  const { t } = useI18n();
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/home" />
          </IonButtons>
          <BrandLink page={t('tab.more')} logoSize={28} />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList inset>
          <IonItem routerLink="/tabs/achievements" detail>
            <IonIcon aria-hidden="true" icon={trophyOutline} slot="start" />
            <IonLabel>{t('tab.achievements')}</IonLabel>
          </IonItem>
        </IonList>
        <IonList inset>
          <IonItem routerLink="/tabs/settings" detail>
            <IonIcon aria-hidden="true" icon={settingsOutline} slot="start" />
            <IonLabel>{t('tab.settings')}</IonLabel>
          </IonItem>
        </IonList>
      </IonContent>
    </IonPage>
  );
};

const Tabs: React.FC = () => {
  const { t } = useI18n();
  return (
    <IonTabs>
      <IonRouterOutlet>
        {/* Root path renders Home directly, so the bare URL "/" shows the
            Home tab without a redirect hop. */}
        <Route exact path="/">
          <Home />
        </Route>
        <Route exact path="/tabs/home">
          <Home />
        </Route>
        <Route exact path="/tabs/leaderboard">
          <Leaderboard />
        </Route>
        <Route exact path="/tabs/more">
          <MoreMenu />
        </Route>
        <Route exact path="/tabs/achievements">
          <History />
        </Route>
        <Route exact path="/tabs/packs">
          <Packs tab />
        </Route>
        <Route exact path="/tabs/community">
          <CommunityPacks />
        </Route>
        <Route exact path="/tabs/settings">
          <Settings />
        </Route>
        <Route exact path="/tabs/about">
          <About />
        </Route>
        <Route exact path="/tabs">
          <Redirect to="/tabs/home" />
        </Route>
      </IonRouterOutlet>
      <IonTabBar slot="bottom">
        <IonTabButton tab="home" href="/tabs/home">
          <IonIcon aria-hidden="true" icon={homeOutline} />
          <IonLabel>{t('tab.home')}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="leaderboard" href="/tabs/leaderboard">
          <IonIcon aria-hidden="true" icon={podiumOutline} />
          <IonLabel>{t('tab.ranks')}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="packs" href="/tabs/packs">
          <IonIcon aria-hidden="true" icon={albumsOutline} />
          <IonLabel>{t('tab.packs')}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="community" href="/tabs/community">
          <IonIcon aria-hidden="true" icon={globeOutline} />
          <IonLabel>{t('tab.community')}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="more" href="/tabs/more">
          <IonIcon aria-hidden="true" icon={ellipsisHorizontalOutline} />
          <IonLabel>{t('tab.more')}</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <QuizProvider>
        <I18nProvider>
          <IonReactRouter>
            <IonRouterOutlet>
              {/* Full-screen routes — no tab bar, exact paths that cannot
                  match /tabs/* so they never render alongside the tab shell. */}
              <Route exact path="/quiz">
                <Quiz />
              </Route>
              <Route exact path="/results">
                <Results />
              </Route>
              <Route exact path="/account">
                <Account />
              </Route>
              <Route exact path="/packs">
                <Packs />
              </Route>
              <Route exact path="/packs/:id">
                <PackEditor />
              </Route>

              {/* Public shared result page */}
              <Route exact path="/share/:id">
                <SharedResult />
              </Route>

              {/* Auth flows */}
              <Route exact path="/forgot-password">
                <ForgotPassword />
              </Route>
              <Route exact path="/reset-password">
                <ResetPassword />
              </Route>
              <Route exact path="/auth/callback">
                <AuthCallback />
              </Route>

              {/* Legal pages */}
              <Route exact path="/terms">
                <Terms />
              </Route>
              <Route exact path="/privacy">
                <Privacy />
              </Route>

              {/* Tab shell — only matches /tabs and /tabs/* */}
              <Route path="/tabs">
                <Tabs />
              </Route>

              {/* Root — render the tab shell directly; Home shows at "/" */}
              <Route exact path="/">
                <Tabs />
              </Route>
            </IonRouterOutlet>
          </IonReactRouter>
        </I18nProvider>
      </QuizProvider>
    </AuthProvider>
  </IonApp>
);

export default App;
