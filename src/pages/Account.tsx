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
import { cloudOfflineOutline, logOutOutline } from 'ionicons/icons';
import { useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/backend';
import './Account.css';

type Mode = 'login' | 'register';

const Account: React.FC = () => {
  const { backendEnabled, user, initializing, login, register, logout } = useAuth();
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
        err instanceof ApiError
          ? err.message
          : "That didn't go through. Give it another try.",
      );
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    email.trim().length > 0 &&
    password.length >= 8 &&
    (mode === 'login' || displayName.trim().length >= 3);

  const initial = user?.displayName?.charAt(0).toUpperCase() ?? '?';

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
      <IonContent fullscreen>
        {initializing ? (
          <div className="qr-account-state">
            <IonSpinner name="crescent" />
          </div>
        ) : !backendEnabled ? (
          <div className="qr-account-state">
            <IonIcon icon={cloudOfflineOutline} className="qr-account-state-icon" />
            <h2>Playing offline</h2>
            <p>
              Sign-in and the global leaderboard need the QuizRush server. Point{' '}
              <code>VITE_API_BASE_URL</code> at it and restart to switch online
              play on.
            </p>
          </div>
        ) : user ? (
          <div className="qr-account-profile">
            <div className="qr-account-avatar" aria-hidden="true">
              {initial}
            </div>
            <h2 className="qr-account-name">{user.displayName}</h2>
            <IonNote className="qr-account-email">{user.email}</IonNote>
            <IonButton
              expand="block"
              fill="outline"
              color="medium"
              className="qr-account-logout"
              onClick={() => void logout()}
            >
              <IonIcon slot="start" icon={logOutOutline} />
              Sign out
            </IonButton>
          </div>
        ) : (
          <div className="qr-auth">
            <div className="qr-auth-head">
              <Logo size={52} />
              <h1 className="qr-auth-title">
                {mode === 'login' ? 'Welcome back' : 'Join the race'}
              </h1>
              <p className="qr-auth-sub">
                {mode === 'login'
                  ? 'Sign in to pick up your streak and scores.'
                  : 'Grab a name, save your scores, and climb the board.'}
              </p>
            </div>

            <div className="qr-auth-segment">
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
            </div>

            <IonList inset className="qr-auth-fields">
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
              <IonNote className="qr-auth-hint">
                Pick a display name of 3 or more characters and a password of at
                least 8.
              </IonNote>
            )}

            {error && (
              <IonText color="danger" className="qr-auth-error">
                {error}
              </IonText>
            )}

            <div className="qr-auth-submit">
              <IonButton
                expand="block"
                size="large"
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
            </div>
          </div>
        ) /* !initializing */ }
      </IonContent>
    </IonPage>
  );
};

export default Account;
