import {
  IonBadge,
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonRouter,
  type InfiniteScrollCustomEvent,
  type RefresherCustomEvent,
} from '@ionic/react';
import {
  cloudDownloadOutline,
  cloudUploadOutline,
  globeOutline,
  playOutline,
  timeOutline,
  trendingUpOutline,
} from 'ionicons/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useQuiz } from '../context/QuizContext';
import {
  ApiError,
  downloadCommunityPack,
  fetchCommunityPack,
  fetchCommunityPacks,
  publishCommunityPack,
  type CommunityPackListItem,
} from '../services/backend';
import type { CustomPack } from '../types/quiz';
import './CommunityPacks.css';

const PAGE_SIZE = 20;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

type SortMode = 'newest' | 'popular';

const CommunityPacks: React.FC = () => {
  const router = useIonRouter();
  const { user, token: authToken, backendEnabled } = useAuth();
  const { packs: myPacks, savePack, startCustom } = useQuiz();

  const [items, setItems] = useState<CommunityPackListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<SortMode>('newest');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Publish modal
  const [showPublish, setShowPublish] = useState(false);
  const [publishPackId, setPublishPackId] = useState<string>('');
  const [publishDesc, setPublishDesc] = useState('');
  const [publishTags, setPublishTags] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const offset = useRef(0);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const infiniteRef = useRef<HTMLIonInfiniteScrollElement>(null);

  const load = useCallback(
    async (reset: boolean, currentSearch: string, currentSort: SortMode) => {
      if (!backendEnabled) return;
      if (reset) {
        setLoading(true);
        offset.current = 0;
      }
      try {
        const page = await fetchCommunityPacks({
          search: currentSearch.trim() || undefined,
          sort: currentSort,
          limit: PAGE_SIZE,
          offset: offset.current,
        });
        if (reset) {
          setItems(page.items);
        } else {
          setItems((prev) => [...prev, ...page.items]);
        }
        setTotal(page.total);
        offset.current += page.items.length;
        setError(null);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Failed to load packs');
      } finally {
        setLoading(false);
        void infiniteRef.current?.complete();
      }
    },
    [backendEnabled],
  );

  // Initial load + reload when sort changes
  useEffect(() => {
    void load(true, search, sort);
  }, [sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSearch = (value: string) => {
    setSearch(value);
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      void load(true, value, sort);
    }, 350);
  };

  const onRefresh = async (e: RefresherCustomEvent) => {
    await load(true, search, sort);
    await e.detail.complete();
  };

  const loadMore = async (e: InfiniteScrollCustomEvent) => {
    if (items.length >= total) {
      await e.target.complete();
      return;
    }
    await load(false, search, sort);
    await e.target.complete();
  };

  /** Convert a backend pack detail into a local CustomPack. */
  const toCustomPack = (detail: Awaited<ReturnType<typeof fetchCommunityPack>>): CustomPack => ({
    id: `cp_${detail.id}`,
    name: detail.name,
    createdAt: new Date(detail.createdAt).getTime(),
    updatedAt: Date.now(),
    questions: detail.questions.map((q) => ({
      id: q.id,
      type: q.type,
      difficulty: q.difficulty,
      question: q.question,
      correctAnswer: q.correctAnswer,
      incorrectAnswers: q.incorrectAnswers,
    })),
  });

  /** Download = persist the pack into the user's local "My Packs" list. */
  const handleDownload = async (item: CommunityPackListItem) => {
    try {
      const detail = await downloadCommunityPack(item.id);
      await savePack(toCustomPack(detail));
      setItems((prev) =>
        prev.map((p) =>
          p.id === item.id ? { ...p, downloadCount: p.downloadCount + 1 } : p,
        ),
      );
      setToast(`Saved "${item.name}" to My Packs`);
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : 'Download failed');
    }
  };

  /** Play = start a quiz straight from the community pack (also saved locally). */
  const handlePlay = async (item: CommunityPackListItem) => {
    try {
      const detail = await fetchCommunityPack(item.id);
      const pack = toCustomPack(detail);
      await savePack(pack);
      if (startCustom(pack, 20)) {
        router.push('/quiz', 'forward', 'push');
      } else {
        setToast('This pack has no playable questions yet');
      }
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : 'Could not start this pack');
    }
  };

  const openPublish = () => {
    setPublishPackId(myPacks[0]?.id ?? '');
    setPublishDesc('');
    setPublishTags('');
    setPublishError(null);
    setShowPublish(true);
  };

  const handlePublish = async () => {
    const pack = myPacks.find((p) => p.id === publishPackId);
    if (!pack || !authToken) return;
    setPublishing(true);
    setPublishError(null);
    try {
      await publishCommunityPack(authToken, {
        name: pack.name,
        description: publishDesc.trim() || undefined,
        tags: publishTags.trim() || undefined,
        questions: pack.questions.map((q) => ({
          id: q.id,
          type: q.type,
          difficulty: q.difficulty,
          question: q.question,
          correctAnswer: q.correctAnswer,
          incorrectAnswers: q.incorrectAnswers,
        })),
      });
      setShowPublish(false);
      setToast(`"${pack.name}" published to community!`);
      void load(true, search, sort);
    } catch (e) {
      setPublishError(e instanceof ApiError ? e.message : 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  if (!backendEnabled) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <div className="qr-tab-brand">
              <Logo size={30} />
              <span className="qr-tab-page">Community</span>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          <div className="qr-cpacks-offline">
            <IonIcon icon={globeOutline} />
            <h2>Community packs need a connection</h2>
            <p>Set <code>VITE_API_BASE_URL</code> and restart to browse community packs.</p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">Community</span>
          </div>
          {user && myPacks.length > 0 && (
            <IonButtons slot="end">
              <IonButton fill="clear" onClick={openPublish} aria-label="Publish a pack">
                <IonIcon slot="icon-only" icon={cloudUploadOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            value={search}
            onIonInput={(e) => onSearch(e.detail.value ?? '')}
            placeholder="Search packs…"
            debounce={0}
          />
        </IonToolbar>
        <IonToolbar>
          <IonSegment
            value={sort}
            onIonChange={(e) => setSort(e.detail.value as SortMode)}
          >
            <IonSegmentButton value="newest">
              <IonIcon icon={timeOutline} />
              <IonLabel>Newest</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="popular">
              <IonIcon icon={trendingUpOutline} />
              <IonLabel>Popular</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={onRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {loading && items.length === 0 ? (
          <div className="qr-cpacks-loading">
            <IonSpinner name="crescent" />
          </div>
        ) : error ? (
          <div className="qr-cpacks-offline">
            <IonIcon icon={globeOutline} />
            <h2>Couldn't load packs</h2>
            <p>{error}</p>
            <IonButton onClick={() => void load(true, search, sort)}>Retry</IonButton>
          </div>
        ) : items.length === 0 ? (
          <div className="qr-cpacks-offline">
            <IonIcon icon={globeOutline} />
            <h2>No packs found</h2>
            <p>
              {search
                ? 'Try a different search term.'
                : 'Be the first to publish a community pack!'}
            </p>
            {user && myPacks.length > 0 && !search && (
              <IonButton onClick={openPublish}>
                <IonIcon slot="start" icon={cloudUploadOutline} />
                Publish a pack
              </IonButton>
            )}
          </div>
        ) : (
          <>
            <IonList>
              {items.map((item) => (
                <IonItem key={item.id} className="qr-cpack-item">
                  <IonLabel className="ion-text-wrap">
                    <h2 className="qr-cpack-name">{item.name}</h2>
                    {item.description && (
                      <p className="qr-cpack-desc">{item.description}</p>
                    )}
                    <div className="qr-cpack-meta">
                      {item.tags.length > 0 &&
                        item.tags.map((tag) => (
                          <IonChip key={tag} className="qr-cpack-tag">
                            {tag}
                          </IonChip>
                        ))}
                    </div>
                    <IonNote className="qr-cpack-info">
                      {item.questionCount} questions ·{' '}
                      {item.authorDisplayName ?? 'Anonymous'} ·{' '}
                      {timeAgo(item.createdAt)}
                    </IonNote>
                  </IonLabel>
                  <div slot="end" className="qr-cpack-actions">
                    <IonBadge color="medium" className="qr-cpack-dl">
                      <IonIcon icon={cloudDownloadOutline} />
                      {item.downloadCount}
                    </IonBadge>
                    <div className="qr-cpack-btns">
                      <IonButton
                        fill="clear"
                        onClick={() => void handleDownload(item)}
                        aria-label={`Save ${item.name} to My Packs`}
                      >
                        <IonIcon slot="icon-only" icon={cloudDownloadOutline} />
                      </IonButton>
                      <IonButton
                        fill="clear"
                        onClick={() => void handlePlay(item)}
                        aria-label={`Play ${item.name}`}
                      >
                        <IonIcon slot="icon-only" icon={playOutline} />
                      </IonButton>
                    </div>
                  </div>
                </IonItem>
              ))}
            </IonList>

            <IonInfiniteScroll
              ref={infiniteRef}
              disabled={items.length >= total}
              onIonInfinite={loadMore}
            >
              <IonInfiniteScrollContent loadingText="Loading more packs…" />
            </IonInfiniteScroll>
          </>
        )}

        {/* Publish modal */}
        <IonModal isOpen={showPublish} onDidDismiss={() => setShowPublish(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Publish to Community</IonTitle>
              <IonButtons slot="start">
                <IonButton onClick={() => setShowPublish(false)}>Cancel</IonButton>
              </IonButtons>
              <IonButtons slot="end">
                <IonButton
                  strong
                  onClick={() => void handlePublish()}
                  disabled={!publishPackId || publishing}
                >
                  {publishing ? <IonSpinner name="crescent" /> : 'Publish'}
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <p className="qr-publish-hint">
              Choose one of your packs to share with the community. Everyone will
              be able to browse and play it.
            </p>

            <IonList inset>
              {myPacks.map((p) => (
                <IonItem
                  key={p.id}
                  button
                  detail={false}
                  onClick={() => setPublishPackId(p.id)}
                  className={publishPackId === p.id ? 'qr-publish-selected' : ''}
                >
                  <IonLabel>
                    <h3>{p.name}</h3>
                    <p>{p.questions.length} questions</p>
                  </IonLabel>
                  {publishPackId === p.id && (
                    <IonBadge slot="end" color="primary">Selected</IonBadge>
                  )}
                </IonItem>
              ))}
            </IonList>

            <IonList inset>
              <IonItem>
                <IonTextarea
                  label="Description"
                  labelPlacement="stacked"
                  placeholder="What is this pack about? (optional)"
                  value={publishDesc}
                  onIonInput={(e) => setPublishDesc(e.detail.value ?? '')}
                  maxlength={400}
                  rows={3}
                  autoGrow
                />
              </IonItem>
              <IonItem>
                <IonLabel position="stacked">Tags</IonLabel>
                <IonNote>Comma-separated, e.g. science,history</IonNote>
                <IonTextarea
                  label="Tags"
                  labelPlacement="stacked"
                  placeholder="e.g. science,history,movies"
                  value={publishTags}
                  onIonInput={(e) => setPublishTags(e.detail.value ?? '')}
                  maxlength={200}
                  rows={1}
                />
              </IonItem>
            </IonList>

            {publishError && (
              <IonText color="danger" className="qr-publish-error">
                {publishError}
              </IonText>
            )}
          </IonContent>
        </IonModal>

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

export default CommunityPacks;
