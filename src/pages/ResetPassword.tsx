import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonToolbar,
} from '@ionic/react';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';
import { useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/backend';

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

const ResetPassword: React.FC = () => {
  const { resetPassword } = useAuth();
  const history = useHistory();
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('token') ?? '';

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const strength = passwordStrength(password);

  const submit = async () => {
    if (!token) {
      setError('Invalid or missing reset token. Please request a new link.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Something went wrong. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={28} />
            <span className="qr-tab-page">New password</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="qr-auth">
          <div className="qr-auth-head">
            <Logo size={52} />
            <h1 className="qr-auth-title">Set new password</h1>
            {!done ? (
              <p className="qr-auth-sub">Choose a strong password for your account.</p>
            ) : (
              <p className="qr-auth-sub">
                Your password has been updated. You can now sign in.
              </p>
            )}
          </div>

          {!done ? (
            <>
              {!token && (
                <IonText color="danger" className="qr-auth-error">
                  This link is invalid or has expired. Please request a new one.
                </IonText>
              )}

              <IonList inset className="qr-auth-fields">
                <IonItem>
                  <IonInput
                    label="New password"
                    labelPlacement="floating"
                    type={showPassword ? 'text' : 'password'}
                    autocomplete="new-password"
                    value={password}
                    onIonInput={(e) => setPassword(e.detail.value ?? '')}
                    onKeyDown={(e) => { if (e.key === 'Enter' && password.length >= 8) void submit(); }}
                  />
                  <IonButton
                    slot="end" fill="clear" className="qr-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(v => !v)}
                  >
                    <IonIcon icon={showPassword ? eyeOffOutline : eyeOutline} className="qr-eye-icon" />
                  </IonButton>
                </IonItem>
              </IonList>

              {password.length > 0 && (
                <div className="qr-strength">
                  <div className="qr-strength-bar">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="qr-strength-segment"
                        style={{ background: i < strength ? STRENGTH_COLOR[strength] : undefined }} />
                    ))}
                  </div>
                  <span className="qr-strength-label" style={{ color: STRENGTH_COLOR[strength] }}>
                    {STRENGTH_LABEL[strength]}
                  </span>
                </div>
              )}

              {error && (
                <IonText color="danger" className="qr-auth-error">{error}</IonText>
              )}

              <div className="qr-auth-submit">
                <IonButton
                  expand="block" size="large"
                  disabled={password.length < 8 || !token || busy}
                  onClick={() => void submit()}
                >
                  {busy ? <IonSpinner name="crescent" /> : 'Update password'}
                </IonButton>
              </div>

              <IonNote className="qr-auth-hint">Minimum 8 characters.</IonNote>
            </>
          ) : (
            <div className="qr-auth-submit">
              <IonButton
                expand="block" size="large"
                onClick={() => history.replace('/account')}
              >
                Sign in
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ResetPassword;
