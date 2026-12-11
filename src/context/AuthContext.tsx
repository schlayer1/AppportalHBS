import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { PortalUser, CustomUserApp, SavedBoardTemplate, UserPreferences, PortalViewMode, formatTeacherName } from '../types/user';
import { BoardScreen } from '../components/board/types';
import { 
  loadPortalDataFromCloud, 
  updatePortalDataTransactionally,
  subscribeToPortalData,
  loadStatistikTeachersFromCloud,
  subscribeToStatistikTeachers,
  mergeStatistikTeachersIntoUsers,
  setCachedPortalData,
  StatistikTeacherRaw,
  StatistikSyncSummary,
  syncTeachersFromVertretungsstatistik, 
  MASTER_ADMIN_PIN, 
  getCachedPortalData,
  recordPortalLoginToCloud
} from '../services/firebase';
import { migrateLegacyAppStatsIfNeeded } from '../services/cloudflareAnalytics';
import { MentiPresentation, MentiLiveSession } from '../types/mentiTypes';
import { DEFAULT_MENTI_TEMPLATES } from '../data/defaultMentiTemplates';
import { KahootGame, KahootLiveSession } from '../types/kahootTypes';
import { DEFAULT_KAHOOT_GAMES } from '../data/defaultKahootTemplates';
import { OncooSession, DEFAULT_ONCOO_TEMPLATES } from '../types/oncooTypes';
import { uploadFileToR2, deleteFileFromR2, getR2DownloadUrl } from '../services/r2StorageService';
import { addStorageFileRecord } from '../services/storageFirestoreService';
import { sanitizeFileName } from '../utils/fileUtils';

interface AuthContextType {
  currentUser: PortalUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isGuest: boolean;
  users: PortalUser[];
  isLoading: boolean;
  userPreferences: UserPreferences | null;
  boardTemplates: SavedBoardTemplate[];
  
  // Auth actions
  loginWithUser: (userId: string, pin: string) => Promise<boolean>;
  loginWithAdminMaster: (pin: string) => boolean;
  loginAsGuest: () => void;
  logout: () => void;
  
  // User Management actions (Admin)
  saveUsersList: (newUsers: PortalUser[]) => Promise<void>;
  syncWithVertretungsstatistik: () => Promise<StatistikSyncSummary>;
  
  // Custom Apps & Reordering & Preferences & Favorites
  updateAppOrder: (newOrder: string[]) => Promise<void>;
  updateFavorites: (favorites: string[]) => Promise<void>;
  addCustomApp: (app: Omit<CustomUserApp, 'id' | 'createdAt'>) => Promise<void>;
  removeCustomApp: (appId: string) => Promise<void>;
  updatePortalViewMode: (mode: PortalViewMode) => Promise<void>;
  
  // Board Templates
  saveBoardTemplate: (
    title: string, 
    screen: BoardScreen, 
    isSchoolTemplate: boolean,
    metadata?: {
      description?: string;
      subject?: string;
      grade?: string;
      isSubstitution?: boolean;
      substitutionClass?: string;
      substitutionNotes?: string;
      targetDate?: string;
      thumbnailDataUrl?: string;
    }
  ) => Promise<SavedBoardTemplate>;
  deleteBoardTemplate: (id: string) => Promise<void>;

  // Menti Presentations & Live Sessions
  mentiPresentations: MentiPresentation[];
  activeMentiSession: MentiLiveSession | null;
  saveMentiPresentation: (presentation: MentiPresentation) => Promise<MentiPresentation>;
  deleteMentiPresentation: (id: string) => Promise<void>;
  toggleShareMentiPresentation: (id: string) => Promise<void>;
  duplicateMentiPresentation: (id: string) => Promise<MentiPresentation>;
  updateActiveMentiSession: (session: MentiLiveSession | null) => Promise<void>;

  // Kahoot Games & Live Sessions
  kahootGames: KahootGame[];
  activeKahootSession: KahootLiveSession | null;
  saveKahootGame: (game: KahootGame) => Promise<KahootGame>;
  deleteKahootGame: (id: string) => Promise<void>;
  toggleShareKahootGame: (id: string) => Promise<void>;
  duplicateKahootGame: (id: string) => Promise<KahootGame>;
  updateActiveKahootSession: (session: KahootLiveSession | null) => Promise<void>;

  // Oncoo Sessions & Live
  oncooSessions: OncooSession[];
  activeOncooSession: OncooSession | null;
  saveOncooSession: (session: OncooSession) => Promise<OncooSession>;
  deleteOncooSession: (id: string) => Promise<void>;
  toggleShareOncooSession: (id: string) => Promise<void>;
  duplicateOncooSession: (id: string) => Promise<OncooSession>;
  updateActiveOncooSession: (session: OncooSession | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_USER_KEY = 'hbs_current_portal_user_v1';
const AUTH_GUEST_KEY = 'hbs_guest_portal_mode_v1';
const SESSION_LOGIN_COUNTED_KEY = 'hbs_portal_session_login_counted_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<PortalUser[]>(() => getCachedPortalData().users);
  const [currentUser, setCurrentUser] = useState<PortalUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    return localStorage.getItem(AUTH_GUEST_KEY) === 'true';
  });
  const [allPreferences, setAllPreferences] = useState<Record<string, UserPreferences>>(() => getCachedPortalData().preferences);
  const [boardTemplates, setBoardTemplates] = useState<SavedBoardTemplate[]>(() => getCachedPortalData().boardTemplates);
  const [mentiPresentations, setMentiPresentations] = useState<MentiPresentation[]>(() => getCachedPortalData().mentiPresentations || DEFAULT_MENTI_TEMPLATES);
  const [activeMentiSession, setActiveMentiSession] = useState<MentiLiveSession | null>(() => getCachedPortalData().activeMentiSession || null);
  const [kahootGames, setKahootGames] = useState<KahootGame[]>(() => getCachedPortalData().kahootGames || DEFAULT_KAHOOT_GAMES);
  const [activeKahootSession, setActiveKahootSession] = useState<KahootLiveSession | null>(() => getCachedPortalData().activeKahootSession || null);
  const [oncooSessions, setOncooSessions] = useState<OncooSession[]>(() => getCachedPortalData().oncooSessions || DEFAULT_ONCOO_TEMPLATES);
  const [activeOncooSession, setActiveOncooSession] = useState<OncooSession | null>(() => getCachedPortalData().activeOncooSession || null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const latestStatistikRef = useRef<StatistikTeacherRaw[]>([]);
  const latestBaseUsersRef = useRef<PortalUser[]>(getCachedPortalData().users);
  const isSyncingBackRef = useRef<boolean>(false);
  const sessionCountedUserRef = useRef<string | null>(null);

  // Count returning portal visits once per browser/app session when restored from localStorage
  useEffect(() => {
    if (!currentUser) return;
    try {
      if (sessionStorage.getItem(SESSION_LOGIN_COUNTED_KEY) === currentUser.id) {
        sessionCountedUserRef.current = currentUser.id;
        return;
      }
      sessionStorage.setItem(SESSION_LOGIN_COUNTED_KEY, currentUser.id);
    } catch {
      if (sessionCountedUserRef.current === currentUser.id) return;
    }

    if (sessionCountedUserRef.current === currentUser.id) return;
    sessionCountedUserRef.current = currentUser.id;

    const isMasterAdmin = currentUser.id === 'master-admin';
    void recordPortalLoginToCloud({
      userId: currentUser.id,
      userName: isMasterAdmin
        ? 'Schulleitung / Admin'
        : (formatTeacherName(currentUser) || currentUser.name),
      role: isMasterAdmin ? 'admin' : currentUser.role,
      loginType: isMasterAdmin ? 'admin' : 'teacher',
    });
  }, [currentUser]);

  // Sync currentUser cleanly when synced teacher list changes (gender, PIN, name, active)
  useEffect(() => {
    setCurrentUser(prev => {
      if (!prev || prev.id === 'master-admin') return prev;
      const fresh = users.find(
        u =>
          u.id === prev.id ||
          (prev.sourceTeacherId && u.sourceTeacherId === prev.sourceTeacherId) ||
          u.name.trim().toLowerCase() === prev.name.trim().toLowerCase()
      );
      if (!fresh) return prev;
      const nextUser: PortalUser = {
        ...fresh,
        role: prev.role === 'admin' ? 'admin' : fresh.role,
        lastLoginAt: prev.lastLoginAt
      };
      if (
        nextUser.name === prev.name &&
        (nextUser.gender || '') === (prev.gender || '') &&
        nextUser.pin === prev.pin &&
        nextUser.active === prev.active &&
        nextUser.role === prev.role &&
        nextUser.id === prev.id
      ) {
        return prev;
      }
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
      } catch {
        // ignore storage errors
      }
      return nextUser;
    });
  }, [users]);

  // Load latest data from Cloud on mount and listen to real-time updates (including Vertretungsstatistik)
  useEffect(() => {
    let isMounted = true;

    const applyStatistikMerge = (baseUsers: PortalUser[], statistikList: StatistikTeacherRaw[], persistDiff = false) => {
      latestBaseUsersRef.current = baseUsers;
      if (!statistikList || statistikList.length === 0) {
        setUsers(baseUsers);
        return;
      }
      const merged = mergeStatistikTeachersIntoUsers(baseUsers, statistikList);
      setUsers(merged.users);
      setCachedPortalData({ ...getCachedPortalData(), users: merged.users });

      if (persistDiff && (merged.added > 0 || merged.updated > 0) && !isSyncingBackRef.current) {
        isSyncingBackRef.current = true;
        updatePortalDataTransactionally((d) => {
          const freshMerged = mergeStatistikTeachersIntoUsers(d.users, statistikList);
          if (freshMerged.added > 0 || freshMerged.updated > 0) {
            return { users: freshMerged.users };
          }
          return null;
        })
          .catch(() => {})
          .finally(() => {
            isSyncingBackRef.current = false;
          });
      }
    };

    const init = async () => {
      setIsLoading(true);
      try {
        const [cloudData, statistikTeachers] = await Promise.all([
          loadPortalDataFromCloud(),
          loadStatistikTeachersFromCloud()
        ]);
        if (isMounted) {
          latestStatistikRef.current = statistikTeachers;
          applyStatistikMerge(cloudData.users, statistikTeachers, true);
          setAllPreferences(cloudData.preferences);
          setBoardTemplates(cloudData.boardTemplates);
          if (cloudData.mentiPresentations && cloudData.mentiPresentations.length > 0) {
            setMentiPresentations(cloudData.mentiPresentations);
          }
          setActiveMentiSession(cloudData.activeMentiSession || null);
          if (cloudData.kahootGames && cloudData.kahootGames.length > 0) {
            setKahootGames(cloudData.kahootGames);
          }
          setActiveKahootSession(cloudData.activeKahootSession || null);
          if (cloudData.oncooSessions && cloudData.oncooSessions.length > 0) {
            setOncooSessions(cloudData.oncooSessions);
          }
          setActiveOncooSession(cloudData.activeOncooSession || null);
        }
      } catch (err) {
        console.warn("Cloud init error:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    init();
    void migrateLegacyAppStatsIfNeeded();

    // Real-time Firestore sync: updates from iMac immediately appear on iPhone and vice-versa
    const unsubscribePortal = subscribeToPortalData((cloudData) => {
      if (!isMounted) return;
      applyStatistikMerge(cloudData.users, latestStatistikRef.current, false);
      setAllPreferences(cloudData.preferences);
      setBoardTemplates(cloudData.boardTemplates);
      if (cloudData.mentiPresentations && cloudData.mentiPresentations.length > 0) {
        setMentiPresentations(cloudData.mentiPresentations);
      }
      if (cloudData.kahootGames && cloudData.kahootGames.length > 0) {
        setKahootGames(cloudData.kahootGames);
      }
      if (cloudData.oncooSessions && cloudData.oncooSessions.length > 0) {
        setOncooSessions(cloudData.oncooSessions);
      }
      setIsLoading(false);
    });

    // Real-time sync from authoritative Vertretungsstatistik (statistik-91f25/schools/HBS)
    const unsubscribeStatistik = subscribeToStatistikTeachers((statistikTeachers) => {
      if (!isMounted) return;
      latestStatistikRef.current = statistikTeachers;
      applyStatistikMerge(latestBaseUsersRef.current, statistikTeachers, true);
    });

    return () => { 
      isMounted = false; 
      unsubscribePortal();
      unsubscribeStatistik();
    };
  }, []);

  const isAuthenticated = !!currentUser || isGuest;
  const isAdmin = currentUser?.role === 'admin';

  // Get current user's preferences
  const userPreferences: UserPreferences | null = currentUser 
    ? allPreferences[currentUser.id] || { userId: currentUser.id, appOrder: [], favorites: [], customApps: [], updatedAt: Date.now() }
    : null;

  // Login with Teacher name + 4-digit PIN
  const loginWithUser = useCallback(async (userId: string, pin: string): Promise<boolean> => {
    const user = users.find(u => u.id === userId);
    if (!user) return false;

    const trimmedPin = pin.trim();
    if (user.pin === trimmedPin || trimmedPin === MASTER_ADMIN_PIN) {
      const updatedUser: PortalUser = {
        ...user,
        role: trimmedPin === MASTER_ADMIN_PIN ? 'admin' : user.role,
        lastLoginAt: Date.now()
      };
      try {
        sessionStorage.setItem(SESSION_LOGIN_COUNTED_KEY, updatedUser.id);
      } catch {
        // ignore sessionStorage errors
      }
      sessionCountedUserRef.current = updatedUser.id;
      setCurrentUser(updatedUser);
      setIsGuest(false);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
      localStorage.removeItem(AUTH_GUEST_KEY);
      localStorage.setItem('hbs_portal_auth', 'true');
      void recordPortalLoginToCloud({
        userId: updatedUser.id,
        userName: formatTeacherName(updatedUser) || updatedUser.name,
        role: updatedUser.role,
        loginType: 'teacher',
      });
      return true;
    }
    return false;
  }, [users]);

  // Login with Master Admin PIN
  const loginWithAdminMaster = useCallback((pin: string): boolean => {
    if (pin.trim() === MASTER_ADMIN_PIN) {
      const adminUser: PortalUser = {
        id: 'master-admin',
        name: 'Schulleitung / Admin',
        pin: MASTER_ADMIN_PIN,
        role: 'admin',
        active: true,
        createdAt: Date.now(),
        lastLoginAt: Date.now()
      };
      try {
        sessionStorage.setItem(SESSION_LOGIN_COUNTED_KEY, adminUser.id);
      } catch {
        // ignore sessionStorage errors
      }
      sessionCountedUserRef.current = adminUser.id;
      setCurrentUser(adminUser);
      setIsGuest(false);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(adminUser));
      localStorage.removeItem(AUTH_GUEST_KEY);
      localStorage.setItem('hbs_portal_auth', 'true');
      void recordPortalLoginToCloud({
        userId: adminUser.id,
        userName: adminUser.name,
        role: 'admin',
        loginType: 'admin',
      });
      return true;
    }
    return false;
  }, []);

  // Guest login (e.g. Smartboard mode)
  const loginAsGuest = useCallback(() => {
    setCurrentUser(null);
    setIsGuest(true);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.setItem(AUTH_GUEST_KEY, 'true');
    localStorage.setItem('hbs_portal_auth', 'true');
    void recordPortalLoginToCloud({
      userId: 'guest',
      userName: 'Tafel-Gast',
      loginType: 'guest',
    });
  }, []);

  // Logout
  const logout = useCallback(() => {
    sessionCountedUserRef.current = null;
    setCurrentUser(null);
    setIsGuest(false);
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_GUEST_KEY);
    localStorage.removeItem('hbs_portal_auth');
    localStorage.removeItem('hbs_portal_auth_timestamp');
    sessionStorage.removeItem('hbs_portal_auth');
    try {
      sessionStorage.removeItem(SESSION_LOGIN_COUNTED_KEY);
    } catch {
      // ignore sessionStorage errors
    }
  }, []);

  const upsertById = <T extends { id: string }>(list: T[] | undefined, item: T): T[] => {
    const arr = Array.isArray(list) ? [...list] : [];
    const idx = arr.findIndex((x) => x.id === item.id);
    if (idx >= 0) {
      arr[idx] = item;
      return arr;
    }
    return [item, ...arr];
  };

  const patchUserPreferences = useCallback(async (
    userId: string,
    updater: (prev: UserPreferences) => UserPreferences
  ) => {
    const fallbackPref: UserPreferences = {
      userId,
      appOrder: [],
      favorites: [],
      customApps: [],
      updatedAt: Date.now()
    };
    const optimisticPref = updater(allPreferences[userId] || fallbackPref);
    setAllPreferences((prev) => ({ ...prev, [userId]: optimisticPref }));

    const nextCloud = await updatePortalDataTransactionally((current) => {
      const currentPref = current.preferences?.[userId] || fallbackPref;
      const mergedPref = updater(currentPref);
      return {
        preferences: {
          ...(current.preferences || {}),
          [userId]: mergedPref
        }
      };
    });
    if (nextCloud?.preferences) {
      setAllPreferences(nextCloud.preferences);
    }
  }, [allPreferences]);

  // Admin: Save updated users list to cloud
  const saveUsersList = useCallback(async (newUsers: PortalUser[]) => {
    setUsers(newUsers);
    await updatePortalDataTransactionally(() => ({ users: newUsers }));
  }, []);

  // Admin: Sync with Vertretungsstatistik
  const syncWithVertretungsstatistik = useCallback(async () => {
    const res = await syncTeachersFromVertretungsstatistik();
    const updated = await loadPortalDataFromCloud();
    setUsers(updated.users);
    return res;
  }, []);

  // Reorder apps for current user
  const updateAppOrder = useCallback(async (newOrder: string[]) => {
    if (!currentUser) return;
    await patchUserPreferences(currentUser.id, (prev) => ({
      ...prev,
      appOrder: newOrder,
      updatedAt: Date.now()
    }));
  }, [currentUser, patchUserPreferences]);

  // Update favorites for current user
  const updateFavorites = useCallback(async (newFavorites: string[]) => {
    if (!currentUser) return;
    await patchUserPreferences(currentUser.id, (prev) => ({
      ...prev,
      favorites: newFavorites,
      updatedAt: Date.now()
    }));
  }, [currentUser, patchUserPreferences]);

  // Add custom link / app for current user
  const addCustomApp = useCallback(async (appData: Omit<CustomUserApp, 'id' | 'createdAt'>) => {
    if (!currentUser) return;
    const newCustomApp: CustomUserApp = {
      ...appData,
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: Date.now()
    };
    await patchUserPreferences(currentUser.id, (prev) => ({
      ...prev,
      customApps: [...(prev.customApps || []), newCustomApp],
      appOrder: prev.appOrder ? [...prev.appOrder, newCustomApp.id] : [newCustomApp.id],
      updatedAt: Date.now()
    }));
  }, [currentUser, patchUserPreferences]);

  // Remove custom link
  const removeCustomApp = useCallback(async (appId: string) => {
    if (!currentUser) return;
    await patchUserPreferences(currentUser.id, (prev) => ({
      ...prev,
      customApps: (prev.customApps || []).filter(a => a.id !== appId),
      appOrder: (prev.appOrder || []).filter(id => id !== appId),
      updatedAt: Date.now()
    }));
  }, [currentUser, patchUserPreferences]);

  // Update preferred portal view mode (bento | compact | smartboard)
  const updatePortalViewMode = useCallback(async (mode: PortalViewMode) => {
    if (!currentUser) return;
    await patchUserPreferences(currentUser.id, (prev) => ({
      ...prev,
      portalViewMode: mode,
      updatedAt: Date.now()
    }));
  }, [currentUser, patchUserPreferences]);

  // Save current blackboard state with Cloudflare R2 backup & thumbnail
  const saveBoardTemplate = useCallback(async (
    title: string, 
    screen: BoardScreen, 
    isSchoolTemplate: boolean,
    metadata?: {
      description?: string;
      subject?: string;
      grade?: string;
      isSubstitution?: boolean;
      substitutionClass?: string;
      substitutionNotes?: string;
      targetDate?: string;
      thumbnailDataUrl?: string;
    }
  ): Promise<SavedBoardTemplate> => {
    const authorId = currentUser ? currentUser.id : 'guest';
    const authorName = currentUser ? formatTeacherName(currentUser) : 'Gast';
    const templateId = `board-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    let r2DataKey: string | undefined;
    let r2ThumbKey: string | undefined;
    let thumbnailUrl: string | undefined = metadata?.thumbnailDataUrl;

    // 1. Asynchroner Upload der JSON-Tafeldaten zu Cloudflare R2
    try {
      const jsonStr = JSON.stringify(screen);
      const jsonBlob = new Blob([jsonStr], { type: 'application/json' });
      const targetJsonFile = new File([jsonBlob], `${templateId}.json`, { type: 'application/json' });
      r2DataKey = `boards/data/${templateId}.json`;
      await uploadFileToR2(targetJsonFile, r2DataKey);

      // In der allgemeinen Dateiablage als Tafelbild-Datei registrieren
      addStorageFileRecord({
        name: `Tafel_${sanitizeFileName(title)}.json`,
        folderId: null,
        isShared: isSchoolTemplate,
        ownerId: authorId,
        ownerName: authorName,
        r2Key: r2DataKey,
        fileSize: jsonBlob.size,
        mimeType: 'application/json',
        fileExtension: 'json',
        subject: metadata?.subject,
        grade: metadata?.grade,
        description: metadata?.description || `Digitales Tafelbild: ${title}`,
        tags: ['Digitale Tafel', isSchoolTemplate ? 'Schulvorlage' : 'Eigenes Tafelbild']
      }).catch((e) => console.warn('Konnte Tafeldatei nicht in Dateiablage listen:', e));
    } catch (r2Err) {
      console.warn('R2-Upload der Tafeldaten fehlgeschlagen, speichere lokal/Firestore Fallback:', r2Err);
    }

    // 2. Upload des Miniatur-Vorschaubilds zu Cloudflare R2
    if (metadata?.thumbnailDataUrl) {
      try {
        const thumbRes = await fetch(metadata.thumbnailDataUrl);
        const thumbBlob = await thumbRes.blob();
        r2ThumbKey = `boards/thumbs/${templateId}.webp`;
        const thumbFile = new File([thumbBlob], `${templateId}.webp`, { type: 'image/webp' });
        await uploadFileToR2(thumbFile, r2ThumbKey);
        
        // Download-URL beziehen
        const r2Url = await getR2DownloadUrl(r2ThumbKey).catch(() => null);
        if (r2Url) {
          thumbnailUrl = r2Url;
        }
      } catch (thumbErr) {
        console.warn('R2-Upload des Thumbnails fehlgeschlagen:', thumbErr);
      }
    }

    const newTemplate: SavedBoardTemplate = {
      id: templateId,
      title: title.trim(),
      description: metadata?.description,
      subject: metadata?.subject,
      grade: metadata?.grade,
      isSubstitution: metadata?.isSubstitution,
      substitutionClass: metadata?.substitutionClass,
      substitutionNotes: metadata?.substitutionNotes,
      targetDate: metadata?.targetDate,
      authorId,
      authorName,
      isSchoolTemplate,
      screen: JSON.parse(JSON.stringify(screen)),
      thumbnailUrl,
      r2DataKey,
      r2ThumbKey,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    const updatedTemplates = [newTemplate, ...boardTemplates];
    setBoardTemplates(updatedTemplates);

    const nextCloud = await updatePortalDataTransactionally((current) => ({
      boardTemplates: upsertById(current.boardTemplates, newTemplate)
    }));
    if (nextCloud?.boardTemplates) {
      setBoardTemplates(nextCloud.boardTemplates);
    }

    return newTemplate;
  }, [currentUser, boardTemplates]);

  // Delete saved board template and remove files from Cloudflare R2
  const deleteBoardTemplate = useCallback(async (templateId: string) => {
    const tmplToDelete = boardTemplates.find((t) => t.id === templateId);
    if (tmplToDelete) {
      if (tmplToDelete.r2DataKey) {
        deleteFileFromR2(tmplToDelete.r2DataKey).catch((e) => console.warn('R2 board data delete error:', e));
      }
      if (tmplToDelete.r2ThumbKey) {
        deleteFileFromR2(tmplToDelete.r2ThumbKey).catch((e) => console.warn('R2 board thumb delete error:', e));
      }
    }

    const updatedTemplates = boardTemplates.filter((t) => t.id !== templateId);
    setBoardTemplates(updatedTemplates);

    const nextCloud = await updatePortalDataTransactionally((current) => ({
      boardTemplates: (current.boardTemplates || []).filter((t) => t.id !== templateId)
    }));
    if (nextCloud?.boardTemplates) {
      setBoardTemplates(nextCloud.boardTemplates);
    }
  }, [boardTemplates]);

  // Menti Presentations Actions
  const saveMentiPresentation = useCallback(async (presentation: MentiPresentation): Promise<MentiPresentation> => {
    const existingIndex = mentiPresentations.findIndex(p => p.id === presentation.id);
    const now = Date.now();
    const presentationToSave: MentiPresentation = {
      ...presentation,
      updatedAt: now,
      authorId: presentation.authorId || currentUser?.id || 'guest',
      authorName: presentation.authorName || (currentUser ? formatTeacherName(currentUser) : 'Kollege')
    };

    let updatedList: MentiPresentation[];
    if (existingIndex >= 0) {
      updatedList = [...mentiPresentations];
      updatedList[existingIndex] = presentationToSave;
    } else {
      updatedList = [presentationToSave, ...mentiPresentations];
    }

    setMentiPresentations(updatedList);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      mentiPresentations: upsertById(current.mentiPresentations, presentationToSave)
    }));
    if (nextCloud?.mentiPresentations) {
      setMentiPresentations(nextCloud.mentiPresentations);
    }
    return presentationToSave;
  }, [currentUser, mentiPresentations]);

  const deleteMentiPresentation = useCallback(async (id: string) => {
    const updated = mentiPresentations.filter(p => p.id !== id);
    setMentiPresentations(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      mentiPresentations: (current.mentiPresentations || []).filter(p => p.id !== id)
    }));
    if (nextCloud?.mentiPresentations) {
      setMentiPresentations(nextCloud.mentiPresentations);
    }
  }, [mentiPresentations]);

  const toggleShareMentiPresentation = useCallback(async (id: string) => {
    const updated = mentiPresentations.map(p => {
      if (p.id === id) {
        return { ...p, isShared: !p.isShared, updatedAt: Date.now() };
      }
      return p;
    });
    setMentiPresentations(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      mentiPresentations: (current.mentiPresentations || []).map(p =>
        p.id === id ? { ...p, isShared: !p.isShared, updatedAt: Date.now() } : p
      )
    }));
    if (nextCloud?.mentiPresentations) {
      setMentiPresentations(nextCloud.mentiPresentations);
    }
  }, [mentiPresentations]);

  const duplicateMentiPresentation = useCallback(async (id: string): Promise<MentiPresentation> => {
    const orig = mentiPresentations.find(p => p.id === id);
    const newPresentation: MentiPresentation = orig ? {
      ...orig,
      id: `menti-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: `${orig.title} (Kopie)`,
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    } : {
      id: `menti-${Date.now()}`,
      title: 'Neue Präsentation',
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      slides: []
    };

    const updated = [newPresentation, ...mentiPresentations];
    setMentiPresentations(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      mentiPresentations: upsertById(current.mentiPresentations, newPresentation)
    }));
    if (nextCloud?.mentiPresentations) {
      setMentiPresentations(nextCloud.mentiPresentations);
    }
    return newPresentation;
  }, [currentUser, mentiPresentations]);

  const updateActiveMentiSession = useCallback(async (session: MentiLiveSession | null) => {
    setActiveMentiSession(session);
  }, []);

  // Kahoot Games Actions
  const saveKahootGame = useCallback(async (game: KahootGame): Promise<KahootGame> => {
    const existingIndex = kahootGames.findIndex(g => g.id === game.id);
    const gameToSave: KahootGame = {
      ...game,
      authorId: game.authorId || currentUser?.id || 'guest',
      authorName: game.authorName || (currentUser ? formatTeacherName(currentUser) : 'Kollege'),
      updatedAt: Date.now()
    };

    let updatedList: KahootGame[];
    if (existingIndex >= 0) {
      updatedList = [...kahootGames];
      updatedList[existingIndex] = gameToSave;
    } else {
      updatedList = [gameToSave, ...kahootGames];
    }

    setKahootGames(updatedList);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      kahootGames: upsertById(current.kahootGames, gameToSave)
    }));
    if (nextCloud?.kahootGames) {
      setKahootGames(nextCloud.kahootGames);
    }
    return gameToSave;
  }, [currentUser, kahootGames]);

  const deleteKahootGame = useCallback(async (id: string) => {
    const updated = kahootGames.filter(g => g.id !== id);
    setKahootGames(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      kahootGames: (current.kahootGames || []).filter(g => g.id !== id)
    }));
    if (nextCloud?.kahootGames) {
      setKahootGames(nextCloud.kahootGames);
    }
  }, [kahootGames]);

  const toggleShareKahootGame = useCallback(async (id: string) => {
    const updated = kahootGames.map(g => {
      if (g.id === id) {
        return { ...g, isShared: !g.isShared, updatedAt: Date.now() };
      }
      return g;
    });
    setKahootGames(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      kahootGames: (current.kahootGames || []).map(g =>
        g.id === id ? { ...g, isShared: !g.isShared, updatedAt: Date.now() } : g
      )
    }));
    if (nextCloud?.kahootGames) {
      setKahootGames(nextCloud.kahootGames);
    }
  }, [kahootGames]);

  const duplicateKahootGame = useCallback(async (id: string): Promise<KahootGame> => {
    const orig = kahootGames.find(g => g.id === id);
    const newGame: KahootGame = orig ? {
      ...orig,
      id: `kahoot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: `${orig.title} (Kopie)`,
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    } : {
      id: `kahoot-${Date.now()}`,
      title: 'Neues Quiz',
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      questions: []
    };

    const updated = [newGame, ...kahootGames];
    setKahootGames(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      kahootGames: upsertById(current.kahootGames, newGame)
    }));
    if (nextCloud?.kahootGames) {
      setKahootGames(nextCloud.kahootGames);
    }
    return newGame;
  }, [currentUser, kahootGames]);

  const updateActiveKahootSession = useCallback(async (session: KahootLiveSession | null) => {
    setActiveKahootSession(session);
  }, []);

  // Oncoo Handlers
  const saveOncooSession = useCallback(async (session: OncooSession): Promise<OncooSession> => {
    const existingIndex = oncooSessions.findIndex(s => s.id === session.id);
    const sessionToSave: OncooSession = {
      ...session,
      authorId: session.authorId || currentUser?.id || 'guest',
      authorName: session.authorName || (currentUser ? formatTeacherName(currentUser) : 'Kollege'),
      updatedAt: Date.now()
    };

    let updatedList: OncooSession[];
    if (existingIndex >= 0) {
      updatedList = [...oncooSessions];
      updatedList[existingIndex] = sessionToSave;
    } else {
      updatedList = [sessionToSave, ...oncooSessions];
    }

    setOncooSessions(updatedList);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      oncooSessions: upsertById(current.oncooSessions, sessionToSave)
    }));
    if (nextCloud?.oncooSessions) {
      setOncooSessions(nextCloud.oncooSessions);
    }
    return sessionToSave;
  }, [currentUser, oncooSessions]);

  const deleteOncooSession = useCallback(async (id: string) => {
    const updated = oncooSessions.filter(s => s.id !== id);
    setOncooSessions(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      oncooSessions: (current.oncooSessions || []).filter(s => s.id !== id)
    }));
    if (nextCloud?.oncooSessions) {
      setOncooSessions(nextCloud.oncooSessions);
    }
  }, [oncooSessions]);

  const toggleShareOncooSession = useCallback(async (id: string) => {
    const updated = oncooSessions.map(s => {
      if (s.id === id) {
        return { ...s, isShared: !s.isShared, updatedAt: Date.now() };
      }
      return s;
    });
    setOncooSessions(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      oncooSessions: (current.oncooSessions || []).map(s =>
        s.id === id ? { ...s, isShared: !s.isShared, updatedAt: Date.now() } : s
      )
    }));
    if (nextCloud?.oncooSessions) {
      setOncooSessions(nextCloud.oncooSessions);
    }
  }, [oncooSessions]);

  const duplicateOncooSession = useCallback(async (id: string): Promise<OncooSession> => {
    const orig = oncooSessions.find(s => s.id === id);
    const newSession: OncooSession = orig ? {
      ...orig,
      id: `oncoo-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: `${orig.title} (Kopie)`,
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      pinCode: Math.floor(100000 + Math.random() * 900000).toString(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isActive: false
    } : {
      id: `oncoo-${Date.now()}`,
      toolType: 'kartenabfrage',
      title: 'Neue Oncoo-Sitzung',
      authorId: currentUser?.id || 'guest',
      authorName: currentUser ? formatTeacherName(currentUser) : 'Kollege',
      isShared: false,
      pinCode: Math.floor(100000 + Math.random() * 900000).toString(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isActive: false,
      kartenabfrage: {
        question: 'Welche Ideen hast du zu diesem Thema?',
        columns: [],
        cards: [],
        allowMultipleCards: true,
        maxCardsPerStudent: 3,
        showAuthor: true,
        allowLikes: true
      }
    };

    const updated = [newSession, ...oncooSessions];
    setOncooSessions(updated);
    const nextCloud = await updatePortalDataTransactionally((current) => ({
      oncooSessions: upsertById(current.oncooSessions, newSession)
    }));
    if (nextCloud?.oncooSessions) {
      setOncooSessions(nextCloud.oncooSessions);
    }
    return newSession;
  }, [currentUser, oncooSessions]);

  const updateActiveOncooSession = useCallback(async (session: OncooSession | null) => {
    setActiveOncooSession(session);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isAdmin,
        isGuest,
        users,
        isLoading,
        userPreferences,
        boardTemplates,
        mentiPresentations,
        activeMentiSession,
        kahootGames,
        activeKahootSession,
        oncooSessions,
        activeOncooSession,
        loginWithUser,
        loginWithAdminMaster,
        loginAsGuest,
        logout,
        saveUsersList,
        syncWithVertretungsstatistik,
        updateAppOrder,
        updateFavorites,
        addCustomApp,
        removeCustomApp,
        updatePortalViewMode,
        saveBoardTemplate,
        deleteBoardTemplate,
        saveMentiPresentation,
        deleteMentiPresentation,
        toggleShareMentiPresentation,
        duplicateMentiPresentation,
        updateActiveMentiSession,
        saveKahootGame,
        deleteKahootGame,
        toggleShareKahootGame,
        duplicateKahootGame,
        updateActiveKahootSession,
        saveOncooSession,
        deleteOncooSession,
        toggleShareOncooSession,
        duplicateOncooSession,
        updateActiveOncooSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
