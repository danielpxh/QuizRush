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
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar
} from '@ionic/react';
import {
  colorPaletteOutline,
  informationCircleOutline,
  pulseOutline,
  volumeHighOutline
} from 'ionicons/icons';
import { useQuiz } from '../context/QuizContext';
import type { Settings as SettingsType } from '../types/quiz';

const Settings: React.FC = () => {
  const { settings, updateSettings } = useQuiz();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Settings</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Settings</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Appearance</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={colorPaletteOutline} />
            <IonSelect
              label="Theme"
              value={settings.theme}
              interface="action-sheet"
              onIonChange={(e) =>
                updateSettings({ theme: e.detail.value as SettingsType['theme'] })
              }
            >
              <IonSelectOption value="system">System</IonSelectOption>
              <IonSelectOption value="light">Light</IonSelectOption>
              <IonSelectOption value="dark">Dark</IonSelectOption>
            </IonSelect>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Feedback</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={pulseOutline} />
            <IonToggle
              checked={settings.haptics}
              onIonChange={(e) => updateSettings({ haptics: e.detail.checked })}
            >
              Haptics
            </IonToggle>
          </IonItem>
          <IonItem>
            <IonIcon slot="start" icon={volumeHighOutline} />
            <IonToggle
              checked={settings.sound}
              onIonChange={(e) => updateSettings({ sound: e.detail.checked })}
            >
              Sound effects
            </IonToggle>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonItem lines="none">
            <IonIcon slot="start" icon={informationCircleOutline} />
            <IonLabel>
              <h2>QuizRush</h2>
              <IonNote>Version 1.0.0 · Questions by Open Trivia DB</IonNote>
            </IonLabel>
          </IonItem>
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default Settings;
