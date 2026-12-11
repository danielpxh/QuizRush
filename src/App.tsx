import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonProgressBar,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  homeOutline,
  podiumOutline,
  settingsOutline,
  timeOutline
} from 'ionicons/icons';
import { lazy, Suspense } from 'react';
import { QuizProvider } from './context/QuizContext';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider, useI18n } from './i18n/I18nContext';

/* Pages are code-split so each route loads its own chunk on demand. */
const Home = lazy(() => import('./pages/Home'));
const History = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Results = lazy(() => import('./pages/Results'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Account = lazy(() => import('./pages/Account'));
const Packs = lazy(() => import('./pages/Packs'));
const PackEditor = lazy(() => import('./pages/PackEditor'));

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

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * The class-based palette lets the app's Settings control light/dark/system
 * by toggling the `ion-palette-dark` class on <html>.
 */
import '@ionic/react/css/palettes/dark.class.css';

/* Theme variables */
import './theme/variables.css';

// Disable Ionic's page/animation transitions when running under Cypress so the
// DOM settles instantly (avoids element-detached races in e2e tests). Detected
// via a localStorage flag the test sets before the app loads.
const underTest =
  typeof window !== 'undefined' &&
  window.localStorage?.getItem('qr-e2e') === '1';

setupIonicReact({ animated: !underTest });

/** The tabbed sections of the app. */
const Tabs: React.FC = () => {
  const { t } = useI18n();
  return (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/home">
        <Home />
      </Route>
      <Route exact path="/history">
        <History />
      </Route>
      <Route exact path="/leaderboard">
        <Leaderboard />
      </Route>
      <Route exact path="/settings">
        <Settings />
      </Route>
      <Route exact path="/">
        <Redirect to="/home" />
      </Route>
    </IonRouterOutlet>
    <IonTabBar slot="bottom">
      <IonTabButton tab="home" href="/home">
        <IonIcon aria-hidden="true" icon={homeOutline} />
        <IonLabel>{t('tab.home')}</IonLabel>
      </IonTabButton>
      <IonTabButton tab="leaderboard" href="/leaderboard">
        <IonIcon aria-hidden="true" icon={podiumOutline} />
        <IonLabel>{t('tab.ranks')}</IonLabel>
      </IonTabButton>
      <IonTabButton tab="history" href="/history">
        <IonIcon aria-hidden="true" icon={timeOutline} />
        <IonLabel>{t('tab.history')}</IonLabel>
      </IonTabButton>
      <IonTabButton tab="settings" href="/settings">
        <IonIcon aria-hidden="true" icon={settingsOutline} />
        <IonLabel>{t('tab.settings')}</IonLabel>
      </IonTabButton>
    </IonTabBar>
  </IonTabs>
  );
};

const RouteFallback: React.FC = () => <IonProgressBar type="indeterminate" />;

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <QuizProvider>
        <I18nProvider>
        <IonReactRouter>
          <Suspense fallback={<RouteFallback />}>
            <IonRouterOutlet>
              {/* Full-screen routes (no tab bar). These are `exact` and come
                  FIRST so the outlet matches them before the tabs fallback. */}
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
              {/* Tabbed app shell. A SINGLE non-exact route (placed last)
                  renders one Tabs instance; its inner IonRouterOutlet owns the
                  tab pages and the "/" -> "/home" redirect. This is the
                  canonical Ionic pattern and guarantees exactly one IonTabs. */}
              <Route path="/">
                <Tabs />
              </Route>
            </IonRouterOutlet>
          </Suspense>
        </IonReactRouter>
        </I18nProvider>
      </QuizProvider>
    </AuthProvider>
  </IonApp>
);

export default App;
