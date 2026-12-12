import {
  IonBackButton,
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
  IonToast,
  IonToolbar,
  useIonRouter,
} from '@ionic/react';
import {
  addOutline,
  cloudDownloadOutline,
  cloudUploadOutline,
  createOutline,
  libraryOutline,
  playOutline,
  trashOutline,
} from 'ionicons/icons';
import { useRef, useState } from 'react';
import Logo from '../components/Logo';
import { useQuiz } from '../context/QuizContext';
import { newPack, playableCount } from '../services/customPacks';
import type { CustomPack } from '../types/quiz';
import './Packs.css';

/** Download all packs as a JSON file. */
function exportPacks(packs: CustomPack[]): void {
  const json = JSON.stringify(packs, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quizrush-packs-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

const Packs: React.FC = () => {
  const router = useIonRouter();
  const { packs, savePack, removePack, startCustom } = useQuiz();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);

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

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const raw = JSON.parse(evt.target?.result as string) as unknown;
        // Accept a single pack object or an array of packs.
        const incoming: CustomPack[] = Array.isArray(raw) ? raw : [raw as CustomPack];
        let count = 0;
        for (const pack of incoming) {
          if (pack && typeof pack.id === 'string' && typeof pack.name === 'string') {
            // Assign a fresh id to avoid collisions with existing packs.
            await savePack({
              ...pack,
              id: `pack_${Date.now().toString(36)}_${count}`,
              createdAt: pack.createdAt ?? Date.now(),
              updatedAt: Date.now(),
            });
            count++;
          }
        }
        setToast(`Imported ${count} pack${count === 1 ? '' : 's'}`);
      } catch {
        setToast('Import failed — invalid file format');
      }
    };
    reader.readAsText(file);
    // Reset so the same file can be re-imported.
    e.target.value = '';
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/home" />
          </IonButtons>
          <div className="qr-tab-brand">
            <Logo size={28} />
            <span className="qr-tab-page">My Packs</span>
          </div>
          <IonButtons slot="end">
            {packs.length > 0 && (
              <IonButton
                fill="clear"
                onClick={() => exportPacks(packs)}
                aria-label="Export packs"
              >
                <IonIcon slot="icon-only" icon={cloudDownloadOutline} />
              </IonButton>
            )}
            <IonButton
              fill="clear"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import packs"
            >
              <IonIcon slot="icon-only" icon={cloudUploadOutline} />
            </IonButton>
            <IonButton fill="clear" onClick={createPack} aria-label="Create pack">
              <IonIcon slot="icon-only" icon={addOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      {/* Hidden file input for import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={handleImport}
      />

      <IonContent fullscreen>
        {packs.length === 0 ? (
          <div className="qr-packs-empty">
            <IonIcon icon={libraryOutline} />
            <h2>No custom packs yet</h2>
            <p>Create your own or import a JSON file from another device.</p>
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
                    <IonItemOption onClick={() => router.push(`/packs/${pack.id}`)}>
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

export default Packs;
