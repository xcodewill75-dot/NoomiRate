import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Bell,
  LogIn,
  LogOut,
  Mail,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { triggerBrowserPush } from './lib/upload';
import {
  DEFAULT_AVATARS,
  FRAME_CATALOG,
  HEAD_ADMIN_EMAIL,
  SKIN_CATALOG,
  TEXTURE_CATALOG,
  calculateNoomiTokens,
  canManageDuelsAndMail,
  canReviewTricks,
  getActiveTextureForPlayer,
  getCurrentWeekInfo,
  getDefaultFrameForPlayer,
  isNewYearThemeAvailable,
  normalizeTrickName,
  parseCustomFrame,
  type AdminMail,
  type AppNotification,
  type ChatMessage,
  type Duel,
  type FrameId,
  type FrameMaterialTextureId,
  type KeyRequest,
  type MarketFrame,
  type PlayerProfile,
  type SkinId,
  type ThemeId,
  type TrickSubmission,
  type TrickTemplate,
  type UserRole,
  type VerifiedBadgeColor,
  type WeeklyAward,
} from './types/noomi';
import { AvatarBox } from './components/AvatarBox';
import { SnowOverlay } from './components/SnowOverlay';
import { VerifiedBadge } from './components/VerifiedBadge';
import { TierListView } from './components/TierListView';
import { TricksView } from './components/TricksView';
import { DuelsView } from './components/DuelsView';
import { ShopView } from './components/ShopView';
import { FrameCreatorView } from './components/FrameCreatorView';
import { ChatView } from './components/ChatView';
import { MailView } from './components/MailView';
import { SettingsView } from './components/SettingsView';
import { AdminView } from './components/AdminView';
import { PlayerModal } from './components/PlayerModal';

type NavView =
  | 'tierlist'
  | 'tricks'
  | 'duels'
  | 'shop'
  | 'framecreator'
  | 'chat'
  | 'mail'
  | 'settings'
  | 'admin';

const PRIMARY_NAV: Array<{ id: NavView; label: string }> = [
  { id: 'tierlist', label: 'Тир-лист' },
  { id: 'tricks', label: 'Трюки' },
  { id: 'duels', label: 'Дуэли' },
  { id: 'shop', label: 'Магазин' },
  { id: 'framecreator', label: 'Создание рамок' },
  { id: 'chat', label: 'Чат' },
];

export default function App() {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<PlayerProfile | null>(null);

  const [view, setView] = useState<NavView>('tierlist');
  const [guestTheme, setGuestTheme] = useState<ThemeId>('crimson');
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [inspectedPlayer, setInspectedPlayer] = useState<PlayerProfile | null>(null);
  const [duelOpponent, setDuelOpponent] = useState<PlayerProfile | null>(null);
  const [tricksFilterPlayerUid, setTricksFilterPlayerUid] = useState<string>('');

  // Public Firestore collections
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [tricks, setTricks] = useState<TrickSubmission[]>([]);
  const [templates, setTemplates] = useState<TrickTemplate[]>([]);
  const [duels, setDuels] = useState<Duel[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [marketFrames, setMarketFrames] = useState<MarketFrame[]>([]);
  const [weeklyAwards, setWeeklyAwards] = useState<WeeklyAward[]>([]);
  const [weeklyAwardsLoaded, setWeeklyAwardsLoaded] = useState(false);

  // Auth-gated Firestore collections
  const [keyRequests, setKeyRequests] = useState<KeyRequest[]>([]);
  const [mails, setMails] = useState<AdminMail[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const seenNotifIds = useRef<Set<string>>(new Set());
  const initialNotifLoad = useRef(true);
  const autoAwardAttempted = useRef(false);

  const showToast = useCallback((title: string, body: string, durationMs = 5000) => {
    setToast({ title, body });
    window.setTimeout(() => {
      setToast((prev) => (prev?.title === title && prev?.body === body ? null : prev));
    }, durationMs);
  }, []);

  // Resolve active theme (fall back to crimson if seasonal New Year theme expired)
  const activeTheme: ThemeId = useMemo(() => {
    const raw = currentUser ? currentUser.activeTheme || 'crimson' : guestTheme;
    if (raw === 'newyear' && !isNewYearThemeAvailable()) return 'crimson';
    return raw;
  }, [currentUser, guestTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  // Listen to Firebase Auth state and ensure player document exists
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setCurrentUser(null);
        setKeyRequests([]);
        setMails([]);
        setNotifications([]);
        initialNotifLoad.current = true;
        seenNotifIds.current.clear();
        setAuthReady(true);
        return;
      }

      try {
        const isHead =
          Boolean(user.emailVerified) &&
          (user.email || '').toLowerCase() === HEAD_ADMIN_EMAIL.toLowerCase();

        // Save isolated private email
        if (user.email) {
          await setDoc(
            doc(db, 'userPrivate', user.uid),
            {
              uid: user.uid,
              email: user.email,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }

        const pRef = doc(db, 'players', user.uid);
        const snap = await getDoc(pRef);
        if (!snap.exists()) {
          const initialNickname = (user.displayName || user.email?.split('@')[0] || 'Игрок').slice(0, 40);
          const newProfile = {
            uid: user.uid,
            nickname: initialNickname,
            customTag: isHead ? 'Создатель' : '',
            avatarUrl: (user.photoURL || DEFAULT_AVATARS[0]).slice(0, 500),
            points: 0,
            tokens: 0,
            hardestTrick: '',
            elo: 0,
            role: (isHead ? 'super_admin' : 'player') as UserRole,
            activeFrame: (isHead ? 'super_rainbow' : 'none') as FrameId,
            activeSkin: 'default' as SkinId,
            ownedFrames: isHead ? ['super_rainbow', 'icicles', 'ice'] : [],
            ownedSkins: ['default'],
            unlockedThemes: isHead
              ? ['crimson', 'emerald', 'amber', 'violet', 'cobalt', 'slate', 'noomifroz', 'rainbow']
              : ['crimson', 'emerald', 'amber', 'violet', 'cobalt', 'slate', 'noomifroz'],
            activeTheme: 'crimson' as ThemeId,
            ...(isHead ? { verifiedColor: 'blue' as VerifiedBadgeColor } : {}),
            wins: 0,
            losses: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(pRef, newProfile);
        } else if (isHead && snap.data().role !== 'super_admin') {
          await updateDoc(pRef, {
            role: 'super_admin',
            activeFrame: 'super_rainbow',
            unlockedThemes: arrayUnion('rainbow'),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Auth profile sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Public real-time listeners (work in both Guest & Google modes!)
  useEffect(() => {
    const qPlayers = query(collection(db, 'players'), limit(100));
    const unsubPlayers = onSnapshot(
      qPlayers,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PlayerProfile);
        setPlayers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'players'),
    );

    const qTricks = query(collection(db, 'tricks'), orderBy('createdAt', 'desc'), limit(150));
    const unsubTricks = onSnapshot(
      qTricks,
      (snap) => {
        setTricks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrickSubmission, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tricks'),
    );

    const qTpl = query(collection(db, 'trickTemplates'), limit(100));
    const unsubTpl = onSnapshot(
      qTpl,
      (snap) => {
        setTemplates(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrickTemplate, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'trickTemplates'),
    );

    const qDuels = query(collection(db, 'duels'), orderBy('createdAt', 'desc'), limit(50));
    const unsubDuels = onSnapshot(
      qDuels,
      (snap) => {
        setDuels(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Duel, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'duels'),
    );

    const qChat = query(collection(db, 'chatMessages'), orderBy('createdAt', 'desc'), limit(60));
    const unsubChat = onSnapshot(
      qChat,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
          .reverse();
        setChatMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chatMessages'),
    );

    const qMarket = query(collection(db, 'marketFrames'), orderBy('createdAt', 'desc'), limit(80));
    const unsubMarket = onSnapshot(
      qMarket,
      (snap) => {
        setMarketFrames(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MarketFrame, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'marketFrames'),
    );

    const qWeekly = query(collection(db, 'weeklyAwards'), orderBy('createdAt', 'desc'), limit(24));
    const unsubWeekly = onSnapshot(
      qWeekly,
      (snap) => {
        setWeeklyAwards(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WeeklyAward, 'id'>) })),
        );
        setWeeklyAwardsLoaded(true);
      },
      (err) => {
        setWeeklyAwardsLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'weeklyAwards');
      },
    );

    return () => {
      unsubPlayers();
      unsubTricks();
      unsubTpl();
      unsubDuels();
      unsubChat();
      unsubMarket();
      unsubWeekly();
    };
  }, []);

  // Keep currentUser synced from live players list
  useEffect(() => {
    if (!fbUser) {
      setCurrentUser(null);
      return;
    }
    const mine = players.find((p) => p.uid === fbUser.uid) || null;
    setCurrentUser(mine);
  }, [fbUser, players]);

  // Authenticated-only real-time listeners (keys, mail, push notifications)
  const myUid = currentUser?.uid || '';
  const myRole = currentUser?.role || 'player';

  useEffect(() => {
    if (!authReady || !myUid) return;

    const isSuper = myRole === 'super_admin';
    const isFull = canManageDuelsAndMail(myRole);
    const isStaff = canReviewTricks(myRole);

    const qKeys = isSuper
      ? query(collection(db, 'keyRequests'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'keyRequests'), where('requesterUid', '==', myUid), limit(20));

    const unsubKeys = onSnapshot(
      qKeys,
      (snap) => {
        setKeyRequests(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KeyRequest, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'keyRequests'),
    );

    const qMail = isFull
      ? query(collection(db, 'adminMail'), orderBy('createdAt', 'desc'), limit(60))
      : query(collection(db, 'adminMail'), where('senderUid', '==', myUid), limit(30));

    const unsubMail = onSnapshot(
      qMail,
      (snap) => {
        setMails(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminMail, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'adminMail'),
    );

    const qNotif = isStaff
      ? query(
          collection(db, 'notifications'),
          where('targetUid', 'in', [myUid, 'admins']),
          limit(40),
        )
      : query(collection(db, 'notifications'), where('targetUid', '==', myUid), limit(30));

    const unsubNotif = onSnapshot(
      qNotif,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
          .sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            return tb - ta;
          });

        if (initialNotifLoad.current) {
          list.forEach((n) => seenNotifIds.current.add(n.id));
          initialNotifLoad.current = false;
        } else {
          for (const n of list) {
            if (!seenNotifIds.current.has(n.id) && !n.read) {
              seenNotifIds.current.add(n.id);
              showToast(n.title, n.body);
              triggerBrowserPush(n.title, n.body);
            }
          }
        }
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    return () => {
      unsubKeys();
      unsubMail();
      unsubNotif();
    };
  }, [authReady, myUid, myRole, showToast]);

  // Auth Actions
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Добро пожаловать!', 'Вы вошли через Google — весь прогресс сохраняется.');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      let hint = err instanceof Error ? err.message : 'Не удалось войти через Google.';

      if (code === 'auth/popup-blocked') {
        hint = 'Браузер заблокировал окно входа. Разрешите всплывающие окна для сайта или откройте приложение в новой вкладке.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        hint = 'Окно входа Google было закрыто до завершения. Попробуйте ещё раз и выберите аккаунт.';
      } else if (code === 'auth/unauthorized-domain') {
        hint = `Домен «${window.location.hostname}» не добавлен в разрешённые домены Firebase Authentication.`;
      } else if (code === 'auth/operation-not-allowed') {
        hint = 'Вход через Google не включён в Firebase Console (Authentication → Sign-in method → Google).';
      } else if (code === 'auth/network-request-failed') {
        hint = 'Ошибка сети. Проверьте интернет, отключите VPN/блокировщик рекламы и попробуйте снова.';
      } else if (code === 'auth/web-storage-unsupported' || code === 'auth/third-party-cookie-blocked') {
        hint = 'Браузер блокирует cookies/хранилище во встроенном окне. Откройте сайт в отдельной вкладке браузера.';
      }

      const fullMsg = code ? `${hint} (${code})` : hint;
      showToast('Ошибка входа', fullMsg, 15000);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('tierlist');
    showToast('Вы вышли', 'Сейчас вы в гостевом режиме (изменения не сохраняются).');
  };

  // Notification helper
  const pushNotification = async (
    targetUid: string,
    title: string,
    body: string,
    kind: AppNotification['kind'],
  ) => {
    try {
      await addDoc(collection(db, 'notifications'), {
        targetUid,
        title: title.slice(0, 120),
        body: body.slice(0, 300),
        kind,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const staffPendingCount = currentUser && canReviewTricks(currentUser.role)
    ? tricks.filter((t) => t.status === 'pending').length +
      (currentUser.role === 'super_admin' ? keyRequests.filter((k) => k.status === 'pending').length : 0)
    : 0;

  // Handlers
  const handleSubmitTrick = async (payload: {
    trickName: string;
    description: string;
    videoUrl: string;
    videoSource: 'url' | 'upload';
  }): Promise<{ autoRated: boolean; message: string }> => {
    if (!currentUser) throw new Error('Войдите через Google.');

    // Ask Gemini AI to inspect the video & compare against admin-taught templates
    let aiData: {
      matched: boolean;
      points: number | null;
      videoVerified: boolean;
      confidence: number;
      reason: string;
    } = {
      matched: false,
      points: null,
      videoVerified: false,
      confidence: 0,
      reason: '',
    };

    try {
      const resp = await fetch('/api/ai/evaluate-trick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trickName: payload.trickName,
          description: payload.description,
          videoUrl: payload.videoUrl,
          videoSource: payload.videoSource,
          templates: templates.map((t) => ({
            id: t.id,
            trickName: t.trickName,
            points: t.points,
            notes: t.notes,
          })),
        }),
      });
      if (resp.ok) {
        aiData = await resp.json();
      }
    } catch {
      // Proceed to manual admin review on network/AI issue
    }

    const autoApprove = Boolean(
      aiData.matched && aiData.videoVerified && typeof aiData.points === 'number' && aiData.points <= 1000,
    );
    const pointsToAward = autoApprove ? Math.max(0, Math.floor(aiData.points || 0)) : 0;
    const tokensToAward = autoApprove ? calculateNoomiTokens(pointsToAward) : 0;

    try {
      await addDoc(collection(db, 'tricks'), {
        ownerUid: currentUser.uid,
        ownerName: currentUser.nickname,
        ownerAvatar: currentUser.avatarUrl,
        trickName: payload.trickName,
        description: payload.description,
        videoUrl: payload.videoUrl,
        videoSource: payload.videoSource,
        status: autoApprove ? 'approved' : 'pending',
        pointsAwarded: pointsToAward,
        tokensAwarded: tokensToAward,
        reviewedByName: autoApprove ? 'ИИ-судья NoomiRate' : '',
        reviewNote: '',
        autoRatedByAi: autoApprove,
        aiConfidence: aiData.confidence || 0,
        aiReason: aiData.reason || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (autoApprove) {
        await updateDoc(doc(db, 'players', currentUser.uid), {
          points: currentUser.points + pointsToAward,
          tokens: currentUser.tokens + tokensToAward,
          hardestTrick: currentUser.hardestTrick || payload.trickName,
          updatedAt: serverTimestamp(),
        });
        await pushNotification(
          'admins',
          `ИИ оценил трюк: ${payload.trickName}`,
          `${currentUser.nickname} автоматически получил ${pointsToAward} б. (+${tokensToAward} NT)`,
          'ai',
        );
        return {
          autoRated: true,
          message: `ИИ проверил видео и моментально оценил «${payload.trickName}» на ${pointsToAward} баллов (+${tokensToAward} NT)!`,
        };
      }

      await pushNotification(
        'admins',
        `Новый трюк: ${payload.trickName}`,
        `${currentUser.nickname} отправил видео на проверку.`,
        'trick',
      );
      return {
        autoRated: false,
        message: aiData.reason
          ? `Отправлено админу! ${aiData.reason}`
          : 'Трюк отправлен главному админу на проверку. Уведомление доставлено!',
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'tricks');
    }
  };

  const handleApproveTrick = async (
    trick: TrickSubmission,
    points: number,
    note: string,
    saveTemplate: boolean,
  ) => {
    if (!currentUser) return;
    const tokens = calculateNoomiTokens(points);
    const targetPlayer = players.find((p) => p.uid === trick.ownerUid);

    try {
      await updateDoc(doc(db, 'tricks', trick.id), {
        status: 'approved',
        pointsAwarded: points,
        tokensAwarded: tokens,
        reviewedByName: currentUser.nickname,
        reviewNote: note.slice(0, 400),
        updatedAt: serverTimestamp(),
      });

      if (targetPlayer) {
        await updateDoc(doc(db, 'players', targetPlayer.uid), {
          points: targetPlayer.points + points,
          tokens: targetPlayer.tokens + tokens,
          hardestTrick: targetPlayer.hardestTrick || trick.trickName,
          updatedAt: serverTimestamp(),
        });
      }

      if (saveTemplate) {
        const norm = normalizeTrickName(trick.trickName);
        const existingTpl = templates.find((t) => t.normalizedName === norm);
        if (existingTpl) {
          await updateDoc(doc(db, 'trickTemplates', existingTpl.id), {
            trickName: trick.trickName,
            normalizedName: norm,
            points,
            notes: note.slice(0, 400),
            updatedAt: serverTimestamp(),
          });
        } else {
          await addDoc(collection(db, 'trickTemplates'), {
            trickName: trick.trickName,
            normalizedName: norm,
            points,
            notes: note.slice(0, 400),
            createdByUid: currentUser.uid,
            createdByName: currentUser.nickname,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await pushNotification(
        trick.ownerUid,
        `Трюк оценён: ${trick.trickName}`,
        `${currentUser.nickname} начислил +${points} баллов и +${tokens} NoomiTokens!`,
        'trick',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'tricks');
    }
  };

  const handleRejectTrick = async (trick: TrickSubmission, note: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'tricks', trick.id), {
        status: 'rejected',
        pointsAwarded: 0,
        tokensAwarded: 0,
        reviewedByName: currentUser.nickname,
        reviewNote: note.slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        trick.ownerUid,
        `Трюк отклонён: ${trick.trickName}`,
        note || 'Администратор отклонил заявку.',
        'trick',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'tricks');
    }
  };

  const handleCreateDuel = async (opponent: PlayerProfile, title: string) => {
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'duels'), {
        challengerUid: currentUser.uid,
        challengerName: currentUser.nickname,
        challengerAvatar: currentUser.avatarUrl,
        opponentUid: opponent.uid,
        opponentName: opponent.nickname,
        opponentAvatar: opponent.avatarUrl,
        status: 'pending',
        title,
        challengerVideoUrl: '',
        challengerVideoSource: 'url',
        opponentVideoUrl: '',
        opponentVideoSource: 'url',
        winnerUid: '',
        winnerName: '',
        pointsAwarded: 0,
        eloAwarded: 0,
        resolvedByName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        opponent.uid,
        'Вызов на дуэль!',
        `${currentUser.nickname} вызывает вас на батл: «${title}».`,
        'duel',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'duels');
    }
  };

  const handleRespondDuel = async (duel: Duel, accept: boolean) => {
    try {
      await updateDoc(doc(db, 'duels', duel.id), {
        status: accept ? 'accepted' : 'declined',
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        duel.challengerUid,
        accept ? 'Дуэль принята!' : 'Дуэль отклонена',
        `${duel.opponentName} ${accept ? 'принял вызов — загружайте видео!' : 'отклонил вызов.'}`,
        'duel',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'duels');
    }
  };

  const handleSubmitDuelVideo = async (duel: Duel, videoUrl: string, source: 'url' | 'upload') => {
    if (!currentUser) return;
    const isChallenger = currentUser.uid === duel.challengerUid;
    const otherVideoReady = isChallenger ? Boolean(duel.opponentVideoUrl) : Boolean(duel.challengerVideoUrl);

    try {
      await updateDoc(
        doc(db, 'duels', duel.id),
        isChallenger
          ? {
              challengerVideoUrl: videoUrl,
              challengerVideoSource: source,
              status: otherVideoReady ? 'ready' : 'accepted',
              updatedAt: serverTimestamp(),
            }
          : {
              opponentVideoUrl: videoUrl,
              opponentVideoSource: source,
              status: otherVideoReady ? 'ready' : 'accepted',
              updatedAt: serverTimestamp(),
            },
      );
      if (otherVideoReady) {
        await pushNotification(
          'admins',
          'Дуэль готова к судейству',
          `${duel.challengerName} vs ${duel.opponentName} загрузили оба видео.`,
          'duel',
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'duels');
    }
  };

  const handleResolveDuel = async (duel: Duel, winnerUid: string, pointsAwarded: number) => {
    if (!currentUser) return;
    const winner = players.find((p) => p.uid === winnerUid);
    const loserUid = winnerUid === duel.challengerUid ? duel.opponentUid : duel.challengerUid;
    const loser = players.find((p) => p.uid === loserUid);
    if (!winner) return;

    const eloGain = 20;
    const nextElo = Math.min(120, winner.elo + eloGain);
    const tokensGain = calculateNoomiTokens(pointsAwarded);

    try {
      await updateDoc(doc(db, 'duels', duel.id), {
        status: 'completed',
        winnerUid: winner.uid,
        winnerName: winner.nickname,
        pointsAwarded,
        eloAwarded: eloGain,
        resolvedByName: currentUser.nickname,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'players', winner.uid), {
        points: winner.points + pointsAwarded,
        tokens: winner.tokens + tokensGain,
        elo: nextElo,
        wins: winner.wins + 1,
        updatedAt: serverTimestamp(),
      });
      if (loser) {
        await updateDoc(doc(db, 'players', loser.uid), {
          losses: loser.losses + 1,
          updatedAt: serverTimestamp(),
        });
      }
      await pushNotification(
        winner.uid,
        'Победа в дуэли!',
        `Вы победили! +${pointsAwarded} б., +${tokensGain} NT и +${eloGain} эло (всего ${nextElo}).`,
        'duel',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'duels');
    }
  };

  const handleBuyFrame = async (frameId: FrameId, price: number) => {
    if (!currentUser) return;
    if (currentUser.tokens < price) throw new Error('Недостаточно NoomiTokens.');
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        tokens: currentUser.tokens - price,
        ownedFrames: Array.from(new Set([...currentUser.ownedFrames, frameId])),
        activeFrame: frameId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleEquipFrame = async (frameId: FrameId) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        activeFrame: frameId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleBuySkin = async (skinId: SkinId, price: number) => {
    if (!currentUser) return;
    if (currentUser.tokens < price) throw new Error('Недостаточно NoomiTokens.');
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        tokens: currentUser.tokens - price,
        ownedSkins: Array.from(new Set([...currentUser.ownedSkins, skinId])),
        activeSkin: skinId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleEquipSkin = async (skinId: SkinId) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        activeSkin: skinId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleChangeTheme = async (theme: ThemeId) => {
    if (!currentUser) {
      if (theme === 'rainbow') {
        showToast('Нужен аккаунт', 'Войдите через Google и попросите одноразовый ключ у главного админа.');
        return;
      }
      setGuestTheme(theme);
      return;
    }
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        activeTheme: theme,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleSaveProfile = async (payload: { nickname: string; customTag: string; avatarUrl: string }) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        nickname: payload.nickname,
        customTag: payload.customTag,
        avatarUrl: payload.avatarUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleRequestRainbowKey = async () => {
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'keyRequests'), {
        requesterUid: currentUser.uid,
        requesterName: currentUser.nickname,
        theme: 'rainbow',
        status: 'pending',
        issuedKey: '',
        aiNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        'admins',
        'Запрос на радужный ключ',
        `${currentUser.nickname} просит одноразовый ключ к радужной теме.`,
        'key',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'keyRequests');
    }
  };

  const handleApproveKeyRequest = async (req: KeyRequest): Promise<string> => {
    if (!currentUser) throw new Error('Нет доступа.');
    const existingKeys = keyRequests.map((k) => k.issuedKey).filter(Boolean);

    const resp = await fetch('/api/ai/generate-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requesterName: req.requesterName,
        theme: 'rainbow',
        existingKeys,
      }),
    });
    const data = (await resp.json()) as { key?: string; note?: string; error?: string };
    if (!resp.ok || !data.key) {
      throw new Error(data.error || 'Не удалось сгенерировать ключ.');
    }

    try {
      await addDoc(collection(db, 'themeKeys'), {
        keyCode: data.key,
        theme: 'rainbow',
        targetUid: req.requesterUid,
        targetName: req.requesterName,
        used: false,
        usedByUid: '',
        aiNote: (data.note || '').slice(0, 200),
        createdByUid: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'keyRequests', req.id), {
        status: 'approved',
        issuedKey: data.key,
        aiNote: (data.note || '').slice(0, 200),
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        req.requesterUid,
        'Вам выдан радужный ключ!',
        `Ваш одноразовый ключ: ${data.key}. Активируйте его в Настройках.`,
        'key',
      );
      return data.key;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'themeKeys');
    }
  };

  const handleRejectKeyRequest = async (req: KeyRequest) => {
    try {
      await updateDoc(doc(db, 'keyRequests', req.id), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'keyRequests');
    }
  };

  const handleActivateRainbowKey = async (keyCode: string) => {
    if (!currentUser) return;
    try {
      const q = query(
        collection(db, 'themeKeys'),
        where('targetUid', '==', currentUser.uid),
        limit(20),
      );
      const snap = await getDocs(q);
      const match = snap.docs.find((d) => {
        const data = d.data();
        return String(data.keyCode || '').toUpperCase() === keyCode.toUpperCase();
      });
      if (!match) {
        throw new Error('Ключ не найден или не предназначен для вашего аккаунта.');
      }
      if (match.data().used === true) {
        throw new Error('Этот одноразовый ключ уже был использован.');
      }

      const batch = writeBatch(db);
      batch.update(doc(db, 'themeKeys', match.id), {
        used: true,
        usedByUid: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'players', currentUser.uid), {
        unlockedThemes: Array.from(new Set([...currentUser.unlockedThemes, 'rainbow'])),
        activeTheme: 'rainbow',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      if (err instanceof Error && (err.message.includes('Ключ') || err.message.includes('использован'))) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, 'themeKeys');
    }
  };

  const handleChangeRole = async (target: PlayerProfile, newRole: UserRole) => {
    try {
      const nextFrame: FrameId =
        newRole === 'super_admin'
          ? 'super_rainbow'
          : newRole === 'admin'
            ? 'admin_red_glow'
            : newRole === 'junior_admin'
              ? 'junior_red'
              : target.activeFrame;

      await updateDoc(
        doc(db, 'players', target.uid),
        currentUser?.role === 'super_admin'
          ? { role: newRole, activeFrame: nextFrame, updatedAt: serverTimestamp() }
          : { role: newRole, updatedAt: serverTimestamp() },
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleBuyTexture = async (
    textureId: Exclude<FrameMaterialTextureId, 'none'>,
    price: number,
  ) => {
    if (!currentUser) return;
    const meta = TEXTURE_CATALOG.find((t) => t.id === textureId);
    if (!meta || (meta.secret && currentUser.role !== 'super_admin')) {
      throw new Error('Эта текстура недоступна для покупки.');
    }
    if (currentUser.tokens < price) throw new Error('Недостаточно NoomiTokens.');
    try {
      const nextOwned = Array.from(new Set([...(currentUser.ownedTextures || []), textureId])).slice(0, 20);
      await updateDoc(doc(db, 'players', currentUser.uid), {
        tokens: currentUser.tokens - price,
        ownedTextures: nextOwned,
        activeTexture: textureId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleEquipTexture = async (textureId: FrameMaterialTextureId) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        activeTexture: textureId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleGiftFrame = async (target: PlayerProfile, frameId: FrameId) => {
    const meta = FRAME_CATALOG.find((f) => f.id === frameId);
    try {
      await updateDoc(doc(db, 'players', target.uid), {
        ownedFrames: Array.from(new Set([...target.ownedFrames, frameId])).slice(0, 50),
        activeFrame: frameId,
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        target.uid,
        'Подарок от главного админа!',
        `Вам подарили рамку «${meta?.name || frameId}»! Проверьте свой профиль.`,
        'gift',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleGiftSkin = async (target: PlayerProfile, skinId: SkinId) => {
    const meta = SKIN_CATALOG.find((s) => s.id === skinId);
    try {
      await updateDoc(doc(db, 'players', target.uid), {
        ownedSkins: Array.from(new Set([...target.ownedSkins, skinId])).slice(0, 50),
        activeSkin: skinId,
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        target.uid,
        'Подарок от главного админа!',
        `Вам подарили вкладку «${meta?.name || skinId}»! Она уже надета на ваш профиль.`,
        'gift',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleGiftTexture = async (
    target: PlayerProfile,
    textureId: Exclude<FrameMaterialTextureId, 'none'>,
  ) => {
    const meta = TEXTURE_CATALOG.find((t) => t.id === textureId);
    try {
      const nextOwned = Array.from(new Set([...(target.ownedTextures || []), textureId])).slice(0, 20);
      await updateDoc(doc(db, 'players', target.uid), {
        ownedTextures: nextOwned,
        activeTexture: textureId,
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        target.uid,
        meta?.secret ? 'Секретный подарок от гл. админа!' : 'Подарок от главного админа!',
        `Вам подарили текстуру рамки «${meta?.name || textureId}»! Она уже надета на ваш аватар.`,
        'gift',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleRevokeTexture = async (
    target: PlayerProfile,
    textureId: Exclude<FrameMaterialTextureId, 'none'>,
  ) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    try {
      const nextOwned = (target.ownedTextures || []).filter((id) => id !== textureId);
      await updateDoc(doc(db, 'players', target.uid), {
        ownedTextures: nextOwned,
        ...(target.activeTexture === textureId ? { activeTexture: 'none' as FrameMaterialTextureId } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleChangeVerifiedColor = async (color: VerifiedBadgeColor) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        verifiedColor: color,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleSaveCustomFrame = async (json: string, equipNow: boolean) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        customFrameJson: json.slice(0, 3000),
        ...(equipNow ? { activeFrame: 'custom' as FrameId } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handlePublishMarketFrame = async (payload: {
    name: string;
    price: number;
    frameJson: string;
  }) => {
    if (!currentUser) throw new Error('Войдите через Google.');
    const cleanPrice = Math.max(0, Math.min(10000, Math.floor(payload.price || 0)));
    const cleanName = (payload.name || 'Моя рамка').trim().slice(0, 32) || 'Моя рамка';
    const cleanJson = payload.frameJson.slice(0, 3000);
    try {
      await addDoc(collection(db, 'marketFrames'), {
        name: cleanName,
        creatorUid: currentUser.uid,
        creatorName: currentUser.nickname.slice(0, 40),
        creatorAvatar: currentUser.avatarUrl.slice(0, 500),
        price: cleanPrice,
        frameJson: cleanJson,
        purchases: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        'Рамка в Общем магазине!',
        `«${cleanName}» опубликована за ${cleanPrice} NT.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'marketFrames');
    }
  };

  const handleEquipMarketFrame = async (item: MarketFrame) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        customFrameJson: item.frameJson.slice(0, 3000),
        activeFrame: 'custom' as FrameId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleBuyMarketFrame = async (item: MarketFrame) => {
    if (!currentUser) return;
    const price = Math.max(0, Math.floor(item.price || 0));
    if (price === 0) {
      await handleEquipMarketFrame(item);
      return;
    }
    if (currentUser.tokens < price) {
      throw new Error('Недостаточно NoomiTokens.');
    }
    const marketKey = `mkt_${item.id}`;
    try {
      await updateDoc(doc(db, 'players', currentUser.uid), {
        tokens: currentUser.tokens - price,
        ownedFrames: Array.from(new Set([...currentUser.ownedFrames, marketKey])).slice(0, 50),
        customFrameJson: item.frameJson.slice(0, 3000),
        activeFrame: 'custom' as FrameId,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'marketFrames', item.id), {
        purchases: Math.min(1000000, (item.purchases || 0) + 1),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
      if (item.creatorUid !== currentUser.uid) {
        await pushNotification(
          item.creatorUid,
          'Вашу рамку купили!',
          `${currentUser.nickname} купил рамку «${item.name}» (${price} NT).`,
          'gift',
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleDeleteMarketFrame = async (item: MarketFrame) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'marketFrames', item.id));
      showToast('Рамка удалена', `«${item.name}» убрана из Общего магазина.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'marketFrames');
    }
  };

  const handleAwardWeeklyMedals = useCallback(
    async (weekKey: string, weekLabel: string, silentIfExists = false) => {
      if (!currentUser || currentUser.role !== 'super_admin') return;
      if (weeklyAwards.some((w) => w.id === weekKey)) {
        if (!silentIfExists) {
          showToast('Медали уже выданы', `За неделю ${weekLabel} медали уже были начислены.`);
        }
        return;
      }
      const ranked = [...players].sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.elo !== a.elo) return b.elo - a.elo;
        return a.nickname.localeCompare(b.nickname, 'ru');
      });
      if (ranked.length === 0) return;

      const p1 = ranked[0] || null;
      const p2 = ranked[1] || null;
      const p3 = ranked[2] || null;

      try {
        await setDoc(doc(db, 'weeklyAwards', weekKey), {
          weekLabel: weekLabel.slice(0, 64),
          firstUid: p1?.uid || '',
          firstName: (p1?.nickname || '').slice(0, 40),
          firstPoints: p1 ? Math.max(0, Math.floor(p1.points)) : 0,
          secondUid: p2?.uid || '',
          secondName: (p2?.nickname || '').slice(0, 40),
          secondPoints: p2 ? Math.max(0, Math.floor(p2.points)) : 0,
          thirdUid: p3?.uid || '',
          thirdName: (p3?.nickname || '').slice(0, 40),
          thirdPoints: p3 ? Math.max(0, Math.floor(p3.points)) : 0,
          awardedByName: currentUser.nickname.slice(0, 40),
          createdAt: serverTimestamp(),
        });

        const winners: Array<{ player: PlayerProfile | null; field: 'medalsGold' | 'medalsSilver' | 'medalsBronze'; label: string }> = [
          { player: p1, field: 'medalsGold', label: '1 место 🥇 (золотая медаль)' },
          { player: p2, field: 'medalsSilver', label: '2 место 🥈 (серебряная медаль)' },
          { player: p3, field: 'medalsBronze', label: '3 место 🥉 (бронзовая медаль)' },
        ];

        for (const w of winners) {
          if (!w.player) continue;
          const prevCount = w.player[w.field] || 0;
          await updateDoc(doc(db, 'players', w.player.uid), {
            [w.field]: Math.min(10000, prevCount + 1),
            updatedAt: serverTimestamp(),
          });
          await pushNotification(
            w.player.uid,
            `Еженедельная медаль: ${w.label}`,
            `Поздравляем! Вы заняли ${w.label} за неделю ${weekLabel}.`,
            'medal',
          );
        }

        showToast(
          'Медали недели выданы!',
          `Награды за ${weekLabel} начислены топ-3 игрокам.`,
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'weeklyAwards');
      }
    },
    [currentUser, players, weeklyAwards, showToast],
  );

  // Automatically award previous week's podium medals once when Head Admin opens the app
  useEffect(() => {
    if (
      autoAwardAttempted.current ||
      !currentUser ||
      currentUser.role !== 'super_admin' ||
      !weeklyAwardsLoaded ||
      players.length === 0
    ) {
      return;
    }
    const info = getCurrentWeekInfo();
    if (weeklyAwards.some((w) => w.id === info.prevWeekKey)) {
      autoAwardAttempted.current = true;
      return;
    }
    autoAwardAttempted.current = true;
    void handleAwardWeeklyMedals(info.prevWeekKey, info.prevWeekLabel, true);
  }, [currentUser, weeklyAwardsLoaded, weeklyAwards, players, handleAwardWeeklyMedals]);

  const handleAdjustTokens = async (target: PlayerProfile, delta: number) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    const nextTokens = Math.max(0, Math.min(1000000, Math.floor(target.tokens + delta)));
    try {
      await updateDoc(doc(db, 'players', target.uid), {
        tokens: nextTokens,
        updatedAt: serverTimestamp(),
      });
      if (target.uid !== currentUser.uid && delta > 0) {
        await pushNotification(
          target.uid,
          'Начислены монеты!',
          `Главный админ выдал вам +${Math.floor(delta)} NoomiTokens (всего ${nextTokens} NT).`,
          'gift',
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleAdjustElo = async (target: PlayerProfile, nextElo: number) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    const clamped = Math.max(0, Math.min(120, Math.floor(nextElo)));
    try {
      await updateDoc(doc(db, 'players', target.uid), {
        elo: clamped,
        updatedAt: serverTimestamp(),
      });
      if (target.uid !== currentUser.uid) {
        await pushNotification(
          target.uid,
          'Обновление Эло NoomiFace',
          `Главный админ установил вам ${clamped}/120 эло.`,
          'duel',
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'players');
    }
  };

  const handleSaveTemplate = async (trickName: string, points: number, notes: string) => {
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'trickTemplates'), {
        trickName,
        normalizedName: normalizeTrickName(trickName),
        points,
        notes,
        createdByUid: currentUser.uid,
        createdByName: currentUser.nickname,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'trickTemplates');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      await deleteDoc(doc(db, 'trickTemplates', templateId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'trickTemplates');
    }
  };

  const handleSendMail = async (payload: {
    category: AdminMail['category'];
    subject: string;
    message: string;
  }) => {
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'adminMail'), {
        senderUid: currentUser.uid,
        senderName: currentUser.nickname,
        category: payload.category,
        subject: payload.subject,
        message: payload.message,
        status: 'open',
        adminReply: '',
        repliedByName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        'admins',
        `Письмо от ${currentUser.nickname}`,
        payload.subject,
        'mail',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'adminMail');
    }
  };

  const handleReplyMail = async (mail: AdminMail, reply: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'adminMail', mail.id), {
        status: 'replied',
        adminReply: reply.slice(0, 1500),
        repliedByName: currentUser.nickname,
        updatedAt: serverTimestamp(),
      });
      await pushNotification(
        mail.senderUid,
        `Ответ на письмо: ${mail.subject}`,
        reply.slice(0, 180),
        'mail',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'adminMail');
    }
  };

  const handleSendChatMessage = async (payload: {
    text: string;
    mediaUrl: string;
    mediaKind: 'none' | 'image' | 'video';
    replyToName: string;
    replyToText: string;
  }) => {
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'chatMessages'), {
        senderUid: currentUser.uid,
        senderName: currentUser.nickname,
        senderAvatar: currentUser.avatarUrl,
        senderTag: currentUser.customTag,
        senderRole: currentUser.role,
        senderFrame: getDefaultFrameForPlayer(currentUser),
        senderElo: currentUser.elo,
        text: payload.text,
        mediaUrl: payload.mediaUrl,
        mediaKind: payload.mediaKind,
        replyToName: payload.replyToName,
        replyToText: payload.replyToText,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'chatMessages');
    }
  };

  const handleDeleteChatMessage = async (msgId: string) => {
    try {
      await deleteDoc(doc(db, 'chatMessages', msgId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'chatMessages');
    }
  };

  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(
      unread.map((n) =>
        updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => undefined),
      ),
    );
  };

  return (
    <div className="min-h-screen relative bg-[var(--nr-bg)] text-[var(--nr-text)]">
      {/* Ambient red/theme glow backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 nr-ambient-glow" />

      {/* Falling Snow (NoomiFroz) or Festive Sparkles (New Year until Jan 31) */}
      <SnowOverlay
        active={activeTheme === 'noomifroz' || activeTheme === 'newyear'}
        mode={activeTheme === 'newyear' ? 'newyear' : 'ice'}
      />

      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[var(--nr-bg)]/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('tierlist')}
            className="text-xl font-display font-extrabold tracking-tight whitespace-nowrap shrink-0"
          >
            {activeTheme === 'rainbow' ? (
              <span className="nr-rainbow-text">NoomiRate</span>
            ) : (
              <span>
                Noomi<span className="text-[var(--nr-accent-bright)]">Rate</span>
              </span>
            )}
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  view === item.id
                    ? 'text-white border-[var(--nr-accent-bright)]'
                    : 'text-neutral-400 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Account Action */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setView('settings')}
                className="flex items-center gap-2.5 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <AvatarBox
                  src={currentUser.avatarUrl}
                  alt={currentUser.nickname}
                  frame={getDefaultFrameForPlayer(currentUser)}
                  customFrame={parseCustomFrame(currentUser.customFrameJson)}
                  texture={getActiveTextureForPlayer(currentUser)}
                  size="xs"
                />
                <span className="text-xs font-semibold text-white max-w-[140px] hidden sm:inline-flex items-center gap-1 min-w-0">
                  <span className="truncate">{currentUser.nickname}</span>
                  {currentUser.role === 'super_admin' && (
                    <VerifiedBadge color={currentUser.verifiedColor || 'blue'} size="xs" />
                  )}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                Войти через Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Secondary Utility Strip (Mail, Settings/Themes, Admin, Notifications, Sign out) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Mobile primary nav */}
          <div className="flex md:hidden items-center gap-1 overflow-x-auto pb-1">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                  view === item.id ? 'bg-[var(--nr-accent)] text-white' : 'bg-white/5 text-neutral-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {!currentUser && (
            <span className="text-neutral-400">
              Гостевой режим · изменения не сохраняются без входа через Google
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setView('mail')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
              view === 'mail'
                ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                : 'border-white/10 bg-[var(--nr-surface)] text-neutral-300 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Почта админу
          </button>

          <button
            type="button"
            onClick={() => setView('settings')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
              view === 'settings'
                ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                : 'border-white/10 bg-[var(--nr-surface)] text-neutral-300 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Настройки и темы
          </button>

          {currentUser && canReviewTricks(currentUser.role) && (
            <button
              type="button"
              onClick={() => setView('admin')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                view === 'admin'
                  ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent)] text-white'
                  : 'border-[var(--nr-border)] bg-[var(--nr-accent-soft)] text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Админ{staffPendingCount > 0 ? ` (${staffPendingCount})` : ''}
            </button>
          )}

          {currentUser && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen && unreadCount > 0) void markAllNotificationsRead();
                }}
                aria-label="Уведомления"
                className="p-2 rounded-lg border border-white/10 bg-[var(--nr-surface)] text-neutral-300 hover:text-white relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-h-80 overflow-y-auto nr-panel-glow rounded-xl p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-white/10">
                    <span>Уведомления</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-neutral-400 hover:text-white">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-xs text-neutral-400 py-4 text-center">Пока пусто</div>
                  ) : (
                    notifications.slice(0, 15).map((n) => (
                      <div key={n.id} className="rounded-lg bg-black/40 border border-white/10 p-2.5 text-xs space-y-0.5">
                        <div className="font-semibold text-white">{n.title}</div>
                        <div className="text-neutral-300">{n.body}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {currentUser && (
            <button
              type="button"
              onClick={handleSignOut}
              title="Выйти"
              className="p-2 rounded-lg border border-white/10 bg-[var(--nr-surface)] text-neutral-400 hover:text-white"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8 relative z-10">
        {view === 'tierlist' && (
          <TierListView
            players={players}
            currentUser={currentUser}
            activeTheme={activeTheme}
            weeklyAwards={weeklyAwards}
            onAwardWeeklyMedals={
              currentUser?.role === 'super_admin'
                ? (wk, wl) => handleAwardWeeklyMedals(wk, wl, false)
                : undefined
            }
            onChallengePlayer={(op) => {
              setDuelOpponent(op);
              setView('duels');
            }}
            onOpenSubmitTrick={() => setView('tricks')}
            onInspectPlayer={(p) => setInspectedPlayer(p)}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'tricks' && (
          <TricksView
            currentUser={currentUser}
            players={players}
            tricks={tricks}
            templates={templates}
            initialPlayerUid={tricksFilterPlayerUid}
            onClearInitialPlayer={() => setTricksFilterPlayerUid('')}
            onInspectPlayer={(p) => setInspectedPlayer(p)}
            onSubmitTrick={handleSubmitTrick}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'duels' && (
          <DuelsView
            currentUser={currentUser}
            players={players}
            duels={duels}
            preselectedOpponent={duelOpponent}
            onClearPreselected={() => setDuelOpponent(null)}
            onCreateDuel={handleCreateDuel}
            onRespondDuel={handleRespondDuel}
            onSubmitDuelVideo={handleSubmitDuelVideo}
            onResolveDuel={handleResolveDuel}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'shop' && (
          <ShopView
            currentUser={currentUser}
            marketFrames={marketFrames}
            onBuyFrame={handleBuyFrame}
            onEquipFrame={handleEquipFrame}
            onBuySkin={handleBuySkin}
            onEquipSkin={handleEquipSkin}
            onBuyTexture={handleBuyTexture}
            onEquipTexture={handleEquipTexture}
            onBuyMarketFrame={handleBuyMarketFrame}
            onEquipMarketFrame={handleEquipMarketFrame}
            onDeleteMarketFrame={handleDeleteMarketFrame}
            onOpenFrameCreator={() => setView('framecreator')}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'framecreator' && (
          <FrameCreatorView
            currentUser={currentUser}
            onSaveCustomFrame={handleSaveCustomFrame}
            onPublishToMarket={handlePublishMarketFrame}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'chat' && (
          <ChatView
            currentUser={currentUser}
            players={players}
            messages={chatMessages}
            onSendMessage={handleSendChatMessage}
            onDeleteMessage={handleDeleteChatMessage}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'mail' && (
          <MailView
            currentUser={currentUser}
            myMails={mails.filter((m) => currentUser && m.senderUid === currentUser.uid)}
            onSendMail={handleSendMail}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            currentUser={currentUser}
            activeTheme={activeTheme}
            myKeyRequests={keyRequests.filter((k) => currentUser && k.requesterUid === currentUser.uid)}
            onChangeTheme={handleChangeTheme}
            onSaveProfile={handleSaveProfile}
            onRequestRainbowKey={handleRequestRainbowKey}
            onActivateRainbowKey={handleActivateRainbowKey}
            onSignInPrompt={handleGoogleSignIn}
          />
        )}

        {view === 'admin' && currentUser && canReviewTricks(currentUser.role) && (
          <AdminView
            currentUser={currentUser}
            players={players}
            tricks={tricks}
            templates={templates}
            keyRequests={keyRequests}
            mails={mails}
            onApproveTrick={handleApproveTrick}
            onRejectTrick={handleRejectTrick}
            onChangeRole={handleChangeRole}
            onGiftFrame={handleGiftFrame}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={handleDeleteTemplate}
            onApproveKeyRequest={handleApproveKeyRequest}
            onRejectKeyRequest={handleRejectKeyRequest}
            onReplyMail={handleReplyMail}
            onChangeVerifiedColor={handleChangeVerifiedColor}
            onAdjustTokens={handleAdjustTokens}
            onAdjustElo={handleAdjustElo}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 border-t border-white/10 text-xs text-neutral-500 flex flex-wrap items-center justify-between gap-2">
        <span>NoomiRate · Платформа рейтинга NoomiClone</span>
        <span>NoomiTokens · NoomiFace Elo · NoomiFroz</span>
      </footer>

      {/* Player Inspection Modal */}
      <PlayerModal
        player={
          inspectedPlayer
            ? players.find((p) => p.uid === inspectedPlayer.uid) || inspectedPlayer
            : null
        }
        currentUser={currentUser}
        onClose={() => setInspectedPlayer(null)}
        onChallenge={(p) => {
          setDuelOpponent(p);
          setView('duels');
        }}
        onViewTricks={(p) => {
          setTricksFilterPlayerUid(p.uid);
          setView('tricks');
        }}
        onGiftFrame={handleGiftFrame}
        onGiftSkin={handleGiftSkin}
        onGiftTexture={handleGiftTexture}
        onRevokeTexture={handleRevokeTexture}
        onAdjustTokens={handleAdjustTokens}
        onAdjustElo={handleAdjustElo}
      />

      {/* Push Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm nr-panel-glow rounded-xl p-4 space-y-1 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="text-sm font-semibold text-white">{toast.title}</div>
            <button type="button" onClick={() => setToast(null)} className="text-neutral-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-neutral-300">{toast.body}</p>
        </div>
      )}
    </div>
  );
}
