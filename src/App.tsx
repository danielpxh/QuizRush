import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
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
import { QuizProvider } from './context/QuizContext';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider, useI18n } from './i18n/I18nContext';

/* The tab shell and its four tab pages are imported eagerly so the inner
   IonRouterOutlet's route structure exists on the first commit. Lazy-loading
   them behind a shared Suspense caused deep links (e.g. /history) to render
   blank until a manual refresh, because the suspending subtree aborted the
   outlet's initial route match. */
import Home from './pages/Home';
import History from './pages/History';
import Settings from './pages/Settings';
import Leaderboard from './pages/Leaderboard';

/* The full-screen pages are also imported eagerly. They used to be
   React.lazy, but a lazy route is the FIRST paint on a cold deep link
   (e.g. opening /quiz or /account directly), and a suspending leaf resolving
   after IonRouterOutlet's initial match left the content area blank under the
   tab bar until a manual refresh — the same class of bug the tab pages hit.
   Eager imports keep the route structure present on the first commit. */
import Quiz from './pages/Quiz';
import Results from './pages/Results';
import Account from './pages/Account';
import Packs from './pages/Packs';
import PackEditor from './pages/PackEditor';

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

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <QuizProvider>
        <I18nProvider>
        <IonReactRouter>
          <IonRouterOutlet>
            {/* Full-screen routes (no tab bar). These are `exact` and come
                FIRST so the outlet matches them before the tabs fallback.
                Eagerly imported so a cold deep link paints the page on the
                first commit instead of a blank content area under the tabs. */}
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
                tab pages and the "/" -> "/home" redirect. The shell and its
                tab pages are eagerly imported, so the inner outlet resolves
                deep links on the first paint (no blank-until-refresh). */}
            <Route path="/">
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
