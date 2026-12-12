import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonToolbar,
  useIonRouter,
} from '@ionic/react';
import {
  addOutline,
  createOutline,
  libraryOutline,
  playOutline,
  trashOutline,
} from 'ionicons/icons';
import Logo from '../components/Logo';
import { useQuiz } from '../context/QuizContext';
import { newPack, playableCount } from '../services/customPacks';
import './Packs.css';

const Packs: React.FC = () => {
  const router = useIonRouter();
  const { packs, savePack, removePack, startCustom } = useQuiz();

  const createPack = async () => {
    const pack = newPack('New pack');
    await savePack(pack);
    router.push(`/packs/${pack.id}`, 'forward');
  };

  const play = (packId: string) => {
    const pack = packs.find((p) => p.id === packId);
    if (pack && startCustom(pack, 0)) {
      router.push('/quiz', 'forward', 'push');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">My Packs</span>
          </div>
          <IonButtons slot="end">
            <IonButton onClick={createPack} aria-label="Create pack">
              <IonIcon slot="icon-only" icon={addOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        {packs.length === 0 ? (
          <div className="qr-packs-empty">
            <IonIcon icon={libraryOutline} />
            <h2>No custom packs yet</h2>
            <p>Create your own set of questions and play them anytime.</p>
            <IonButton onClick={createPack}>
              <IonIcon slot="start" icon={addOutline} />
              Create a pack
            </IonButton>
          </div>
        ) : (
          <IonList>
            {packs.map((pack) => {
              const count = playableCount(pack);
              return (
                <IonItemSliding key={pack.id}>
                  <IonItem button onClick={() => router.push(`/packs/${pack.id}`)}>
                    <IonLabel>
                      <h2>{pack.name}</h2>
                      <IonNote>
                        {count} playable question{count === 1 ? '' : 's'}
                      </IonNote>
                    </IonLabel>
                    {count > 0 && (
                      <IonButton
                        slot="end"
                        fill="clear"
                        onClick={(e) => {
                          e.stopPropagation();
                          play(pack.id);
                        }}
                        aria-label={`Play ${pack.name}`}
                      >
                        <IonIcon slot="icon-only" icon={playOutline} />
                      </IonButton>
                    )}
                  </IonItem>
                  <IonItemOptions slot="end">
                    <IonItemOption
                      onClick={() => router.push(`/packs/${pack.id}`)}
                    >
                      <IonIcon slot="icon-only" icon={createOutline} />
                    </IonItemOption>
                    <IonItemOption
                      color="danger"
                      onClick={() => void removePack(pack.id)}
                    >
                      <IonIcon slot="icon-only" icon={trashOutline} />
                    </IonItemOption>
                  </IonItemOptions>
                </IonItemSliding>
              );
            })}
          </IonList>
        )}
      </IonContent>
    </IonPage>
  );
};

export default Packs;
