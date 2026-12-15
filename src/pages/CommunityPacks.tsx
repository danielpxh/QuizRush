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
  IonSelect,
  IonSelectOption,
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
  closeCircleOutline,
  cloudDownloadOutline,
  cloudUploadOutline,
  filterOutline,
  globeOutline,
  playOutline,
} from 'ionicons/icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  type CommunityPackSort,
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

interface PackFilters {
  search: string;
  sort: CommunityPackSort;
  tags: string[];
  minQuestions: number;
}

const DEFAULT_FILTERS: PackFilters = {
  search: '',
  sort: 'newest',
  tags: [],
  minQuestions: 0,
};

const CommunityPacks: React.FC = () => {
  const router = useIonRouter();
  const { user, token: authToken, backendEnabled } = useAuth();
  const { packs: myPacks, savePack, startCustom } = useQuiz();

  const [items, setItems] = useState<CommunityPackListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PackFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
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

  // Stable dependency for reload effects: filters serialized.
  const filtersKey = `${filters.sort}|${filters.tags.join(',')}|${filters.minQuestions}`;

  const load = useCallback(
    async (reset: boolean, current: PackFilters) => {
      if (!backendEnabled) return;
      if (reset) {
        setLoading(true);
        offset.current = 0;
      }
      try {
        const page = await fetchCommunityPacks({
          search: current.search.trim() || undefined,
          sort: current.sort,
          tags: current.tags.length ? current.tags : undefined,
          minQuestions: current.minQuestions || undefined,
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

  // Reload whenever sort/tag/min-question filters change (search is debounced).
  useEffect(() => {
    void load(true, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  // Tag choices are derived from the packs currently loaded.
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    items.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [items]);

  const filtersActive =
    filters.search.trim() !== '' ||
    filters.tags.length > 0 ||
    filters.minQuestions > 0 ||
    filters.sort !== DEFAULT_FILTERS.sort;

  const onSearch = (value: string) => {
    setFilters((f) => ({ ...f, search: value }));
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      void load(true, { ...filters, search: value });
    }, 350);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    void load(true, DEFAULT_FILTERS);
  };

  const onRefresh = async (e: RefresherCustomEvent) => {
    await load(true, filters);
    await e.detail.complete();
  };

  const loadMore = async (e: InfiniteScrollCustomEvent) => {
    if (items.length >= total) {
      await e.target.complete();
      return;
    }
    await load(false, filters);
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
      void load(true, filters);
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
          <IonButtons slot="end">
            <IonButton
              fill="clear"
              color={filtersActive ? 'primary' : 'medium'}
              onClick={() => setShowFilters((v) => !v)}
              aria-label="Toggle sort and filters"
            >
              <IonIcon slot="icon-only" icon={filterOutline} />
            </IonButton>
            {user && myPacks.length > 0 && (
              <IonButton fill="clear" onClick={openPublish} aria-label="Publish a pack">
                <IonIcon slot="icon-only" icon={cloudUploadOutline} />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            value={filters.search}
            onIonInput={(e) => onSearch(e.detail.value ?? '')}
            placeholder="Search packs…"
            debounce={0}
          />
        </IonToolbar>

        {/* Sort + filter controls */}
        {showFilters && (
          <IonToolbar className="qr-cfilter-toolbar">
            <div className="qr-cfilter-row">
              <IonSelect
                label="Sort"
                labelPlacement="stacked"
                interface="popover"
                value={filters.sort}
                onIonChange={(e) =>
                  setFilters((f) => ({ ...f, sort: e.detail.value as CommunityPackSort }))
                }
                className="qr-cfilter-select"
              >
                <IonSelectOption value="newest">Newest first</IonSelectOption>
                <IonSelectOption value="popular">Most downloaded</IonSelectOption>
                <IonSelectOption value="name">Name A–Z</IonSelectOption>
                <IonSelectOption value="questions">Most questions</IonSelectOption>
              </IonSelect>
              <IonSelect
                label="Tags"
                labelPlacement="stacked"
                interface="popover"
                multiple
                value={filters.tags}
                onIonChange={(e) =>
                  setFilters((f) => ({ ...f, tags: (e.detail.value as string[]) ?? [] }))
                }
                className="qr-cfilter-select"
              >
                {availableTags.map((tag) => (
                  <IonSelectOption key={tag} value={tag}>
                    {tag}
                  </IonSelectOption>
                ))}
              </IonSelect>
              <IonSelect
                label="Questions"
                labelPlacement="stacked"
                interface="popover"
                value={filters.minQuestions}
                onIonChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    minQuestions: (e.detail.value as number) ?? 0,
                  }))
                }
                className="qr-cfilter-select"
              >
                <IonSelectOption value={0}>Any size</IonSelectOption>
                <IonSelectOption value={5}>5+ questions</IonSelectOption>
                <IonSelectOption value={10}>10+ questions</IonSelectOption>
                <IonSelectOption value={20}>20+ questions</IonSelectOption>
              </IonSelect>
            </div>
            {filtersActive && (
              <div className="qr-cfilter-clear">
                <IonButton fill="clear" size="small" onClick={clearFilters}>
                  <IonIcon slot="start" icon={closeCircleOutline} />
                  Clear search & filters
                </IonButton>
              </div>
            )}
          </IonToolbar>
        )}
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
            <IonButton onClick={() => void load(true, filters)}>Retry</IonButton>
          </div>
        ) : items.length === 0 ? (
          <div className="qr-cpacks-offline">
            <IonIcon icon={globeOutline} />
            <h2>No packs found</h2>
            <p>
              {filtersActive
                ? 'No packs match your search or filters — try clearing them.'
                : 'Be the first to publish a community pack!'}
            </p>
            {user && myPacks.length > 0 && !filtersActive && (
              <IonButton onClick={openPublish}>
                <IonIcon slot="start" icon={cloudUploadOutline} />
                Publish a pack
              </IonButton>
            )}
            {filtersActive && (
              <IonButton fill="outline" onClick={clearFilters}>
                Clear filters
              </IonButton>
            )}
          </div>
        ) : (
          <>
            {filtersActive && (
              <div className="qr-cpacks-count">
                <IonNote>
                  Showing {items.length} of {total} pack{total === 1 ? '' : 's'}
                </IonNote>
              </div>
            )}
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
