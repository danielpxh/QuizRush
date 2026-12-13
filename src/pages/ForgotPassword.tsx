import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonToolbar,
} from '@ionic/react';
import { useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/backend';

const ForgotPassword: React.FC = () => {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    if (!email.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/account" />
          </IonButtons>
          <div className="qr-tab-brand">
            <Logo size={28} />
            <span className="qr-tab-page">Reset password</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="qr-auth">
          <div className="qr-auth-head">
            <Logo size={52} />
            <h1 className="qr-auth-title">Forgot password?</h1>
            {!sent ? (
              <p className="qr-auth-sub">
                Enter your email and we'll send you a link to reset your password.
              </p>
            ) : (
              <p className="qr-auth-sub">
                Check your inbox — if that email is registered you'll receive a reset link shortly.
              </p>
            )}
          </div>

          {!sent ? (
            <>
              <IonList inset className="qr-auth-fields">
                <IonItem>
                  <IonInput
                    label="Email address"
                    labelPlacement="floating"
                    type="email"
                    inputmode="email"
                    autocomplete="email"
                    value={email}
                    onIonInput={(e) => setEmail(e.detail.value ?? '')}
                    onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                  />
                </IonItem>
              </IonList>

              {error && (
                <IonText color="danger" className="qr-auth-error">{error}</IonText>
              )}

              <div className="qr-auth-submit">
                <IonButton
                  expand="block"
                  size="large"
                  disabled={email.trim().length === 0 || busy}
                  onClick={() => void submit()}
                >
                  {busy ? <IonSpinner name="crescent" /> : 'Send reset link'}
                </IonButton>
              </div>

              <IonNote className="qr-auth-hint">
                The link expires after 1 hour.
              </IonNote>
            </>
          ) : (
            <div className="qr-auth-submit">
              <IonButton expand="block" size="large" fill="outline" routerLink="/account">
                Back to sign in
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ForgotPassword;
