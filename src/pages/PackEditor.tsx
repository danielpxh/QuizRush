import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/react';
import { addOutline, saveOutline, trashOutline } from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Logo from '../components/Logo';
import { useQuiz } from '../context/QuizContext';
import {
  isQuestionComplete,
  newQuestion,
  playableCount,
} from '../services/customPacks';
import type { CustomPack, CustomQuestion, Difficulty } from '../types/quiz';
import './PackEditor.css';

const PackEditor: React.FC = () => {
  const router = useIonRouter();
  const { id } = useParams<{ id: string }>();
  const { packs, savePack } = useQuiz();

  const existing = useMemo(() => packs.find((p) => p.id === id), [packs, id]);
  const [draft, setDraft] = useState<CustomPack | null>(existing ?? null);

  useEffect(() => {
    if (existing && !draft) setDraft(existing);
  }, [existing, draft]);

  if (!draft) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonBackButton defaultHref="/packs" />
            </IonButtons>
            <IonTitle>Pack</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <IonText color="medium">This pack could not be found.</IonText>
        </IonContent>
      </IonPage>
    );
  }

  const update = (patch: Partial<CustomPack>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));

  const updateQuestion = (qid: string, patch: Partial<CustomQuestion>) =>
    update({
      questions: draft.questions.map((q) =>
        q.id === qid ? { ...q, ...patch } : q,
      ),
    });

  const updateIncorrect = (qid: string, idx: number, value: string) =>
    update({
      questions: draft.questions.map((q) => {
        if (q.id !== qid) return q;
        const incorrect = [...q.incorrectAnswers];
        incorrect[idx] = value;
        return { ...q, incorrectAnswers: incorrect };
      }),
    });

  const addQuestion = () =>
    update({ questions: [...draft.questions, newQuestion()] });

  const removeQuestion = (qid: string) =>
    update({ questions: draft.questions.filter((q) => q.id !== qid) });

  const save = async () => {
    await savePack(draft);
    router.push('/packs', 'back');
  };

  const playable = playableCount(draft);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/packs" />
          </IonButtons>
          <div className="qr-tab-brand">
            <Logo size={26} />
            <span className="qr-tab-page">Edit Pack</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonList inset>
          <IonItem>
            <IonInput
              label="Pack name"
              labelPlacement="stacked"
              value={draft.name}
              onIonInput={(e) => update({ name: e.detail.value ?? '' })}
            />
          </IonItem>
        </IonList>

        <div className="qr-pe-count">
          <IonNote>
            {playable} of {draft.questions.length} question
            {draft.questions.length === 1 ? '' : 's'} ready to play
          </IonNote>
        </div>

        {draft.questions.map((q, qi) => (
          <IonList inset key={q.id} className="qr-pe-question">
            <div className="qr-pe-qhead">
              <strong>Question {qi + 1}</strong>
              <div className="qr-pe-qhead-right">
                {!isQuestionComplete(q) && (
                  <IonNote color="warning">Incomplete</IonNote>
                )}
                <IonButton
                  fill="clear"
                  color="danger"
                  size="small"
                  onClick={() => removeQuestion(q.id)}
                  aria-label="Remove question"
                >
                  <IonIcon slot="icon-only" icon={trashOutline} />
                </IonButton>
              </div>
            </div>

            <div className="qr-pe-segment">
              <IonSegment
                value={q.type}
                onIonChange={(e) =>
                  updateQuestion(q.id, { type: e.detail.value as CustomQuestion['type'] })
                }
              >
                <IonSegmentButton value="multiple">
                  <IonLabel>Multiple</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="boolean">
                  <IonLabel>True / False</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>

            <IonItem>
              <IonInput
                label="Question"
                labelPlacement="stacked"
                value={q.question}
                onIonInput={(e) => updateQuestion(q.id, { question: e.detail.value ?? '' })}
              />
            </IonItem>

            <IonItem>
              <IonSelect
                label="Difficulty"
                value={q.difficulty}
                interface="popover"
                onIonChange={(e) =>
                  updateQuestion(q.id, { difficulty: e.detail.value as Difficulty })
                }
              >
                <IonSelectOption value="easy">Easy</IonSelectOption>
                <IonSelectOption value="medium">Medium</IonSelectOption>
                <IonSelectOption value="hard">Hard</IonSelectOption>
              </IonSelect>
            </IonItem>

            {q.type === 'boolean' ? (
              <IonItem>
                <IonSelect
                  label="Correct answer"
                  value={q.correctAnswer === 'False' ? 'False' : 'True'}
                  interface="popover"
                  onIonChange={(e) =>
                    updateQuestion(q.id, { correctAnswer: e.detail.value })
                  }
                >
                  <IonSelectOption value="True">True</IonSelectOption>
                  <IonSelectOption value="False">False</IonSelectOption>
                </IonSelect>
              </IonItem>
            ) : (
              <>
                <IonItem>
                  <IonInput
                    label="Correct answer"
                    labelPlacement="stacked"
                    value={q.correctAnswer}
                    onIonInput={(e) =>
                      updateQuestion(q.id, { correctAnswer: e.detail.value ?? '' })
                    }
                  />
                </IonItem>
                {q.incorrectAnswers.map((ans, ai) => (
                  <IonItem key={ai}>
                    <IonInput
                      label={`Wrong answer ${ai + 1}`}
                      labelPlacement="stacked"
                      value={ans}
                      onIonInput={(e) =>
                        updateIncorrect(q.id, ai, e.detail.value ?? '')
                      }
                    />
                  </IonItem>
                ))}
              </>
            )}
          </IonList>
        ))}

        <div className="qr-pe-add">
          <IonButton expand="block" fill="outline" onClick={addQuestion}>
            <IonIcon slot="start" icon={addOutline} />
            Add question
          </IonButton>
        </div>

        {/* Sticky save button */}
        <div className="qr-pe-save">
          <IonButton expand="block" size="large" onClick={() => void save()}>
            <IonIcon slot="start" icon={saveOutline} />
            Save pack
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default PackEditor;
