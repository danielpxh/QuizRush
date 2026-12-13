/**
 * Landing page after Google OAuth redirect.
 * The server redirects to /auth/callback?token=...&id=...&email=...&displayName=...
 * We parse those params, store the session, and push to /tabs/home.
 */
import { IonContent, IonPage, IonSpinner, IonText } from '@ionic/react';
import { useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthCallback: React.FC = () => {
  const { handleGoogleCallback } = useAuth();
  const history = useHistory();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const ok = await handleGoogleCallback(location.search);
      if (ok) {
        history.replace('/tabs/home');
      } else {
        setError('Google sign-in failed. Please try again.');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <IonPage>
      <IonContent>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16 }}>
          {error ? (
            <>
              <IonText color="danger">{error}</IonText>
              <a href="/account">Back to sign in</a>
            </>
          ) : (
            <>
              <IonSpinner name="crescent" />
              <IonText color="medium">Signing you in…</IonText>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AuthCallback;
