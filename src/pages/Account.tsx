import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { logOutOutline, personCircleOutline } from 'ionicons/icons';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/backend';
import './Account.css';

type Mode = 'login' | 'register';

const Account: React.FC = () => {
  const { backendEnabled, user, login, register, logout } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), displayName.trim(), password);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Something went wrong. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    email.trim().length > 0 &&
    password.length >= 8 &&
    (mode === 'login' || displayName.trim().length >= 3);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" />
          </IonButtons>
          <IonTitle>Account</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="ion-padding">
        {!backendEnabled ? (
          <div className="qr-account-info">
            <IonIcon icon={personCircleOutline} />
            <h2>Online play is off</h2>
            <p>
              Accounts and the global leaderboard need the QuizRush API. Set{' '}
              <code>VITE_API_BASE_URL</code> and restart the app.
            </p>
          </div>
        ) : user ? (
          <div className="qr-account-info">
            <IonIcon icon={personCircleOutline} className="qr-account-avatar" />
            <h2>{user.displayName}</h2>
            <IonNote>{user.email}</IonNote>
            <IonButton
              expand="block"
              color="medium"
              fill="outline"
              className="qr-account-logout"
              onClick={() => void logout()}
            >
              <IonIcon slot="start" icon={logOutOutline} />
              Sign out
            </IonButton>
          </div>
        ) : (
          <>
            <IonSegment
              value={mode}
              onIonChange={(e) => {
                setMode(e.detail.value as Mode);
                setError(null);
              }}
            >
              <IonSegmentButton value="login">
                <IonLabel>Sign in</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="register">
                <IonLabel>Create account</IonLabel>
              </IonSegmentButton>
            </IonSegment>

            <IonList inset>
              <IonItem>
                <IonInput
                  label="Email"
                  labelPlacement="floating"
                  type="email"
                  autocomplete="email"
                  value={email}
                  onIonInput={(e) => setEmail(e.detail.value ?? '')}
                />
              </IonItem>
              {mode === 'register' && (
                <IonItem>
                  <IonInput
                    label="Display name"
                    labelPlacement="floating"
                    autocomplete="username"
                    value={displayName}
                    onIonInput={(e) => setDisplayName(e.detail.value ?? '')}
                  />
                </IonItem>
              )}
              <IonItem>
                <IonInput
                  label="Password"
                  labelPlacement="floating"
                  type="password"
                  autocomplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onIonInput={(e) => setPassword(e.detail.value ?? '')}
                />
              </IonItem>
            </IonList>

            {mode === 'register' && (
              <IonNote className="qr-account-hint">
                Display name: 3+ characters. Password: 8+ characters.
              </IonNote>
            )}

            {error && (
              <IonText color="danger" className="qr-account-error">
                {error}
              </IonText>
            )}

            <IonButton
              expand="block"
              className="qr-account-submit"
              disabled={!canSubmit || busy}
              onClick={() => void submit()}
            >
              {busy ? (
                <IonSpinner name="crescent" />
              ) : mode === 'login' ? (
                'Sign in'
              ) : (
                'Create account'
              )}
            </IonButton>
          </>
        )}
      </IonContent>
    </IonPage>
  );
};

export default Account;
