import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Users, 
  UserPlus, 
  Trash2, 
  RotateCcw, 
  Printer, 
  CloudDownload, 
  Check, 
  ShieldCheck, 
  ShieldAlert, 
  LayoutTemplate, 
  Search, 
  Edit2,
  ThumbsUp,
  MessageSquarePlus,
  MessageSquare,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowUpDown,
  BarChart3,
  Activity,
  Wifi,
  Monitor,
  Tablet,
  Smartphone,
  Sparkles,
  LogIn,
  Clock,
  ChevronDown,
  ChevronUp,
  Trophy
} from 'lucide-react';
import { ADMIN_CREDENTIALS } from '../../data/adminPasswords';
import { useAuth } from '../../context/AuthContext';
import { formatTeacherName, PortalUser, TeacherGender } from '../../types/user';
import { 
  DEFAULT_FIREBASE_CONFIG, 
  DEFAULT_SCHOOL_ID,
  getCurrentSchoolYear,
  StatistikSyncSummary,
  subscribeToFeatureRequests,
  updateFeatureRequestStatus,
  deleteFeatureRequest,
  subscribeToPortalAnalytics,
  resetPortalAnalyticsInCloud,
  toSafeAnalyticsKey
} from '../../services/firebase';
import { EMPTY_PORTAL_ANALYTICS, PortalAnalyticsData } from '../../types/analyticsTypes';
import { 
  FeatureRequest, 
  RequestStatus 
} from '../../types/requestTypes';
import { 
  subscribeToStorage, 
  getAllTeachersStorageStats, 
  deleteTeacherAndCleanupFiles 
} from '../../services/storageFirestoreService';
import { StorageFile, StorageFolder, TeacherStorageStats } from '../../types/storageTypes';
import { formatFileSize, TOTAL_STORAGE_QUOTA_BYTES } from '../../utils/fileUtils';
import {
  getCloudflareAnalyticsToken,
  setCloudflareAnalyticsToken,
  resetAppLaunchStats,
  measureEdgeLatency,
  detectClientEnvironment,
  migrateLegacyAppStatsIfNeeded,
  normalizeToolId,
  resolveToolDisplayInfo
} from '../../services/cloudflareAnalytics';
import { geminiService, AiDiagnostics } from '../../services/geminiService';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({ isOpen, onClose }) => {
  const { 
    users, 
    saveUsersList, 
    syncWithVertretungsstatistik, 
    boardTemplates, 
    deleteBoardTemplate 
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'users' | 'templates' | 'requests' | 'sync' | 'passwords' | 'analytics'>('users');
  const [searchUser, setSearchUser] = useState<string>('');
  const [showArchivedUsers, setShowArchivedUsers] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<StatistikSyncSummary | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Cloudflare Web Analytics & Schul-Statistik State
  const [cfToken, setCfToken] = useState<string>(() => getCloudflareAnalyticsToken());
  const [isTokenSaved, setIsTokenSaved] = useState<boolean>(false);
  const [portalAnalytics, setPortalAnalytics] = useState<PortalAnalyticsData>(EMPTY_PORTAL_ANALYTICS);
  const [analyticsUserSearch, setAnalyticsUserSearch] = useState<string>('');
  const [analyticsUserSort, setAnalyticsUserSort] = useState<'starts' | 'logins' | 'name'>('starts');
  const [expandedAnalyticsUsers, setExpandedAnalyticsUsers] = useState<Record<string, boolean>>({});
  const [edgeLatency, setEdgeLatency] = useState<number | null>(null);
  const [clientEnv] = useState(() => detectClientEnvironment());
  const [aiDiag, setAiDiag] = useState<AiDiagnostics>(() => geminiService.getAiDiagnostics());

  useEffect(() => {
    if (!isOpen) return;
    setAiDiag(geminiService.getAiDiagnostics());
    void migrateLegacyAppStatsIfNeeded();
    const unsubAnalytics = subscribeToPortalAnalytics((data) => {
      setPortalAnalytics(data);
    });
    return () => unsubAnalytics();
  }, [isOpen]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      measureEdgeLatency().then((ms) => setEdgeLatency(ms));
    }
  }, [activeTab]);

  const handleSaveCfToken = (e: React.FormEvent) => {
    e.preventDefault();
    setCloudflareAnalyticsToken(cfToken);
    setIsTokenSaved(true);
    setTimeout(() => setIsTokenSaved(false), 2500);
  };

  const handleResetAppMetrics = async () => {
    if (confirm('Möchten Sie die gesamte geräte- und nutzerübergreifende Login- & Tool-Statistik in der Cloud wirklich zurücksetzen?')) {
      resetAppLaunchStats();
      await resetPortalAnalyticsInCloud();
    }
  };

  // Passwords Tab State
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [searchPasswordApp, setSearchPasswordApp] = useState<string>('');

  const togglePasswordVisibility = (key: string) => {
    setVisiblePasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyPassword = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // New User Form State
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserGender, setNewUserGender] = useState<TeacherGender>('');
  const [newUserPin, setNewUserPin] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<'teacher' | 'admin'>('teacher');

  // Editing User State
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editGender, setEditGender] = useState<TeacherGender>('');
  const [editPin, setEditPin] = useState<string>('');
  const [editRole, setEditRole] = useState<'teacher' | 'admin'>('teacher');

  // Storage State (Cloudflare R2 Monitoring & 1-Klick-Deprovisionierung)
  const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
  const [storageFolders, setStorageFolders] = useState<StorageFolder[]>([]);
  const [sortUsersBy, setSortUsersBy] = useState<'name' | 'storage' | 'logins'>('name');
  
  // Deprovisioning Modal State
  const [deprovisionTarget, setDeprovisionTarget] = useState<{
    user: PortalUser;
    stats: TeacherStorageStats;
  } | null>(null);
  const [keepSharedMaterials, setKeepSharedMaterials] = useState<boolean>(true);
  const [isDeprovisioning, setIsDeprovisioning] = useState<boolean>(false);
  const [deprovisionFeedback, setDeprovisionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Feature Requests State
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [requestSearch, setRequestSearch] = useState<string>('');
  const [requestStatusFilter, setRequestStatusFilter] = useState<'all' | RequestStatus>('all');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [adminCommentText, setAdminCommentText] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToFeatureRequests((items) => {
      setRequests(items);
    });
    return () => unsub();
  }, [isOpen]);

  // Subscription für R2 Dateiablage & Ordner
  useEffect(() => {
    if (!isOpen) return;
    const unsubStorage = subscribeToStorage(({ files, folders }) => {
      setStorageFiles(files);
      setStorageFolders(folders);
    });
    return () => unsubStorage();
  }, [isOpen]);

  // Berechnete Speicher-Statistiken pro Lehrkraft & Gesamt
  const teacherStatsMap = useMemo(() => {
    return getAllTeachersStorageStats(storageFiles, storageFolders);
  }, [storageFiles, storageFolders]);

  const totalUsedStorageBytes = useMemo(() => {
    return storageFiles.reduce((acc, f) => acc + (f.fileSize || 0), 0);
  }, [storageFiles]);

  const storagePercentage = Math.min(
    100,
    parseFloat(((totalUsedStorageBytes / TOTAL_STORAGE_QUOTA_BYTES) * 100).toFixed(1))
  );

  const activeUsersWithFilesCount = useMemo(() => {
    const ownerIdsWithFiles = new Set(
      storageFiles.filter((f) => f.ownerId && f.ownerId !== 'system').map((f) => f.ownerId)
    );
    return ownerIdsWithFiles.size;
  }, [storageFiles]);

  const activeUsersCount = useMemo(() => users.filter(u => u.active !== false).length, [users]);
  const archivedUsersCount = users.length - activeUsersCount;

  const getUserLoginEntry = (userId: string) => {
    const safeKey = toSafeAnalyticsKey(userId);
    if (portalAnalytics.userLogins?.[safeKey]) {
      return portalAnalytics.userLogins[safeKey];
    }
    return Object.values(portalAnalytics.userLogins || {}).find((entry) => entry?.userId === userId);
  };

  const formatShortDateTime = (ts?: number) => {
    if (!ts || typeof ts !== 'number') return null;
    try {
      return new Date(ts).toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return null;
    }
  };

  const aggregatedTools = useMemo(() => {
    const countsByCanonical: Record<string, number> = {};
    const lastUsedByCanonical: Record<string, number> = {};
    const perToolUserCounts: Record<string, Record<string, { userId: string; userName: string; count: number }>> = {};

    Object.entries(portalAnalytics.toolCounts || {}).forEach(([rawId, count]) => {
      if (typeof count !== 'number' || count <= 0) return;
      const cid = normalizeToolId(rawId);
      countsByCanonical[cid] = (countsByCanonical[cid] || 0) + count;
    });

    Object.entries(portalAnalytics.lastUsedAtByTool || {}).forEach(([rawId, ts]) => {
      if (typeof ts !== 'number' || ts <= 0) return;
      const cid = normalizeToolId(rawId);
      lastUsedByCanonical[cid] = Math.max(lastUsedByCanonical[cid] || 0, ts);
    });

    Object.entries(portalAnalytics.userToolUsage || {}).forEach(([safeUid, uMetric]) => {
      if (!uMetric || !uMetric.tools) return;
      const matchedUser = users.find((u) => toSafeAnalyticsKey(u.id) === safeUid || u.id === uMetric.userId);
      const resolvedName =
        matchedUser
          ? formatTeacherName(matchedUser)
          : uMetric.userName || (safeUid === 'legacy_local' ? 'Altdaten (Geräte-Import)' : safeUid);

      Object.entries(uMetric.tools).forEach(([rawToolId, cnt]) => {
        if (typeof cnt !== 'number' || cnt <= 0) return;
        const cid = normalizeToolId(rawToolId);
        if (!perToolUserCounts[cid]) perToolUserCounts[cid] = {};
        const prev = perToolUserCounts[cid][safeUid];
        perToolUserCounts[cid][safeUid] = {
          userId: uMetric.userId || safeUid,
          userName: resolvedName,
          count: (prev?.count || 0) + cnt,
        };
      });
    });

    return Object.entries(countsByCanonical)
      .map(([toolId, count]) => {
        const info = resolveToolDisplayInfo(toolId);
        const topUsers = Object.values(perToolUserCounts[toolId] || {})
          .sort((a, b) => {
            // Put real users before legacy_local import
            if (a.userId === 'legacy_local' && b.userId !== 'legacy_local') return 1;
            if (b.userId === 'legacy_local' && a.userId !== 'legacy_local') return -1;
            return b.count - a.count;
          });
        return {
          toolId,
          title: info.title,
          categoryLabel: info.categoryLabel,
          count,
          lastUsedAt: lastUsedByCanonical[toolId] || 0,
          topUsers,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [portalAnalytics, users]);

  const colleagueAnalyticsRows = useMemo(() => {
    const rowMap = new Map<
      string,
      {
        userId: string;
        displayName: string;
        roleLabel: string;
        isArchived: boolean;
        isLegacy: boolean;
        loginCount: number;
        lastLoginAt: number;
        totalStarts: number;
        toolsSorted: Array<{ toolId: string; title: string; count: number }>;
      }
    >();

    const addOrMergeToolMap = (rawTools?: Record<string, number>) => {
      const merged: Record<string, number> = {};
      Object.entries(rawTools || {}).forEach(([rawToolId, cnt]) => {
        if (typeof cnt !== 'number' || cnt <= 0) return;
        const cid = normalizeToolId(rawToolId);
        merged[cid] = (merged[cid] || 0) + cnt;
      });
      return Object.entries(merged)
        .map(([toolId, count]) => ({
          toolId,
          title: resolveToolDisplayInfo(toolId).title,
          count,
        }))
        .sort((a, b) => b.count - a.count);
    };

    users.forEach((u) => {
      const loginEntry = portalAnalytics.userLogins?.[toSafeAnalyticsKey(u.id)] ||
        Object.values(portalAnalytics.userLogins || {}).find((e) => e?.userId === u.id);
      const usageEntry = portalAnalytics.userToolUsage?.[toSafeAnalyticsKey(u.id)] ||
        Object.values(portalAnalytics.userToolUsage || {}).find((e) => e?.userId === u.id);
      const toolsSorted = addOrMergeToolMap(usageEntry?.tools);
      const totalStarts = toolsSorted.reduce((sum, t) => sum + t.count, 0) || usageEntry?.totalStarts || 0;

      if (u.active === false && (loginEntry?.count || 0) === 0 && totalStarts === 0) {
        return;
      }

      rowMap.set(toSafeAnalyticsKey(u.id), {
        userId: u.id,
        displayName: formatTeacherName(u),
        roleLabel: u.role === 'admin' ? 'Admin' : 'Lehrkraft',
        isArchived: u.active === false,
        isLegacy: false,
        loginCount: loginEntry?.count || 0,
        lastLoginAt: loginEntry?.lastLoginAt || 0,
        totalStarts,
        toolsSorted,
      });
    });

    // Ensure master-admin, guest, legacy_local or any extra recorded IDs are included if active in analytics
    const extraIds = new Set<string>([
      ...Object.keys(portalAnalytics.userLogins || {}),
      ...Object.keys(portalAnalytics.userToolUsage || {}),
    ]);

    extraIds.forEach((safeKey) => {
      if (rowMap.has(safeKey)) return;
      const loginEntry = portalAnalytics.userLogins?.[safeKey];
      const usageEntry = portalAnalytics.userToolUsage?.[safeKey];
      const toolsSorted = addOrMergeToolMap(usageEntry?.tools);
      const totalStarts = toolsSorted.reduce((sum, t) => sum + t.count, 0) || usageEntry?.totalStarts || 0;
      const loginCount = loginEntry?.count || 0;
      if (loginCount === 0 && totalStarts === 0) return;

      const rawUid = usageEntry?.userId || loginEntry?.userId || safeKey;
      const isLegacy = safeKey === 'legacy_local' || rawUid === 'legacy_local';
      const isGuestEntry = safeKey === 'guest' || rawUid === 'guest';
      const isMasterAdmin = safeKey === 'master-admin' || rawUid === 'master-admin';

      rowMap.set(safeKey, {
        userId: rawUid,
        displayName:
          isLegacy
            ? 'Altdaten (Geräte-Import)'
            : isGuestEntry
              ? 'Tafel-Gast'
              : isMasterAdmin
                ? 'Schulleitung / Admin'
                : usageEntry?.userName || loginEntry?.userName || rawUid,
        roleLabel: isLegacy ? 'Geräte-Import' : isGuestEntry ? 'Smartboard' : isMasterAdmin ? 'Master-Admin' : 'Konto',
        isArchived: false,
        isLegacy,
        loginCount,
        lastLoginAt: loginEntry?.lastLoginAt || 0,
        totalStarts,
        toolsSorted,
      });
    });

    return Array.from(rowMap.values());
  }, [portalAnalytics, users]);

  const filteredColleagueAnalyticsRows = useMemo(() => {
    const q = analyticsUserSearch.toLowerCase().trim();
    return colleagueAnalyticsRows
      .filter((row) => !q || row.displayName.toLowerCase().includes(q) || row.toolsSorted.some((t) => t.title.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (a.isLegacy !== b.isLegacy) return a.isLegacy ? 1 : -1;
        if (analyticsUserSort === 'logins') {
          if (b.loginCount !== a.loginCount) return b.loginCount - a.loginCount;
          return b.totalStarts - a.totalStarts;
        }
        if (analyticsUserSort === 'name') {
          return a.displayName.localeCompare(b.displayName, 'de', { numeric: true });
        }
        if (b.totalStarts !== a.totalStarts) return b.totalStarts - a.totalStarts;
        return b.loginCount - a.loginCount;
      });
  }, [colleagueAnalyticsRows, analyticsUserSearch, analyticsUserSort]);

  const topActiveColleague = useMemo(() => {
    const candidates = colleagueAnalyticsRows.filter((r) => !r.isLegacy && r.userId !== 'guest');
    if (candidates.length === 0) return null;
    const sorted = [...candidates].sort((a, b) => {
      const scoreA = a.totalStarts + a.loginCount;
      const scoreB = b.totalStarts + b.loginCount;
      return scoreB - scoreA;
    });
    return sorted[0] && (sorted[0].totalStarts > 0 || sorted[0].loginCount > 0) ? sorted[0] : null;
  }, [colleagueAnalyticsRows]);

  if (!isOpen) return null;

  const filteredUsers = users
    .filter(u => {
      if (!showArchivedUsers && u.active === false) return false;
      const q = searchUser.toLowerCase().trim();
      return !q || u.name.toLowerCase().includes(q) || formatTeacherName(u).toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortUsersBy === 'storage') {
        const bytesA = teacherStatsMap[a.id]?.totalBytes || 0;
        const bytesB = teacherStatsMap[b.id]?.totalBytes || 0;
        return bytesB - bytesA; // Höchste Belegung zuerst
      }
      if (sortUsersBy === 'logins') {
        const loginsA = getUserLoginEntry(a.id)?.count || 0;
        const loginsB = getUserLoginEntry(b.id)?.count || 0;
        if (loginsB !== loginsA) return loginsB - loginsA;
      }
      return a.name.localeCompare(b.name, 'de', { numeric: true });
    });

  const schoolTemplates = boardTemplates.filter(t => t.isSchoolTemplate);

  // Handle Add New User
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    const usedPins = new Set(users.map(u => String(u.pin || '').trim()));
    let pin = newUserPin.trim().length === 4 ? newUserPin.trim() : '';
    if (!pin) {
      do {
        pin = Math.floor(1000 + Math.random() * 9000).toString();
      } while (pin === '1234' || usedPins.has(pin));
    }

    const newUser: PortalUser = {
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      gender: newUserGender,
      pin,
      role: newUserRole,
      active: true,
      createdAt: Date.now()
    };

    const updated = [...users, newUser];
    await saveUsersList(updated);
    setNewUserName('');
    setNewUserGender('');
    setNewUserPin('');
    setShowAddForm(false);
  };

  // Start Edit User
  const handleStartEdit = (user: PortalUser) => {
    setEditingUserId(user.id);
    setEditName(user.name);
    setEditGender(user.gender || '');
    setEditPin(user.pin);
    setEditRole(user.role);
  };

  // Save Edit User
  const handleSaveEdit = async () => {
    if (!editingUserId || !editName.trim()) return;
    const currentUserObj = users.find(u => u.id === editingUserId);
    const pin = editPin.trim().length === 4 
      ? editPin.trim() 
      : (currentUserObj?.pin || Math.floor(1000 + Math.random() * 9000).toString());

    const updated = users.map(u => {
      if (u.id === editingUserId) {
        return {
          ...u,
          name: editName.trim(),
          gender: editGender,
          pin,
          role: editRole
        };
      }
      return u;
    });

    await saveUsersList(updated);
    setEditingUserId(null);
  };

  // 1-Klick-Löschung & Deprovisionierung initiieren
  const handleInitiateDelete = (user: PortalUser) => {
    const stats: TeacherStorageStats = teacherStatsMap[user.id] || {
      teacherId: user.id,
      totalBytes: 0,
      privateBytes: 0,
      sharedBytes: 0,
      filesCount: 0,
      privateFilesCount: 0,
      sharedFilesCount: 0,
      foldersCount: 0
    };
    setKeepSharedMaterials(true);
    setDeprovisionTarget({ user, stats });
  };

  // Bestätigte Deprovisionierung ausführen (Dateien in R2 & Firestore löschen + User entfernen)
  const handleConfirmDeprovision = async () => {
    if (!deprovisionTarget) return;
    setIsDeprovisioning(true);
    setDeprovisionFeedback(null);
    try {
      const { user } = deprovisionTarget;

      // 1. Dateien & Ordner der Lehrkraft bereinigen
      const result = await deleteTeacherAndCleanupFiles(user.id, keepSharedMaterials);

      // 2. Nutzer aus der Portal-Liste entfernen
      const updated = users.filter((u) => u.id !== user.id);
      await saveUsersList(updated);

      let msg = `Lehrkraft „${user.name}“ wurde erfolgreich entfernt. `;
      if (result.deletedFilesCount > 0) {
        msg += `${result.deletedFilesCount} Datei(en) gelöscht (${formatFileSize(result.freedBytes)} Speicherplatz in Cloudflare R2 freigegeben). `;
      } else {
        msg += `(Keine Dateien auf dem Server vorhanden). `;
      }
      if (result.keptSharedCount > 0) {
        msg += `${result.keptSharedCount} Fachschaftsmaterial(ien) im Austauschbereich erhalten.`;
      }

      setDeprovisionFeedback({
        type: 'success',
        message: msg
      });
      setDeprovisionTarget(null);
    } catch (err: any) {
      console.error('Fehler bei der Deprovisionierung:', err);
      setDeprovisionFeedback({
        type: 'error',
        message: `Fehler beim Entfernen der Lehrkraft: ${err?.message || 'Unbekannter Serverfehler'}`
      });
    } finally {
      setIsDeprovisioning(false);
    }
  };

  // Trigger Sync with Vertretungsstatistik
  const handleSync = async () => {
    setIsSyncing(true);
    setSyncResult(null);
    setSyncError(null);
    try {
      const res = await syncWithVertretungsstatistik();
      setSyncResult(res);
    } catch (err: any) {
      setSyncError(err.message || 'Fehler beim Synchronisieren');
    } finally {
      setIsSyncing(false);
    }
  };

  // Print Teacher PIN List (like in Vertretungsstatistik, only active colleagues of current school year)
  const handlePrintPinList = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const currentYear = getCurrentSchoolYear();
    const rowsHtml = users
      .filter(u => u.active !== false)
      .sort((a, b) => a.name.localeCompare(b.name, 'de'))
      .map((u, i) => `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11pt;">
          <td style="padding: 8px 12px; font-weight: bold; color: #1e293b;">${i + 1}. ${formatTeacherName(u)}</td>
          <td style="padding: 8px 12px; text-align: center; color: #64748b;">${u.role === 'admin' ? 'Admin' : 'Lehrkraft'}</td>
          <td style="padding: 8px 12px; text-align: center; font-family: monospace; font-size: 14pt; font-weight: 900; color: #00766c; letter-spacing: 3px;">${u.pin}</td>
        </tr>
      `)
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PIN-Liste Kollegium - Heimbürgeschule Kahla</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; }
            h1 { font-size: 16pt; margin: 0 0 4px 0; color: #0f172a; }
            p { font-size: 10pt; color: #64748b; margin: 0 0 20px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background-color: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 10px; text-align: left; font-size: 10pt; text-transform: uppercase; color: #475569; }
          </style>
        </head>
        <body>
          <h1>Staatliche Regelschule Heimbürgeschule Kahla</h1>
          <p>PIN-Liste für das Kollegium (Schuljahr ${currentYear}) – Vertraulicher Zugang zum HBS App-Portal</p>
          <table>
            <thead>
              <tr>
                <th>Lehrkraft</th>
                <th style="text-align: center;">Rolle</th>
                <th style="text-align: center;">4-stellige PIN</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <p style="margin-top: 25px; font-size: 9pt; color: #94a3b8;">
            Erstellt am ${new Date().toLocaleDateString('de-DE')} • HBS App-Portal • Vertraulich
          </p>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fadeIn cursor-pointer"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-5xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-800 border border-amber-300/50 flex items-center justify-center shadow-2xs">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-hbs-slate-dark">
                Admin-Panel • Heimbürgeschule
              </h2>
              <p className="text-xs text-hbs-slate-muted">
                Kollegiums-Verwaltung, Standardvorlagen & Firebase-Cloud
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-2xl bg-slate-100 hover:bg-slate-200 text-hbs-slate-dark flex items-center justify-center transition-all active:scale-95"
            title="Schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-4 sm:px-6 pt-3 border-b border-slate-100 bg-white shrink-0">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'users'
                ? 'border-hbs-blue text-hbs-blue'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Lehrkräfte & PINs ({activeUsersCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'templates'
                ? 'border-hbs-teal-deep text-hbs-teal-deep'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <LayoutTemplate className="w-4 h-4" />
            <span>Schul-Tafelvorlagen ({schoolTemplates.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'requests'
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Kollegiums-Wünsche ({requests.length})</span>
            {requests.filter(r => r.status === 'eingereicht' || r.status === 'in_pruefung').length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-purple-100 text-purple-700">
                {requests.filter(r => r.status === 'eingereicht' || r.status === 'in_pruefung').length} neu
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('sync')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'sync'
                ? 'border-amber-600 text-amber-600'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <CloudDownload className="w-4 h-4" />
            <span>Vertretungsstatistik-Sync & Cloud</span>
          </button>

          <button
            onClick={() => setActiveTab('passwords')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'passwords'
                ? 'border-emerald-600 text-emerald-600'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>App-Passwörter ({ADMIN_CREDENTIALS.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'analytics'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Statistik & Analytics</span>
            {cfToken ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Cloudflare Analytics aktiv" />
            ) : null}
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/30">
          
          {/* TAB 1: USERS & PINS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              {/* R2 Cloudflare Speicher-Übersicht Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-4 shadow-sm border border-slate-700/50">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                      <HardDrive className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black tracking-wide uppercase text-slate-200 flex items-center gap-2">
                        <span>Cloudflare R2 Schulspeicher</span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          10 GB Free Tier
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Zentraler Dateiablage- & Materialpool für das gesamte Kollegium
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-sm font-mono font-bold text-emerald-400">
                        {formatFileSize(totalUsedStorageBytes)}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium"> / 10 GB</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {storagePercentage}% belegt
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-700/60 rounded-full h-2.5 overflow-hidden mb-2.5">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      storagePercentage > 85 ? 'bg-rose-500' : storagePercentage > 60 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(storagePercentage, 1)}%` }}
                  />
                </div>

                {/* Quick metrics footer */}
                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-300 pt-1.5 border-t border-slate-700/40">
                  <div className="flex items-center gap-4">
                    <span>
                      📁 <strong>{storageFiles.length}</strong> {storageFiles.length === 1 ? 'Datei' : 'Dateien'} im System
                    </span>
                    <span>
                      👥 <strong>{activeUsersWithFilesCount}</strong> von {users.length} Kollegen mit Ablage
                    </span>
                  </div>
                  <div className="text-slate-400 text-[10px]">
                    0 € Egress/Transferkosten • 30 MB Einzeldateilimit
                  </div>
                </div>
              </div>

              {/* Feedback Alert Banner bei Deprovisionierung */}
              {deprovisionFeedback && (
                <div className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 animate-fadeIn ${
                  deprovisionFeedback.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 shadow-2xs'
                    : 'bg-rose-50 border-rose-200 text-rose-900 shadow-2xs'
                }`}>
                  <div className="flex items-center gap-2.5">
                    {deprovisionFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{deprovisionFeedback.message}</span>
                  </div>
                  <button 
                    onClick={() => setDeprovisionFeedback(null)}
                    className="text-slate-400 hover:text-slate-700 font-bold px-1.5 py-0.5 rounded-lg hover:bg-black/5"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Action Toolbar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-hbs-slate-light absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchUser}
                    onChange={(e) => setSearchUser(e.target.value)}
                    placeholder="Lehrkraft suchen..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-hbs-blue/30"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                  {archivedUsersCount > 0 && (
                    <button
                      onClick={() => setShowArchivedUsers(prev => !prev)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 ${
                        showArchivedUsers
                          ? 'bg-slate-800 border-slate-800 text-white'
                          : 'bg-white hover:bg-slate-100 text-hbs-slate-muted border-slate-200'
                      }`}
                      title="Ehemalige / inaktive Lehrkräfte aus früheren Schuljahren ein- oder ausblenden"
                    >
                      <span>
                        {showArchivedUsers ? `Alle (${users.length})` : `Nur SJ ${getCurrentSchoolYear()} (${activeUsersCount})`}
                      </span>
                    </button>
                  )}

                  {/* Sortier-Umschalter */}
                  <button
                    onClick={() =>
                      setSortUsersBy((prev) =>
                        prev === 'name' ? 'logins' : prev === 'logins' ? 'storage' : 'name'
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 ${
                      sortUsersBy === 'logins'
                        ? 'bg-hbs-blue-soft border-hbs-blue/30 text-hbs-blue-deep'
                        : sortUsersBy === 'storage'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white hover:bg-slate-100 text-hbs-slate-dark border-slate-200'
                    }`}
                    title="Umschalten: Sortierung nach Name, Logins oder Speicherverbrauch"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {sortUsersBy === 'logins'
                        ? 'Nach Logins sortiert'
                        : sortUsersBy === 'storage'
                          ? 'Nach Speicher sortiert'
                          : 'Nach Name sortiert'}
                    </span>
                  </button>

                  <button
                    onClick={handlePrintPinList}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-hbs-slate-dark border border-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all active:scale-95"
                    title="Druckreife PIN-Liste für das Kollegium drucken"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PIN-Liste drucken</span>
                  </button>

                  <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="px-3 py-1.5 rounded-xl bg-hbs-blue hover:bg-hbs-blue-deep text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>+ Kollege anlegen</span>
                  </button>
                </div>
              </div>

              {/* Add New User Form */}
              {showAddForm && (
                <form onSubmit={handleAddUser} className="p-4 bg-white rounded-2xl border border-hbs-blue/30 shadow-sm space-y-3 animate-fadeIn">
                  <span className="text-xs font-black text-hbs-slate-dark block">
                    Neue Lehrkraft anlegen:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <select
                      value={newUserGender}
                      onChange={(e) => setNewUserGender(e.target.value as TeacherGender)}
                      className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                    >
                      <option value="">Anrede: Keine Angabe</option>
                      <option value="f">Frau</option>
                      <option value="m">Herr</option>
                      <option value="d">Divers</option>
                    </select>
                    <input
                      type="text"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Nachname (z. B. Müller)"
                      className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                      required
                    />
                    <input
                      type="text"
                      maxLength={4}
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value)}
                      placeholder="PIN (leer = zufällig)"
                      className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                      className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold"
                    >
                      <option value="teacher">Lehrkraft</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1 rounded-lg text-xs font-bold text-hbs-slate-muted hover:bg-slate-100"
                    >
                      Abbrechen
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1 rounded-xl bg-hbs-blue text-white text-xs font-bold shadow-xs"
                    >
                      Speichern
                    </button>
                  </div>
                </form>
              )}

              {/* Users Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase text-hbs-slate-muted">
                      <th className="p-3">Name</th>
                      <th className="p-3 text-center">Rolle</th>
                      <th className="p-3 text-center">PIN</th>
                      <th className="p-3 text-center">
                        <button
                          onClick={() => setSortUsersBy((prev) => (prev === 'logins' ? 'name' : 'logins'))}
                          className="inline-flex items-center gap-1 hover:text-hbs-blue transition-colors cursor-pointer"
                          title="Klicken zum Sortieren nach Anzahl der Logins"
                        >
                          <span>Logins</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </button>
                      </th>
                      <th className="p-3 text-center">
                        <button
                          onClick={() => setSortUsersBy((prev) => (prev === 'storage' ? 'name' : 'storage'))}
                          className="inline-flex items-center gap-1 hover:text-hbs-blue transition-colors cursor-pointer"
                          title="Klicken zum Sortieren nach Speicherbelegung"
                        >
                          <span>Speicher (R2)</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </button>
                      </th>
                      <th className="p-3 text-right">Aktionen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-hbs-slate-muted">
                          Keine Lehrkräfte gefunden
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => {
                        const isEditing = editingUserId === user.id;
                        const userStats = teacherStatsMap[user.id];
                        const loginEntry = getUserLoginEntry(user.id);
                        const loginCount = loginEntry?.count || 0;
                        const lastLoginLabel = formatShortDateTime(loginEntry?.lastLoginAt);

                        if (isEditing) {
                          return (
                            <tr key={user.id} className="bg-hbs-blue-soft/30">
                              <td className="p-2">
                                <div className="flex items-center gap-1.5">
                                  <select
                                    value={editGender}
                                    onChange={(e) => setEditGender(e.target.value as TeacherGender)}
                                    className="px-1.5 py-1 bg-white border border-slate-300 rounded font-bold text-xs"
                                    title="Anrede / Geschlecht"
                                  >
                                    <option value="">—</option>
                                    <option value="f">Frau</option>
                                    <option value="m">Herr</option>
                                    <option value="d">Divers</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="px-2 py-1 bg-white border border-slate-300 rounded font-bold text-xs w-full"
                                  />
                                </div>
                              </td>
                              <td className="p-2 text-center">
                                <select
                                  value={editRole}
                                  onChange={(e) => setEditRole(e.target.value as any)}
                                  className="px-2 py-1 bg-white border border-slate-300 rounded font-bold text-xs"
                                >
                                  <option value="teacher">Lehrkraft</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="text"
                                  maxLength={4}
                                  value={editPin}
                                  onChange={(e) => setEditPin(e.target.value)}
                                  className="px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-xs text-center w-16"
                                />
                              </td>
                              <td className="p-2 text-center text-slate-400 text-xs">
                                —
                              </td>
                              <td className="p-2 text-center text-slate-400 text-xs">
                                —
                              </td>
                              <td className="p-2 text-right space-x-1">
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-bold"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingUserId(null)}
                                  className="px-2 py-1 bg-slate-200 text-hbs-slate-dark rounded text-xs font-bold"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={user.id} className={`hover:bg-slate-50 transition-colors ${user.active === false ? 'opacity-60 bg-slate-50/60' : ''}`}>
                            <td className="p-3 font-bold text-hbs-slate-dark flex items-center gap-2">
                              <span>{formatTeacherName(user)}</span>
                              {user.active === false && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[9px] font-bold uppercase">
                                  Archiv
                                </span>
                              )}
                              {user.gender === 'd' && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[9px] font-bold">
                                  Divers
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                user.role === 'admin'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {user.role === 'admin' ? 'Admin' : 'Lehrer'}
                              </span>
                            </td>
                            <td className="p-3 text-center font-mono font-bold text-hbs-teal-deep tracking-wider">
                              {user.pin}
                            </td>
                            <td className="p-3 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-black tabular-nums ${
                                    loginCount > 0
                                      ? 'bg-hbs-blue-soft text-hbs-blue-deep border border-hbs-blue/20'
                                      : 'bg-slate-100 text-slate-400'
                                  }`}
                                >
                                  {loginCount} ×
                                </span>
                                {lastLoginLabel && (
                                  <span className="text-[10px] text-hbs-slate-muted mt-0.5 whitespace-nowrap">
                                    {lastLoginLabel}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              {userStats && userStats.filesCount > 0 ? (
                                <div className="inline-flex flex-col items-center">
                                  <span className="font-bold text-slate-800 font-mono text-xs">
                                    {formatFileSize(userStats.totalBytes)}
                                  </span>
                                  <span className="text-[10px] text-hbs-slate-muted">
                                    {userStats.filesCount} {userStats.filesCount === 1 ? 'Datei' : 'Dateien'}
                                    {userStats.sharedFilesCount > 0 && ` (${userStats.sharedFilesCount} geteilt)`}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-300 font-medium">—</span>
                              )}
                            </td>
                            <td className="p-3 text-right space-x-1">
                              <button
                                onClick={() => handleStartEdit(user)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-hbs-slate-muted hover:text-hbs-blue"
                                title="Bearbeiten / PIN ändern"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleInitiateDelete(user)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-hbs-slate-muted hover:text-red-600 transition-colors"
                                title="Lehrkraft entfernen & R2-Speicher bereinigen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: SCHOOL BOARD TEMPLATES */}
          {activeTab === 'templates' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-hbs-slate-dark">
                    Zentrale Standard-Tafelbilder für alle Kollegen
                  </h3>
                  <p className="text-xs text-hbs-slate-muted">
                    Diese Vorlagen stehen dem gesamten Kollegium auf der Digitalen Tafel zur Verfügung.
                  </p>
                </div>
              </div>

              {schoolTemplates.length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-hbs-slate-muted">
                  <LayoutTemplate className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <span className="text-xs font-bold block text-hbs-slate-dark">Noch keine Schulvorlagen gespeichert</span>
                  <span className="text-[11px] text-hbs-slate-muted max-w-sm block mx-auto mt-1">
                    Öffnen Sie die Digitale Tafel, richten Sie die Widgets und den Hintergrund ein und klicken Sie oben auf „Tafelbild speichern“ mit der Option „Als Schulvorlage freigeben“.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {schoolTemplates.map((tmpl) => (
                    <div key={tmpl.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                      <div>
                        {tmpl.thumbnailUrl && (
                          <div className="w-full h-24 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/80 mb-2.5 shadow-2xs">
                            <img src={tmpl.thumbnailUrl} alt={tmpl.title} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <h4 className="text-xs font-black text-hbs-slate-dark truncate">
                            {tmpl.title}
                          </h4>
                          <span className="px-2 py-0.5 rounded-full bg-hbs-teal-deep/10 text-hbs-teal-deep border border-hbs-teal-deep/20 text-[10px] font-black shrink-0">
                            Schulvorlage
                          </span>
                        </div>
                        <p className="text-[11px] text-hbs-slate-muted">
                          {tmpl.screen.widgets.length} Widgets • Hintergrund: {tmpl.screen.backgroundId}
                        </p>
                      </div>

                      <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">
                          Von {tmpl.authorName}
                        </span>
                        <button
                          onClick={() => deleteBoardTemplate(tmpl.id)}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50"
                        >
                          Vorlage löschen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: KOLLEGIUMS-WÜNSCHE & REQUEST MANAGEMENT */}
          {activeTab === 'requests' && (
            <div className="space-y-4">
              {/* Stats Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-slate-400 block">Offen / Neu</span>
                  <span className="text-xl font-black text-slate-800">
                    {requests.filter(r => r.status === 'eingereicht').length}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-amber-600 block">In Prüfung</span>
                  <span className="text-xl font-black text-amber-800">
                    {requests.filter(r => r.status === 'in_pruefung').length}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-cyan-600 block">In Planung</span>
                  <span className="text-xl font-black text-cyan-800">
                    {requests.filter(r => r.status === 'in_planung').length}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-emerald-700 block">Eingebaut & Fertig ✓</span>
                  <span className="text-xl font-black text-emerald-800">
                    {requests.filter(r => r.status === 'umgesetzt').length}
                  </span>
                </div>
              </div>

              {/* Toolbar: Search & Status Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={requestSearch}
                    onChange={(e) => setRequestSearch(e.target.value)}
                    placeholder="Wünsche nach Titel, Text oder Kollege suchen..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                  {requestSearch && (
                    <button 
                      onClick={() => setRequestSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
                  <button
                    onClick={() => setRequestStatusFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      requestStatusFilter === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Alle ({requests.length})
                  </button>
                  <button
                    onClick={() => setRequestStatusFilter('eingereicht')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      requestStatusFilter === 'eingereicht'
                        ? 'bg-slate-700 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Offen
                  </button>
                  <button
                    onClick={() => setRequestStatusFilter('in_pruefung')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      requestStatusFilter === 'in_pruefung'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    In Prüfung
                  </button>
                  <button
                    onClick={() => setRequestStatusFilter('in_planung')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      requestStatusFilter === 'in_planung'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    In Planung
                  </button>
                  <button
                    onClick={() => setRequestStatusFilter('umgesetzt')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      requestStatusFilter === 'umgesetzt'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Eingebaut ✓
                  </button>
                </div>
              </div>

              {/* Request Cards List */}
              {requests.length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-dashed border-slate-200 text-center text-slate-400 text-xs">
                  Noch keine Wünsche oder Anfragen aus dem Kollegium eingereicht.
                </div>
              ) : (
                <div className="space-y-3">
                  {requests
                    .filter((r) => {
                      const matchesStatus = requestStatusFilter === 'all' || r.status === requestStatusFilter;
                      const q = requestSearch.toLowerCase().trim();
                      const matchesSearch = !q || 
                        r.title.toLowerCase().includes(q) || 
                        r.description.toLowerCase().includes(q) || 
                        r.authorName.toLowerCase().includes(q);
                      return matchesStatus && matchesSearch;
                    })
                    .map((req) => {
                      const isEditingComment = editingCommentId === req.id;

                      return (
                        <div
                          key={req.id}
                          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3 transition-all"
                        >
                          {/* Top Row: Meta Badges */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              {/* Category Badge */}
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                {req.category === 'wunsch' ? 'Funktionswunsch' :
                                 req.category === 'app_idee' ? 'App-Idee' :
                                 req.category === 'unterricht' ? 'Unterricht & Didaktik' : 'Problem / Fehler'}
                              </span>

                              {/* Status Badge */}
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                                req.status === 'umgesetzt' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                                req.status === 'in_planung' ? 'bg-cyan-100 text-cyan-800 border-cyan-300' :
                                req.status === 'in_pruefung' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                                req.status === 'geschlossen' ? 'bg-slate-100 text-slate-500 border-slate-200' :
                                'bg-slate-100 text-slate-700 border-slate-200'
                              }`}>
                                {req.status === 'umgesetzt' ? 'Eingebaut & Bereitgestellt ✓' :
                                 req.status === 'in_planung' ? 'In Planung' :
                                 req.status === 'in_pruefung' ? 'In Prüfung' :
                                 req.status === 'geschlossen' ? 'Geschlossen / Abgelehnt' : 'Neu eingereicht'}
                              </span>

                              <span className="text-xs text-slate-400 font-medium">
                                von <strong>{req.authorName}</strong> • {new Date(req.createdAt).toLocaleDateString('de-DE')}
                              </span>
                            </div>

                            {/* Votes Counter */}
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-black shrink-0">
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>{req.votes?.length || 0} {req.votes?.length === 1 ? 'Stimme' : 'Stimmen'}</span>
                            </div>
                          </div>

                          {/* Content */}
                          <div>
                            <h4 className="text-sm sm:text-base font-black text-slate-800">
                              {req.title}
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                              {req.description}
                            </p>
                          </div>

                          {/* Admin Feedback Display */}
                          {req.adminComment && !isEditingComment && (
                            <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-bold">Admin-Rückmeldung an das Kollegium: </span>
                                  <span>{req.adminComment}</span>
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setEditingCommentId(req.id);
                                  setAdminCommentText(req.adminComment || '');
                                }}
                                className="text-[11px] font-bold text-blue-700 hover:underline shrink-0"
                              >
                                Bearbeiten
                              </button>
                            </div>
                          )}

                          {/* Admin Feedback Input Editor */}
                          {isEditingComment && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                              <label className="text-[11px] font-bold text-slate-700 block">
                                Offizielle Rückmeldung / Begründung für das Kollegium hinterlegen:
                              </label>
                              <textarea
                                value={adminCommentText}
                                onChange={(e) => setAdminCommentText(e.target.value)}
                                placeholder="z. B. In Version 2.3.0 eingebaut und freigeschaltet!"
                                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/30 bg-white"
                                rows={2}
                              />
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setAdminCommentText('');
                                  }}
                                  className="px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200"
                                >
                                  Abbrechen
                                </button>
                                <button
                                  onClick={async () => {
                                    await updateFeatureRequestStatus(req.id, req.status, adminCommentText.trim());
                                    setEditingCommentId(null);
                                    setAdminCommentText('');
                                  }}
                                  className="px-3.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs"
                                >
                                  Rückmeldung speichern
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Admin Action Buttons Row */}
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-black uppercase text-slate-400">
                                Status ändern:
                              </span>

                              <button
                                onClick={() => updateFeatureRequestStatus(req.id, 'eingereicht', req.adminComment)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                  req.status === 'eingereicht'
                                    ? 'bg-slate-800 text-white border-slate-800'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                                }`}
                              >
                                Neu / Offen
                              </button>

                              <button
                                onClick={() => updateFeatureRequestStatus(req.id, 'in_pruefung', req.adminComment)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                  req.status === 'in_pruefung'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200'
                                }`}
                              >
                                In Prüfung
                              </button>

                              <button
                                onClick={() => updateFeatureRequestStatus(req.id, 'in_planung', req.adminComment)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                  req.status === 'in_planung'
                                    ? 'bg-cyan-600 text-white border-cyan-600'
                                    : 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border-cyan-200'
                                }`}
                              >
                                In Planung
                              </button>

                              <button
                                onClick={() => updateFeatureRequestStatus(req.id, 'umgesetzt', req.adminComment || 'In Version 2.3.0 eingebaut!')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                  req.status === 'umgesetzt'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-300'
                                }`}
                                title="Wunsch als eingebaut / hinzugefügt markieren"
                              >
                                Eingebaut & Bereitgestellt ✓
                              </button>

                              <button
                                onClick={() => updateFeatureRequestStatus(req.id, 'geschlossen', req.adminComment)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                                  req.status === 'geschlossen'
                                    ? 'bg-slate-600 text-white border-slate-600'
                                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200'
                                }`}
                              >
                                Schließen
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              {!req.adminComment && !isEditingComment && (
                                <button
                                  onClick={() => {
                                    setEditingCommentId(req.id);
                                    setAdminCommentText('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 text-xs font-bold flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>Rückmeldung verfassen</span>
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  if (window.confirm(`Möchten Sie den Eintrag „${req.title}“ wirklich löschen?`)) {
                                    deleteFeatureRequest(req.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                                title="Eintrag löschen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: VERTRETUNGSSTATISTIK SYNC & CLOUD */}
          {activeTab === 'sync' && (
            <div className="space-y-4 max-w-2xl">
              <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-sm font-black text-hbs-slate-dark">
                  <CloudDownload className="w-5 h-5 text-amber-600" />
                  <span>1-Klick-Sync mit der Vertretungsstatistik</span>
                </div>

                <p className="text-xs text-hbs-slate-muted leading-relaxed">
                  Aktive Lehrkräfte des aktuellen Schuljahres (<strong>SJ {getCurrentSchoolYear()}</strong>), Anreden (Frau / Herr / Divers) und 4-stellige PINs werden automatisch in Echtzeit aus der <strong>Vertretungsstatistik</strong> (<code>statistik-91f25 / schools/HBS</code>) synchronisiert. Kolleginnen und Kollegen aus früheren Schuljahren werden im Login-Dropdown automatisch ausgeblendet (Archiv-Status), ohne gespeicherte Vorlagen oder Dateien zu löschen.
                </p>

                {syncResult && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Synchronisation für SJ {syncResult.schoolYear} erfolgreich: {syncResult.added} neu hinzugefügt, {syncResult.updated} aktualisiert. Aktives Kollegium: {syncResult.activeCount} Lehrkräfte ({syncResult.archivedCount} archiviert).
                    </span>
                  </div>
                )}

                {syncError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{syncError}</span>
                  </div>
                )}

                <button
                  onClick={handleSync}
                  disabled={isSyncing}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
                >
                  <RotateCcw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Synchronisiere mit Firebase...' : 'Jetzt mit Vertretungsstatistik abgleichen'}</span>
                </button>
              </div>

              {/* Technical Cloud Details */}
              <div className="p-4 bg-slate-100/60 rounded-2xl border border-slate-200 text-xs text-hbs-slate-muted space-y-2">
                <span className="font-bold text-hbs-slate-dark block">
                  Firebase Cloud-Status:
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div>Projekt-ID: <span className="text-hbs-slate-dark font-bold">{DEFAULT_FIREBASE_CONFIG.projectId}</span></div>
                  <div>Schul-Kürzel: <span className="text-hbs-slate-dark font-bold">{DEFAULT_SCHOOL_ID}</span></div>
                  <div>Auth-Domain: <span className="text-hbs-slate-dark">{DEFAULT_FIREBASE_CONFIG.authDomain}</span></div>
                  <div>Speicherort: <span className="text-hbs-slate-dark font-bold">Cloud Firestore</span></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: APP PASSWÖRTER */}
          {activeTab === 'passwords' && (
            <div className="space-y-5 animate-fadeIn">
              {/* Header Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800">
                      Zentraler Admin- & Lehrerpasswort-Tresor
                    </h3>
                    <p className="text-xs text-slate-500">
                      Alle Passwörter, PINs & Schulleitungscodes zentral einsehen & per Klick kopieren
                    </p>
                  </div>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="App suchen..."
                    value={searchPasswordApp}
                    onChange={(e) => setSearchPasswordApp(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 bg-white"
                  />
                </div>
              </div>

              {/* Password Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ADMIN_CREDENTIALS
                  .filter(c => 
                    c.appName.toLowerCase().includes(searchPasswordApp.toLowerCase()) ||
                    c.shortTitle.toLowerCase().includes(searchPasswordApp.toLowerCase()) ||
                    c.roles.some(r => r.roleName.toLowerCase().includes(searchPasswordApp.toLowerCase()))
                  )
                  .map(cred => (
                    <div 
                      key={cred.id} 
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Title & Link */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 mb-1 inline-block">
                              {cred.category}
                            </span>
                            <h4 className="text-sm font-black text-slate-800">
                              {cred.appName}
                            </h4>
                          </div>

                          {cred.url && cred.url !== '#' && (
                            <a
                              href={cred.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-emerald-700 transition-colors"
                              title="App öffnen"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>

                        {cred.description && (
                          <p className="text-xs text-slate-500 mb-3 line-clamp-2">
                            {cred.description}
                          </p>
                        )}

                        {/* Roles & Passwords */}
                        <div className="space-y-2 mt-2">
                          {cred.roles.map((r, idx) => {
                            const fieldKey = `${cred.id}-${idx}`;
                            const isRevealed = !!visiblePasswords[fieldKey];
                            const isCopied = copiedKey === fieldKey;

                            return (
                              <div 
                                key={idx}
                                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1.5"
                              >
                                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                                  <span>{r.roleName}</span>
                                  <span className="text-[10px] font-mono text-slate-400 uppercase">
                                    {r.type}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                                  <span className="font-mono text-xs font-bold text-slate-800 tracking-wider select-all">
                                    {isRevealed ? r.value : '••••••••••••'}
                                  </span>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => togglePasswordVisibility(fieldKey)}
                                      className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                                      title={isRevealed ? "Verbergen" : "Anzeigen"}
                                    >
                                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleCopyPassword(fieldKey, r.value)}
                                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 ${
                                        isCopied 
                                          ? 'bg-emerald-600 text-white' 
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                      }`}
                                      title="In Zwischenablage kopieren"
                                    >
                                      {isCopied ? (
                                        <>
                                          <Check className="w-3 h-3" />
                                          <span>Kopiert</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          <span>Kopieren</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>

                                {r.note && (
                                  <p className="text-[10px] text-slate-400 italic">
                                    💡 {r.note}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Stand: {cred.lastUpdated}</span>
                        <span className="text-emerald-600 font-semibold">Aktualisierbar via Code</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 6: CLOUDFLARE WEB ANALYTICS & SCHUL-STATISTIK */}
          {activeTab === 'analytics' && (
            <div className="space-y-5 animate-fadeIn">
              {/* Cloudflare Web Analytics Cockpit */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-500/30 shadow-md">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400">
                      <BarChart3 className="w-5 h-5 text-indigo-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-black uppercase tracking-wider text-slate-100">
                          Cloudflare Web Analytics
                        </h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          0 € Free Tier
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        100 % cookie-freie, datenschutzkonforme Reichweitenanalyse für das Kollegium
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border ${
                      cfToken 
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}>
                      <span className={`w-2 h-2 rounded-full ${cfToken ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                      <span>{cfToken ? 'Live aktiv (SPA-Modus)' : 'Token erforderlich'}</span>
                    </span>

                    <a
                      href="https://dash.cloudflare.com/7ab07b5ac6f9ece3f23573e18eb2e5a1/analytics/web-analytics"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 border border-white/20 shadow-2xs active:scale-95"
                    >
                      <span>Cloudflare Dashboard</span>
                      <ExternalLink className="w-3 h-3 text-slate-300" />
                    </a>
                  </div>
                </div>

                {/* Token Configuration Form */}
                <form onSubmit={handleSaveCfToken} className="p-3.5 bg-black/30 rounded-xl border border-white/10 space-y-2.5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-300">
                      Cloudflare Analytics Beacon-Token:
                    </label>
                    <span className="text-[10px] text-slate-400">
                      Erkennt automatisch Routenwechsel (#tafel, #kahoot, #menti, #oncoo, #ablage)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cfToken}
                      onChange={(e) => setCfToken(e.target.value)}
                      placeholder="z. B. 1234567890abcdef1234567890abcdef"
                      className="flex-1 px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-xl text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 shrink-0 ${
                        isTokenSaved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      }`}
                    >
                      {isTokenSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Gespeichert!</span>
                        </>
                      ) : (
                        <span>Aktivieren</span>
                      )}
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-400 pt-1">
                    💡 <strong>Einrichtung in 2 Klicks:</strong> Im Cloudflare Dashboard unter <em>Analytics & Logs &gt; Web Analytics</em> die Website anlegen (z. B. <code>schulapps.vercel.app</code>) und den Token kopieren.
                  </div>
                </form>
              </div>

              {/* DSGVO & Datenschutz-Audit Siegel */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base">🍪</span>
                    <h4 className="text-xs font-black text-slate-800">100 % Cookie-frei</h4>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Verwendet keinerlei Cookies, Web-Storage oder geräteübergreifendes Tracking.
                  </p>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-black text-slate-800">Kein IP-Logging</h4>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Schüler- und Lehrer-IPs werden von Cloudflare sofort verworfen und nicht gespeichert.
                  </p>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-black text-slate-800">Kein Cookie-Banner</h4>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Vollständig befreit von Einwilligungspflichten gemäß DSGVO und § 25 TDDDG.
                  </p>
                </div>
              </div>

              {/* Live Client & Schulnetz-Diagnose */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Live-Client & Schulnetz-Diagnose (Aktuelle Sitzung)
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Client-Diagnose aktiv
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Gerätetyp</span>
                    <span className="font-bold text-slate-800 mt-0.5 flex items-center gap-1.5">
                      {clientEnv.deviceType.includes('Smartboard') ? (
                        <Monitor className="w-3.5 h-3.5 text-indigo-600" />
                      ) : clientEnv.deviceType.includes('iPad') ? (
                        <Tablet className="w-3.5 h-3.5 text-purple-600" />
                      ) : clientEnv.deviceType.includes('Smartphone') ? (
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5 text-slate-600" />
                      )}
                      {clientEnv.deviceType}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Bildschirm</span>
                    <span className="font-bold text-slate-800 font-mono mt-0.5 block">
                      {clientEnv.resolution}
                      <span className="text-[10px] text-slate-400 font-normal ml-1">(@{clientEnv.pixelRatio}x)</span>
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">System & Browser</span>
                    <span className="font-bold text-slate-800 mt-0.5 block truncate">
                      {clientEnv.browser} • {clientEnv.os}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Cloudflare Edge-Ping</span>
                    <span className="font-bold text-emerald-600 font-mono mt-0.5 flex items-center gap-1">
                      <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{edgeLatency !== null ? `${edgeLatency} ms` : 'Messung...'}</span>
                      <span className="text-[10px] text-slate-400 font-normal">(Sehr schnell)</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* KI- & Free-Tier-Kontingent Monitoring (0 €) */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      KI- & Kontingent-Status (0 € Free Tier)
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                    <a
                      href="https://aistudio.google.com/rate-limit"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 inline-flex items-center gap-1"
                    >
                      <span>AI Studio Limits</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <a
                      href="https://console.firebase.google.com/project/terminkalender-7f269/usage"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1"
                    >
                      <span>Firebase Reads/Writes</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <a
                      href="https://vercel.com/schlayer1/appportalhbs/analytics"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 inline-flex items-center gap-1"
                    >
                      <span>Vercel Usage</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">KI-Anfragen (Gerät)</span>
                    <span className="font-black text-slate-800 font-mono mt-0.5 block">
                      {aiDiag.totalRequests}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">429 Rate-Limits</span>
                    <span className={`font-black font-mono mt-0.5 block ${aiDiag.rateLimitHits > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {aiDiag.rateLimitHits} ({aiDiag.retriesSucceeded} per Retry gerettet)
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Key-Pool Größe</span>
                    <span className="font-black text-slate-800 font-mono mt-0.5 block">
                      {aiDiag.lastKeyPoolSize > 0 ? `${aiDiag.lastKeyPoolSize} Key(s)` : 'Noch nicht getestet'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Letztes Modell</span>
                    <span className="font-bold text-slate-800 font-mono mt-0.5 block truncate">
                      {aiDiag.lastModelUsed || '—'}
                    </span>
                  </div>
                </div>
                {aiDiag.lastErrorMsg && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Letzter KI-Hinweis: {aiDiag.lastErrorMsg}
                  </p>
                )}
              </div>

              {/* Geräte- & nutzerübergreifende KPI-Übersicht */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-hbs-slate-muted">
                      Echte Logins
                    </span>
                    <LogIn className="w-4 h-4 text-hbs-blue shrink-0" />
                  </div>
                  <div className="text-2xl font-black text-hbs-slate-dark tabular-nums">
                    {(portalAnalytics.totalLogins || 0).toLocaleString('de-DE')}
                  </div>
                  <p className="text-[10px] text-hbs-slate-muted mt-0.5 truncate">
                    Kollegium: {portalAnalytics.teacherLogins || 0} • Admin: {portalAnalytics.adminLogins || 0} • Gast: {portalAnalytics.guestLogins || 0}
                  </p>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-hbs-slate-muted">
                      Tool-Starts (Cloud)
                    </span>
                    <Sparkles className="w-4 h-4 text-hbs-teal shrink-0" />
                  </div>
                  <div className="text-2xl font-black text-hbs-slate-dark tabular-nums">
                    {(portalAnalytics.totalToolLaunches || 0).toLocaleString('de-DE')}
                  </div>
                  <p className="text-[10px] text-hbs-slate-muted mt-0.5 truncate">
                    {aggregatedTools.length} {aggregatedTools.length === 1 ? 'Tool' : 'Tools'} geräteübergreifend erfasst
                  </p>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-hbs-slate-muted">
                      Aktivste Lehrkraft
                    </span>
                    <Trophy className="w-4 h-4 text-hbs-amber shrink-0" />
                  </div>
                  <div className="text-sm font-black text-hbs-slate-dark truncate mt-1">
                    {topActiveColleague ? topActiveColleague.displayName : '—'}
                  </div>
                  <p className="text-[10px] text-hbs-slate-muted mt-1 truncate tabular-nums">
                    {topActiveColleague
                      ? `${topActiveColleague.loginCount} Logins • ${topActiveColleague.totalStarts} Starts`
                      : 'Noch keine Aktivität'}
                  </p>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-hbs-slate-muted">
                      Top-Werkzeug
                    </span>
                    <BarChart3 className="w-4 h-4 text-hbs-blue-deep shrink-0" />
                  </div>
                  <div className="text-sm font-black text-hbs-slate-dark truncate mt-1">
                    {aggregatedTools[0] ? aggregatedTools[0].title : '—'}
                  </div>
                  <p className="text-[10px] text-hbs-slate-muted mt-1 truncate tabular-nums">
                    {aggregatedTools[0]
                      ? `${aggregatedTools[0].count.toLocaleString('de-DE')} × gestartet`
                      : 'Noch keine Tool-Starts'}
                  </p>
                </div>
              </div>

              {/* Schulinterne Tool-Nutzung (Geräte- & nutzerübergreifendes Ranking) */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-hbs-amber shrink-0" />
                    <div>
                      <h4 className="text-xs font-black text-hbs-slate-dark uppercase tracking-wider">
                        Meistgenutzte Tools (Geräte- & nutzerübergreifend)
                      </h4>
                      <p className="text-[11px] text-hbs-slate-muted">
                        Live-Auswertung aus Firebase Firestore inkl. Top-Nutzer je Werkzeug
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-hbs-blue-soft text-hbs-blue-deep border border-hbs-blue/20 tabular-nums">
                      {(portalAnalytics.totalToolLaunches || 0).toLocaleString('de-DE')}{' '}
                      {portalAnalytics.totalToolLaunches === 1 ? 'Start' : 'Starts'}
                    </span>
                    {((portalAnalytics.totalToolLaunches || 0) > 0 || (portalAnalytics.totalLogins || 0) > 0) && (
                      <button
                        type="button"
                        onClick={handleResetAppMetrics}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        Statistik zurücksetzen
                      </button>
                    )}
                  </div>
                </div>

                {aggregatedTools.length === 0 ? (
                  <div className="p-6 text-center text-xs text-hbs-slate-muted bg-slate-50 rounded-xl border border-slate-100">
                    Noch keine Tool-Starts erfasst. Sobald Lehrkräfte Werkzeuge im Portal öffnen, erscheint hier automatisch das geräteübergreifende Ranking mit Nutzerzuordnung.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {aggregatedTools.map((tool, index) => {
                      const totalLaunches = Math.max(1, portalAnalytics.totalToolLaunches || tool.count);
                      const percent = Math.min(100, Math.round((tool.count / totalLaunches) * 100));
                      const maxToolCount = Math.max(1, aggregatedTools[0]?.count || 1);
                      const barWidth = Math.max(4, Math.round((tool.count / maxToolCount) * 100));
                      const realTopUsers = tool.topUsers.filter((u) => u.userId !== 'legacy_local');
                      const legacyTop = tool.topUsers.find((u) => u.userId === 'legacy_local');
                      const lastUsedLabel = formatShortDateTime(tool.lastUsedAt);

                      return (
                        <div key={tool.toolId} className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/70 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-5 h-5 rounded-md bg-white border border-slate-200 text-[10px] font-black text-hbs-slate-dark flex items-center justify-center shrink-0 tabular-nums">
                                {index + 1}
                              </span>
                              <span className="font-black text-hbs-slate-dark truncate">
                                {tool.title}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-hbs-slate-muted shrink-0">
                                {tool.categoryLabel}
                              </span>
                            </div>

                            <div className="flex items-center gap-2.5 font-mono shrink-0">
                              {lastUsedLabel && (
                                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-sans text-hbs-slate-muted">
                                  <Clock className="w-3 h-3" />
                                  {lastUsedLabel}
                                </span>
                              )}
                              <span className="font-black text-hbs-blue-deep tabular-nums">
                                {tool.count.toLocaleString('de-DE')} ×
                              </span>
                              <span className="text-[10px] text-hbs-slate-muted font-bold w-9 text-right tabular-nums">
                                {percent}%
                              </span>
                            </div>
                          </div>

                          <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-hbs-blue to-hbs-teal rounded-full transition-all duration-500"
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>

                          {(realTopUsers.length > 0 || legacyTop) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-hbs-slate-muted">
                              <span className="font-bold text-hbs-slate">Genutzt von:</span>
                              {realTopUsers.slice(0, 5).map((u) => (
                                <span
                                  key={u.userId}
                                  className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-hbs-slate-dark font-semibold text-[10px] tabular-nums"
                                >
                                  {u.userName} ({u.count}×)
                                </span>
                              ))}
                              {realTopUsers.length > 5 && (
                                <span className="text-[10px] font-bold text-hbs-slate-muted">
                                  +{realTopUsers.length - 5} weitere
                                </span>
                              )}
                              {legacyTop && (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-medium text-[10px] tabular-nums">
                                  Altdaten-Import ({legacyTop.count}×)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Wer nutzt welche Tools am meisten? (Kollegiums-Matrix) */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-hbs-blue shrink-0" />
                    <div>
                      <h4 className="text-xs font-black text-hbs-slate-dark uppercase tracking-wider">
                        Wer nutzt welche Tools am meisten?
                      </h4>
                      <p className="text-[11px] text-hbs-slate-muted">
                        Kollegiums-Übersicht mit Login-Anzahl und den persönlich bevorzugten Werkzeugen
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-52">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={analyticsUserSearch}
                        onChange={(e) => setAnalyticsUserSearch(e.target.value)}
                        placeholder="Kollege oder Tool..."
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-hbs-blue/20"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setAnalyticsUserSort((prev) =>
                          prev === 'starts' ? 'logins' : prev === 'logins' ? 'name' : 'starts'
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-hbs-slate-dark flex items-center gap-1.5 transition-colors shrink-0"
                      title="Sortierung wechseln"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {analyticsUserSort === 'starts'
                          ? 'Nach Tool-Starts'
                          : analyticsUserSort === 'logins'
                            ? 'Nach Logins'
                            : 'Nach Name'}
                      </span>
                    </button>
                  </div>
                </div>

                {filteredColleagueAnalyticsRows.length === 0 ? (
                  <div className="p-6 text-center text-xs text-hbs-slate-muted bg-slate-50 rounded-xl border border-slate-100">
                    Keine passenden Kolleginnen oder Kollegen gefunden.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {filteredColleagueAnalyticsRows.map((row) => {
                      const isExpanded = !!expandedAnalyticsUsers[row.userId];
                      const visibleTools = isExpanded ? row.toolsSorted : row.toolsSorted.slice(0, 4);
                      const lastLoginLabel = formatShortDateTime(row.lastLoginAt);

                      return (
                        <div
                          key={row.userId}
                          className={`p-3 bg-white hover:bg-slate-50/70 transition-colors ${row.isLegacy ? 'bg-slate-50/80' : ''}`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="text-xs font-black text-hbs-slate-dark">
                                {row.displayName}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  row.isLegacy
                                    ? 'bg-slate-200 text-slate-700'
                                    : row.roleLabel.includes('Admin')
                                      ? 'bg-amber-100 text-amber-800'
                                      : row.roleLabel === 'Smartboard'
                                        ? 'bg-teal-50 text-hbs-teal-deep border border-teal-200'
                                        : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.roleLabel}
                              </span>
                              {row.isArchived && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[9px] font-bold uppercase">
                                  Archiv
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] shrink-0">
                              {!row.isLegacy && row.userId !== 'guest' && (
                                <span className="px-2 py-0.5 rounded-full bg-hbs-blue-soft text-hbs-blue-deep font-bold border border-hbs-blue/20 tabular-nums">
                                  {row.loginCount} {row.loginCount === 1 ? 'Login' : 'Logins'}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full bg-hbs-teal-light text-hbs-teal-deep font-bold border border-hbs-teal/20 tabular-nums">
                                {row.totalStarts} Tool-{row.totalStarts === 1 ? 'Start' : 'Starts'}
                              </span>
                              {lastLoginLabel && (
                                <span className="text-[10px] text-hbs-slate-muted">
                                  Letzter Login: {lastLoginLabel}
                                </span>
                              )}
                            </div>
                          </div>

                          {row.toolsSorted.length > 0 ? (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {visibleTools.map((t, idx) => (
                                <span
                                  key={t.toolId}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border tabular-nums ${
                                    idx === 0
                                      ? 'bg-amber-50 text-hbs-amber-dark border-amber-200'
                                      : 'bg-slate-50 text-hbs-slate border-slate-200'
                                  }`}
                                >
                                  {t.title} · {t.count}×
                                </span>
                              ))}
                              {row.toolsSorted.length > 4 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedAnalyticsUsers((prev) => ({
                                      ...prev,
                                      [row.userId]: !prev[row.userId],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold text-hbs-blue hover:bg-hbs-blue-soft transition-colors"
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronUp className="w-3 h-3" />
                                      <span>Weniger</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-3 h-3" />
                                      <span>+{row.toolsSorted.length - 4} weitere</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          ) : (
                            <p className="mt-1.5 text-[10px] text-slate-400">
                              Noch keine Tool-Starts erfasst
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* 1-KLICK-DEPROVISIONIERUNG & SPEICHERBEREINIGUNG MODAL */}
      {deprovisionTarget && (
        <div className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Lehrkraft entfernen & Speicher bereinigen
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sicherheitsabfrage zur 1-Klick-Deprovisionierung
                  </p>
                </div>
              </div>
              <button
                onClick={() => !isDeprovisioning && setDeprovisionTarget(null)}
                disabled={isDeprovisioning}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Benutzer-Info */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">
                  Zu entfernende Lehrkraft
                </span>
                <span className="text-sm font-black text-slate-800">
                  {deprovisionTarget.user.name}
                </span>
              </div>
              <div className="text-right">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-200 text-slate-700">
                  {deprovisionTarget.user.role === 'admin' ? 'Administrator' : 'Lehrkraft'}
                </span>
                <span className="text-xs font-mono font-bold text-slate-500 block mt-0.5">
                  PIN: {deprovisionTarget.user.pin}
                </span>
              </div>
            </div>

            {/* Speicher-Analyse */}
            {deprovisionTarget.stats.filesCount > 0 ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-amber-600" />
                      Belegter Speicherplatz in Cloudflare R2
                    </span>
                    <span className="text-xs font-mono font-black text-amber-800 px-2 py-0.5 rounded-md bg-amber-200/60">
                      {formatFileSize(deprovisionTarget.stats.totalBytes)}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-amber-950/80">
                    <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/60">
                      <span className="font-bold block text-slate-700">🔒 Mein Speicher (privat)</span>
                      <span>{deprovisionTarget.stats.privateFilesCount} Datei(en) in {deprovisionTarget.stats.foldersCount} Ordner(n)</span>
                      <span className="block font-mono text-[10px] text-rose-600 font-bold mt-0.5">
                        {formatFileSize(deprovisionTarget.stats.privateBytes)} • wird gelöscht
                      </span>
                    </div>
                    <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/60">
                      <span className="font-bold block text-slate-700">🤝 Kollegiums-Austausch</span>
                      <span>{deprovisionTarget.stats.sharedFilesCount} Datei(en) in Fachschaften</span>
                      <span className="block font-mono text-[10px] text-emerald-600 font-bold mt-0.5">
                        {formatFileSize(deprovisionTarget.stats.sharedBytes)} • geteilt
                      </span>
                    </div>
                  </div>
                </div>

                {/* Option: Austauschmaterialien erhalten */}
                {deprovisionTarget.stats.sharedFilesCount > 0 && (
                  <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                    <input
                      type="checkbox"
                      checked={keepSharedMaterials}
                      onChange={(e) => setKeepSharedMaterials(e.target.checked)}
                      disabled={isDeprovisioning}
                      className="mt-1 w-4 h-4 text-hbs-blue rounded border-slate-300 focus:ring-hbs-blue"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Fachschafts-Materialien im Austausch erhalten (Empfohlen)
                      </span>
                      <span className="text-[11px] text-slate-500 block mt-0.5 leading-snug">
                        Geteilte Dateien bleiben für das Kollegium nutzbar und werden auf „Fachschaft (Ehemalige Lehrkraft)“ übertragen. Nur private Dateien werden gelöscht.
                      </span>
                    </div>
                  </label>
                )}

                <div className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-100 flex items-start gap-2 text-[11px] text-rose-700">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    {keepSharedMaterials && deprovisionTarget.stats.sharedFilesCount > 0
                      ? `Alle ${deprovisionTarget.stats.privateFilesCount} privaten Dateien (${formatFileSize(deprovisionTarget.stats.privateBytes)}) werden unwiderruflich aus Cloudflare R2 und Firestore gelöscht.`
                      : `Alle ${deprovisionTarget.stats.filesCount} Dateien (${formatFileSize(deprovisionTarget.stats.totalBytes)}) werden unwiderruflich aus Cloudflare R2 und Firestore gelöscht.`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Diese Lehrkraft hat keine Dateien im Cloudflare R2 Speicher abgelegt. Es werden lediglich das Portal-Konto und die 4-stellige PIN entfernt.
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeprovisionTarget(null)}
                disabled={isDeprovisioning}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleConfirmDeprovision}
                disabled={isDeprovisioning}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
              >
                {isDeprovisioning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Bereinige Speicher & entferne...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Endgültig entfernen & freigeben</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
