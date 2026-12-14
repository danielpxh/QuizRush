import {
  IonAlert,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonText,
  IonToolbar,
  IonToast,
} from '@ionic/react';
import {
  cloudOfflineOutline,
  createOutline,
  eyeOffOutline,
  eyeOutline,
  logOutOutline,
  personOutline,
  mailOutline,
  lockClosedOutline,
  logoGoogle,
  cameraOutline,
} from 'ionicons/icons';
import { useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useQuiz } from '../context/QuizContext';
import { ApiError, getGoogleAuthUrl } from '../services/backend';
import { isCloudinaryConfigured, uploadAvatar } from '../services/cloudinary';
import './Account.css';

type Mode = 'login' | 'register';
type EditField = 'displayName' | 'email' | 'password' | null;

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

const EyeToggle: React.FC<{ show: boolean; onToggle: () => void }> = ({ show, onToggle }) => (
  <IonButton
    slot="end"
    fill="clear"
    className="qr-eye-btn"
    aria-label={show ? 'Hide password' : 'Show password'}
    onClick={onToggle}
  >
    <IonIcon icon={show ? eyeOffOutline : eyeOutline} className="qr-eye-icon" />
  </IonButton>
);

const Account: React.FC = () => {
  const { backendEnabled, user, initializing, login, register, logout, logoutAllDevices, updateProfile } = useAuth();
  const { clearHistory } = useQuiz();
  const history = useHistory();

  // --- Sign-out confirmation ---
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);

  // --- Auth form state ---
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState(''); // email or username
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Profile edit state ---
  const [editing, setEditing] = useState<EditField>(null);
  const [editValue, setEditValue] = useState('');
  const [editCurrent, setEditCurrent] = useState('');
  const [showEditPw, setShowEditPw] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // --- Avatar upload ---
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const strength = passwordStrength(password);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(identifier.trim(), password, rememberMe);
      } else {
        await register(identifier.trim(), displayName.trim(), password);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That didn't go through. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    identifier.trim().length > 0 &&
    password.length >= 8 &&
    (mode === 'login' || displayName.trim().length >= 3);

  const openEdit = (field: EditField) => {
    setEditing(field);
    setEditValue(field === 'displayName' ? (user?.displayName ?? '') : '');
    setEditCurrent('');
    setEditError(null);
    setShowEditPw(false);
    setShowCurrentPw(false);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setEditBusy(true);
    setEditError(null);
    try {
      const payload =
        editing === 'displayName'
          ? { displayName: editValue.trim() }
          : editing === 'email'
          ? { email: editValue.trim(), currentPassword: editCurrent }
          : { newPassword: editValue, currentPassword: editCurrent };
      await updateProfile(payload);
      setToast(
        editing === 'displayName'
          ? 'Display name updated'
          : editing === 'email'
          ? 'Email updated'
          : 'Password updated',
      );
      setEditing(null);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Update failed. Try again.');
    } finally {
      setEditBusy(false);
    }
  };

  const canSaveEdit = () => {
    if (!editing) return false;
    if (editing === 'displayName') return editValue.trim().length >= 3;
    if (editing === 'email') return editValue.trim().length > 0 && editCurrent.length >= 8;
    return editValue.length >= 8 && editCurrent.length >= 8;
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const { url } = await uploadAvatar(file);
      await updateProfile({ avatarUrl: url });
      setToast('Profile picture updated!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setAvatarUploading(false);
      // Reset so the same file can be re-selected.
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const initial = user?.displayName?.charAt(0).toUpperCase() ?? '?';

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/settings" />
          </IonButtons>
          <div className="qr-tab-brand">
            <Logo size={28} />
            <span className="qr-tab-page">Account</span>
          </div>
          {user && editing && (
            <IonButtons slot="end">
              <IonButton onClick={() => setEditing(null)} color="medium">Cancel</IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {initializing ? (
          <div className="qr-account-state"><IonSpinner name="crescent" /></div>

        ) : !backendEnabled ? (
          <div className="qr-account-state">
            <IonIcon icon={cloudOfflineOutline} className="qr-account-state-icon" />
            <h2>Playing offline</h2>
            <p>
              Sign-in needs the QuizRush server. Set{' '}
              <code>VITE_API_BASE_URL</code> and restart.
            </p>
          </div>

        ) : user ? (
          <>
            {/* Avatar + name */}
            <div className="qr-account-profile">
              <div
                className="qr-account-avatar"
                aria-label="Profile picture"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="qr-account-avatar-img"
                  />
                ) : (
                  <span aria-hidden="true">{initial}</span>
                )}
                {isCloudinaryConfigured() && (
                  <button
                    className="qr-avatar-upload-btn"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change profile picture"
                    disabled={avatarUploading}
                  >
                    {avatarUploading ? (
                      <IonSpinner name="crescent" className="qr-avatar-spinner" />
                    ) : (
                      <IonIcon icon={cameraOutline} />
                    )}
                  </button>
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => void handleAvatarChange(e)}
              />
              <h2 className="qr-account-name">{user.displayName}</h2>
              <IonNote className="qr-account-email">{user.email}</IonNote>
              {isCloudinaryConfigured() && (
                <IonNote className="qr-avatar-hint">Tap the photo to change it</IonNote>
              )}
            </div>

            {/* Profile edit section */}
            {editing === null ? (
              <>
                <IonList inset>
                  <IonListHeader><IonLabel>Edit profile</IonLabel></IonListHeader>
                  {isCloudinaryConfigured() && (
                    <IonItem button detail={false} onClick={() => avatarInputRef.current?.click()}>
                      <IonIcon slot="start" icon={cameraOutline} color="primary" />
                      <IonLabel>
                        <h3>Profile picture</h3>
                        <p>{user.avatarUrl ? 'Change photo' : 'Add a photo'}</p>
                      </IonLabel>
                      {avatarUploading ? (
                        <IonSpinner slot="end" name="crescent" />
                      ) : (
                        <IonIcon slot="end" icon={createOutline} color="medium" />
                      )}
                    </IonItem>
                  )}
                  <IonItem button detail onClick={() => openEdit('displayName')}>
                    <IonIcon slot="start" icon={personOutline} color="primary" />
                    <IonLabel>
                      <h3>Display name</h3>
                      <p>{user.displayName}</p>
                    </IonLabel>
                    <IonIcon slot="end" icon={createOutline} color="medium" />
                  </IonItem>
                  <IonItem button detail onClick={() => openEdit('email')}>
                    <IonIcon slot="start" icon={mailOutline} color="primary" />
                    <IonLabel>
                      <h3>Email</h3>
                      <p>{user.email}</p>
                    </IonLabel>
                    <IonIcon slot="end" icon={createOutline} color="medium" />
                  </IonItem>
                  <IonItem button detail onClick={() => openEdit('password')}>
                    <IonIcon slot="start" icon={lockClosedOutline} color="primary" />
                    <IonLabel><h3>Password</h3><p>••••••••</p></IonLabel>
                    <IonIcon slot="end" icon={createOutline} color="medium" />
                  </IonItem>
                </IonList>

                <div className="qr-auth-submit">
                  <IonButton
                    expand="block" fill="outline" color="medium"
                    onClick={() => setShowLogoutAlert(true)}
                  >
                    <IonIcon slot="start" icon={logOutOutline} />
                    Sign out
                  </IonButton>
                </div>
              </>
            ) : (
              <div className="qr-auth">
                <IonList inset className="qr-auth-fields">
                  {editing === 'displayName' && (
                    <IonItem>
                      <IonInput
                        label="New display name"
                        labelPlacement="floating"
                        value={editValue}
                        onIonInput={(e) => setEditValue(e.detail.value ?? '')}
                      />
                    </IonItem>
                  )}
                  {editing === 'email' && (
                    <IonItem>
                      <IonInput
                        label="New email"
                        labelPlacement="floating"
                        type="email"
                        value={editValue}
                        onIonInput={(e) => setEditValue(e.detail.value ?? '')}
                      />
                    </IonItem>
                  )}
                  {editing === 'password' && (
                    <IonItem>
                      <IonInput
                        label="New password"
                        labelPlacement="floating"
                        type={showEditPw ? 'text' : 'password'}
                        value={editValue}
                        onIonInput={(e) => setEditValue(e.detail.value ?? '')}
                      />
                      <EyeToggle show={showEditPw} onToggle={() => setShowEditPw(v => !v)} />
                    </IonItem>
                  )}
                  {(editing === 'email' || editing === 'password') && (
                    <IonItem>
                      <IonInput
                        label="Current password"
                        labelPlacement="floating"
                        type={showCurrentPw ? 'text' : 'password'}
                        value={editCurrent}
                        onIonInput={(e) => setEditCurrent(e.detail.value ?? '')}
                      />
                      <EyeToggle show={showCurrentPw} onToggle={() => setShowCurrentPw(v => !v)} />
                    </IonItem>
                  )}
                </IonList>

                {editing === 'password' && editValue.length > 0 && (
                  <div className="qr-strength">
                    <div className="qr-strength-bar">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="qr-strength-segment"
                          style={{ background: i < passwordStrength(editValue) ? STRENGTH_COLOR[passwordStrength(editValue)] : undefined }} />
                      ))}
                    </div>
                    <span className="qr-strength-label"
                      style={{ color: STRENGTH_COLOR[passwordStrength(editValue)] }}>
                      {STRENGTH_LABEL[passwordStrength(editValue)]}
                    </span>
                  </div>
                )}

                {editError && (
                  <IonText color="danger" className="qr-auth-error">{editError}</IonText>
                )}

                <div className="qr-auth-submit">
                  <IonButton
                    expand="block" size="large"
                    disabled={!canSaveEdit() || editBusy}
                    onClick={() => void saveEdit()}
                  >
                    {editBusy ? <IonSpinner name="crescent" /> : 'Save changes'}
                  </IonButton>
                </div>
              </div>
            )}
          </>

        ) : (
          /* ---- Sign-in / Register form ---- */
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
              <IonSegment value={mode}
                onIonChange={(e) => { setMode(e.detail.value as Mode); setError(null); }}>
                <IonSegmentButton value="login"><IonLabel>Sign in</IonLabel></IonSegmentButton>
                <IonSegmentButton value="register"><IonLabel>Register</IonLabel></IonSegmentButton>
              </IonSegment>
            </div>

            <IonList inset className="qr-auth-fields">
              <IonItem>
                <IonInput
                  label={mode === 'login' ? 'Email or username' : 'Email'}
                  labelPlacement="floating"
                  type={mode === 'login' ? 'text' : 'email'}
                  inputmode={mode === 'login' ? 'text' : 'email'}
                  autocomplete="email"
                  value={identifier}
                  onIonInput={(e) => setIdentifier(e.detail.value ?? '')}
                />
              </IonItem>

              {mode === 'register' && (
                <IonItem>
                  <IonInput
                    label="Display name" labelPlacement="floating"
                    autocomplete="username"
                    value={displayName} onIonInput={(e) => setDisplayName(e.detail.value ?? '')}
                  />
                </IonItem>
              )}

              <IonItem>
                <IonInput
                  label="Password" labelPlacement="floating"
                  type={showPassword ? 'text' : 'password'}
                  autocomplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password} onIonInput={(e) => setPassword(e.detail.value ?? '')}
                />
                <EyeToggle show={showPassword} onToggle={() => setShowPassword(v => !v)} />
              </IonItem>
            </IonList>

            {mode === 'register' && password.length > 0 && (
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

            {mode === 'login' && (
              <div className="qr-remember">
                <IonCheckbox
                  checked={rememberMe}
                  onIonChange={(e) => setRememberMe(e.detail.checked)}
                  labelPlacement="end"
                >
                  Remember me
                </IonCheckbox>
              </div>
            )}

            {error && (
              <IonText color="danger" className="qr-auth-error">{error}</IonText>
            )}

            <div className="qr-auth-submit">
              <IonButton expand="block" size="large"
                disabled={!canSubmit || busy} onClick={() => void submit()}>
                {busy ? <IonSpinner name="crescent" />
                  : mode === 'login' ? 'Sign in' : 'Create account'}
              </IonButton>

              <div className="qr-auth-divider"><span>or</span></div>

              <IonButton
                expand="block" size="large" fill="outline" color="medium"
                onClick={() => { window.location.href = getGoogleAuthUrl(); }}
              >
                <IonIcon slot="start" icon={logoGoogle} />
                Continue with Google
              </IonButton>
            </div>

            {mode === 'login' && (
              <div className="qr-auth-forgot">
                <IonButton
                  fill="clear" size="small" color="medium"
                  onClick={() => history.push('/forgot-password')}
                >
                  Forgot password?
                </IonButton>
              </div>
            )}

            {mode === 'register' && (
              <IonNote className="qr-auth-hint">
                Min. 8 characters for the password · 3–20 for the display name.
              </IonNote>
            )}
          </div>
        )}

        <IonAlert
          isOpen={showLogoutAlert}
          onDidDismiss={() => setShowLogoutAlert(false)}
          header="Sign out"
          message="Do you want to clear your local quiz history too?"
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            {
              text: 'Keep history',
              handler: () => { void logout(); },
            },
            {
              text: 'Clear history',
              role: 'destructive',
              handler: () => { void clearHistory(); void logout(); },
            },
            {
              text: 'Log out all devices',
              role: 'destructive',
              handler: () => { void logoutAllDevices(); },
            },
          ]}
        />
        <IonToast
          isOpen={toast !== null}
          message={toast ?? ''}
          duration={2500}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Account;
