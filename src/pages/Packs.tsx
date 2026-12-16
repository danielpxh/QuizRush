import {
  IonActionSheet,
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
import BrandLink from '../components/BrandLink';
import { useQuiz } from '../context/QuizContext';
import { newPack, playableCount } from '../services/customPacks';
import {
  CSV_TEMPLATE,
  IMPORT_ACCEPT,
  parsePackFile,
  toCsv,
  toXlsx,
  xlsxTemplate,
} from '../services/packFiles';
import type { CustomPack } from '../types/quiz';
import './Packs.css';

/** Save text as a file in the user's downloads. */
function download(name: string, content: string | Uint8Array, mime: string): void {
  const url = URL.createObjectURL(new Blob([content as BlobPart], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const today = () => new Date().toISOString().slice(0, 10);
// The leading BOM makes Excel read accented letters correctly.
const downloadCsv = (name: string, csv: string) =>
  download(name, `\uFEFF${csv}`, 'text/csv;charset=utf-8');

/** `tab` is set when shown as a bottom tab, which needs no back button. */
const Packs: React.FC<{ tab?: boolean }> = ({ tab }) => {
  const router = useIonRouter();
  const { packs, savePack, removePack, startCustom } = useQuiz();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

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
        const bytes = new Uint8Array(evt.target?.result as ArrayBuffer);
        const result = await parsePackFile(file.name, bytes);
        for (const pack of result.packs) await savePack(pack);
        const added = result.packs.reduce((n, p) => n + p.questions.length, 0);
        if (!added) {
          setToast('Nothing imported: no complete questions found');
          return;
        }
        setToast(
          `Imported ${added} question${added === 1 ? '' : 's'}` +
            (result.duplicates ? `, skipped ${result.duplicates} repeated` : '') +
            (result.incomplete ? `, skipped ${result.incomplete} incomplete` : ''),
        );
      } catch {
        setToast('Import failed. Check the file type and columns, or start from a template.');
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset so the same file can be re-imported.
    e.target.value = '';
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          {!tab && (
            <IonButtons slot="start">
              <IonBackButton defaultHref="/tabs/home" />
            </IonButtons>
          )}
          <BrandLink page="Create Your Packs" logoSize={28} />
        </IonToolbar>
      </IonHeader>

      {/* Hidden file input for import */}
      <input
        ref={fileInputRef}
        type="file"
        accept={IMPORT_ACCEPT}
        style={{ display: 'none' }}
        onChange={handleImport}
      />

      <IonContent fullscreen>
        <div className="qr-packs-tools">
          <IonButton onClick={createPack}>
            <IonIcon slot="start" icon={addOutline} />
            New pack
          </IonButton>
          <IonButton fill="outline" onClick={() => fileInputRef.current?.click()}>
            <IonIcon slot="start" icon={cloudUploadOutline} />
            Import
          </IonButton>
          <IonButton fill="outline" disabled={!packs.length} onClick={() => setExporting(true)}>
            <IonIcon slot="start" icon={cloudDownloadOutline} />
            Export
          </IonButton>
        </div>
        <p className="qr-packs-help">
          Import Excel (.xlsx), CSV, TSV, ODS, JSON or Aiken text (.txt) files. Start from a
          template:{' '}
          <button
            type="button"
            onClick={() => download('quizrush-template.xlsx', xlsxTemplate(), XLSX_MIME)}
          >
            Excel
          </button>{' '}
          or{' '}
          <button type="button" onClick={() => downloadCsv('quizrush-template.csv', CSV_TEMPLATE)}>
            CSV
          </button>
          .
        </p>

        {packs.length === 0 ? (
          <div className="qr-packs-empty">
            <IonIcon icon={libraryOutline} />
            <h2>No custom packs yet</h2>
            <p>Tap New pack to write your own, or Import a file.</p>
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

        <IonActionSheet
          isOpen={exporting}
          header="Export all packs as"
          onDidDismiss={() => setExporting(false)}
          buttons={[
            {
              text: 'JSON (backup or move to another device)',
              handler: () =>
                download(`quizrush-packs-${today()}.json`, JSON.stringify(packs, null, 2), 'application/json'),
            },
            {
              text: 'Excel (.xlsx)',
              handler: () => download(`quizrush-packs-${today()}.xlsx`, toXlsx(packs), XLSX_MIME),
            },
            {
              text: 'CSV (Google Sheets and other apps)',
              handler: () => downloadCsv(`quizrush-packs-${today()}.csv`, toCsv(packs)),
            },
            { text: 'Cancel', role: 'cancel' },
          ]}
        />

        <IonToast
          isOpen={toast !== null}
          message={toast ?? ''}
          duration={4000}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Packs;
