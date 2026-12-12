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
import { cloudOfflineOutline, eyeOffOutline, eyeOutline, logOutOutline } from 'ionicons/icons';
import { useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/backend';
import './Account.css';

type Mode = 'login' | 'register';

/** 0–4 password strength score (zxcvbn-style but lightweight). */
function passwordStrength(pw: string): number {
  if (pw.length < 6) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

const STRENGTH_LABEL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLOR = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'];

const Account: React.FC = () => {
  const { backendEnabled, user, initializing, login, register, logout } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrength(password);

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
            <IonBackButton defaultHref="/tabs/settings" />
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
              <code>VITE_API_BASE_URL</code> at it and restart to enable online
              play.
            </p>
          </div>
        ) : user ? (
          <div className="qr-account-profile">
            <div className="qr-account-avatar" aria-hidden="true">{initial}</div>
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
                {mode === 'login' ? 'Welcome back' : 'Create account'}
              </h1>
              <p className="qr-auth-sub">
                {mode === 'login'
                  ? 'Sign in to save scores and climb the leaderboard.'
                  : 'Pick a name, set a password, and start competing.'}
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
                  <IonLabel>Register</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>

            <IonList inset className="qr-auth-fields">
              <IonItem>
                <IonInput
                  label="Email"
                  labelPlacement="floating"
                  type="email"
                  inputmode="email"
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
                  type={showPassword ? 'text' : 'password'}
                  autocomplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onIonInput={(e) => setPassword(e.detail.value ?? '')}
                />
                <IonButton
                  slot="end"
                  fill="clear"
                  size="small"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <IonIcon icon={showPassword ? eyeOffOutline : eyeOutline} />
                </IonButton>
              </IonItem>
            </IonList>

            {/* Password strength bar — only on register */}
            {mode === 'register' && password.length > 0 && (
              <div className="qr-strength">
                <div className="qr-strength-bar">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="qr-strength-segment"
                      style={{
                        background: i < strength ? STRENGTH_COLOR[strength] : undefined,
                      }}
                    />
                  ))}
                </div>
                <span
                  className="qr-strength-label"
                  style={{ color: STRENGTH_COLOR[strength] }}
                >
                  {STRENGTH_LABEL[strength]}
                </span>
              </div>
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

            {mode === 'register' && (
              <IonNote className="qr-auth-hint">
                Min. 8 characters for the password · 3+ for the display name.
              </IonNote>
            )}
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default Account;
