import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar
} from '@ionic/react';
import {
  chevronForwardOutline,
  colorPaletteOutline,
  documentTextOutline,
  languageOutline,
  personCircleOutline,
  pulseOutline,
  shieldCheckmarkOutline,
  volumeHighOutline
} from 'ionicons/icons';
import Logo from '../components/Logo';
import { useQuiz } from '../context/QuizContext';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { LOCALES } from '../i18n/translations';
import type { Settings as SettingsType } from '../types/quiz';
import './Settings.css';

const Settings: React.FC = () => {
  const { settings, updateSettings } = useQuiz();
  const { backendEnabled, user } = useAuth();
  const { t } = useI18n();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">Settings</span>
          </div>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Settings</IonTitle>
          </IonToolbar>
        </IonHeader>

        {backendEnabled && (
          <IonList inset>
            <IonListHeader>
              <IonLabel>{t('settings.account')}</IonLabel>
            </IonListHeader>
            <IonItem button routerLink="/account" detail={false}>
              <IonIcon slot="start" icon={personCircleOutline} />
              <IonLabel>
                <h2>{user ? user.displayName : 'Sign in'}</h2>
                <IonNote>
                  {user ? user.email : 'Sync scores and join the leaderboard'}
                </IonNote>
              </IonLabel>
              <IonIcon slot="end" icon={chevronForwardOutline} color="medium" />
            </IonItem>
          </IonList>
        )}

        <IonList inset>
          <IonListHeader>
            <IonLabel>{t('settings.appearance')}</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={colorPaletteOutline} />
            <IonSelect
              label={t('settings.theme')}
              value={settings.theme}
              interface="action-sheet"
              onIonChange={(e) =>
                updateSettings({ theme: e.detail.value as SettingsType['theme'] })
              }
            >
              <IonSelectOption value="system">
                {t('settings.theme.system')}
              </IonSelectOption>
              <IonSelectOption value="light">
                {t('settings.theme.light')}
              </IonSelectOption>
              <IonSelectOption value="dark">
                {t('settings.theme.dark')}
              </IonSelectOption>
            </IonSelect>
          </IonItem>
          <IonItem>
            <IonIcon slot="start" icon={languageOutline} />
            <IonSelect
              label={t('settings.language')}
              value={settings.locale}
              interface="action-sheet"
              onIonChange={(e) =>
                updateSettings({
                  locale: e.detail.value as SettingsType['locale'],
                })
              }
            >
              <IonSelectOption value="auto">Auto</IonSelectOption>
              {LOCALES.map((l) => (
                <IonSelectOption key={l.code} value={l.code}>
                  {l.label}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>{t('settings.feedback')}</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={pulseOutline} />
            <IonToggle
              checked={settings.haptics}
              onIonChange={(e) => updateSettings({ haptics: e.detail.checked })}
            >
              {t('settings.haptics')}
            </IonToggle>
          </IonItem>
          <IonItem>
            <IonIcon slot="start" icon={volumeHighOutline} />
            <IonToggle
              checked={settings.sound}
              onIonChange={(e) => updateSettings({ sound: e.detail.checked })}
            >
              {t('settings.sound')}
            </IonToggle>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>{t('settings.legal')}</IonLabel>
          </IonListHeader>
          <IonItem button routerLink="/terms" detail={true}>
            <IonIcon slot="start" icon={documentTextOutline} />
            <IonLabel>{t('settings.terms')}</IonLabel>
            <IonIcon slot="end" icon={chevronForwardOutline} color="medium" />
          </IonItem>
          <IonItem button routerLink="/privacy" detail={true}>
            <IonIcon slot="start" icon={shieldCheckmarkOutline} />
            <IonLabel>{t('settings.privacy')}</IonLabel>
            <IonIcon slot="end" icon={chevronForwardOutline} color="medium" />
          </IonItem>
        </IonList>

        <div className="qr-settings-about">
          <Logo size={34} />
          <IonNote>Version 1.2.0 · Trivia by the Open Trivia DB</IonNote>
          <IonButton fill="clear" size="small" routerLink="/tabs/about">
            About QuizRush
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Settings;
