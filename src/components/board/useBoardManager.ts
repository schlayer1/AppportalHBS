import { useState, useEffect, useCallback } from 'react';
import { BoardScreen, BoardWidgetInstance, BoardWidgetType, BoardBackgroundId } from './types';

const STORAGE_KEY = 'hbs_board_deck_v1';

const DEFAULT_SCREEN: BoardScreen = {
  id: 'screen-1',
  title: 'Tafel 1',
  backgroundId: 'chalkboard',
  drawings: [],
  widgets: [
    {
      id: 'init-clock',
      type: 'clock',
      title: 'Unterrichtsuhr',
      x: 32,
      y: 32,
      width: 320,
      height: 180,
      zIndex: 10
    },
    {
      id: 'init-timer',
      type: 'timer',
      title: 'Countdown-Timer',
      x: 380,
      y: 32,
      width: 340,
      height: 380,
      zIndex: 11
    }
  ]
};

// Defensive sanitizer ensuring no corrupted localStorage state can crash board widgets
const sanitizeScreens = (parsed: any): BoardScreen[] => {
  if (!Array.isArray(parsed) || parsed.length === 0) return [DEFAULT_SCREEN];
  const validScreens: BoardScreen[] = parsed
    .filter((s: any) => s && typeof s === 'object')
    .map((s: any, idx: number) => ({
      id: String(s.id || `screen-${idx + 1}`),
      title: String(s.title || `Tafel ${idx + 1}`),
      backgroundId: (s.backgroundId || 'chalkboard') as BoardBackgroundId,
      drawings: Array.isArray(s.drawings) ? s.drawings : [],
      widgets: Array.isArray(s.widgets)
        ? (s.widgets as any[])
            .filter((w) => w && typeof w === 'object' && typeof w.type === 'string')
            .map((w, widx) => ({
              id: String(w.id || `w-${w.type}-${widx}`),
              type: w.type as BoardWidgetType,
              title: String(w.title || 'Widget'),
              x: typeof w.x === 'number' && !isNaN(w.x) ? Math.max(0, w.x) : 40,
              y: typeof w.y === 'number' && !isNaN(w.y) ? Math.max(0, w.y) : 60,
              width: typeof w.width === 'number' && !isNaN(w.width) && w.width >= 100 ? w.width : 320,
              height: typeof w.height === 'number' && !isNaN(w.height) && w.height >= 80 ? w.height : 260,
              zIndex: typeof w.zIndex === 'number' && !isNaN(w.zIndex) ? w.zIndex : 10,
              isMinimized: Boolean(w.isMinimized),
              data: w.data && typeof w.data === 'object' ? w.data : {}
            }))
        : []
    }));
  return validScreens.length > 0 ? validScreens : [DEFAULT_SCREEN];
};

export const useBoardManager = () => {
  const [screens, setScreens] = useState<BoardScreen[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return sanitizeScreens(parsed);
      }
    } catch (e) {
      console.warn('Fehler beim Laden des Board-Status:', e);
    }
    return [DEFAULT_SCREEN];
  });

  const [activeScreenIndex, setActiveScreenIndex] = useState<number>(0);

  // Undo / Redo History Stacks
  const [pastScreens, setPastScreens] = useState<BoardScreen[][]>([]);
  const [futureScreens, setFutureScreens] = useState<BoardScreen[][]>([]);

  // Automatically keep activeScreenIndex valid if screens count changes
  useEffect(() => {
    if (activeScreenIndex >= screens.length) {
      setActiveScreenIndex(Math.max(0, screens.length - 1));
    }
  }, [screens.length, activeScreenIndex]);

  // Record an undoable snapshot before a mutation
  const recordSnapshot = useCallback(() => {
    setPastScreens((prev) => [...prev.slice(-29), JSON.parse(JSON.stringify(screens))]);
    setFutureScreens([]);
  }, [screens]);

  // Undo action
  const undo = useCallback(() => {
    setPastScreens((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const newPast = [...prevPast];
      const previousState = newPast.pop()!;
      setFutureScreens((prevFuture) => [JSON.parse(JSON.stringify(screens)), ...prevFuture]);
      setScreens(previousState);
      if (previousState.length <= activeScreenIndex) {
        setActiveScreenIndex(Math.max(0, previousState.length - 1));
      }
      return newPast;
    });
  }, [screens, activeScreenIndex]);

  // Redo action
  const redo = useCallback(() => {
    setFutureScreens((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const newFuture = [...prevFuture];
      const nextState = newFuture.shift()!;
      setPastScreens((prevPast) => [...prevPast.slice(-29), JSON.parse(JSON.stringify(screens))]);
      setScreens(nextState);
      if (nextState.length <= activeScreenIndex) {
        setActiveScreenIndex(Math.max(0, nextState.length - 1));
      }
      return newFuture;
    });
  }, [screens, activeScreenIndex]);

  const canUndo = pastScreens.length > 0;
  const canRedo = futureScreens.length > 0;

  // Autosave to localStorage on changes with QuotaExceeded fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(screens));
    } catch (e: any) {
      if (e?.name === 'QuotaExceededError' || e?.code === 22) {
        console.warn('LocalStorage Quota überschritten, bereinige temporäre Pfade...');
        try {
          const compact = screens.map(s => ({
            ...s,
            widgets: s.widgets.map(w => w.type === 'draw' ? { ...w, data: { paths: [] } } : w)
          }));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
        } catch {}
      } else {
        console.warn('Fehler beim Speichern des Board-Status:', e);
      }
    }
  }, [screens]);

  const activeScreen = screens[activeScreenIndex] || screens[0] || DEFAULT_SCREEN;

  const getMaxZIndex = useCallback(() => {
    if (!activeScreen.widgets || activeScreen.widgets.length === 0) return 10;
    return Math.max(...activeScreen.widgets.map((w) => w.zIndex || 10), 10);
  }, [activeScreen.widgets]);

  const addWidget = useCallback((type: BoardWidgetType, title?: string, data?: Record<string, any>) => {
    // If curtain is requested and already active, toggle it off
    if (type === 'curtain') {
      const existingCurtain = activeScreen.widgets.find((w) => w.type === 'curtain');
      if (existingCurtain) {
        setScreens((prev) =>
          prev.map((scr, idx) => {
            if (idx !== activeScreenIndex) return scr;
            return {
              ...scr,
              widgets: scr.widgets.filter((w) => w.id !== existingCurtain.id)
            };
          })
        );
        return;
      }
    }

    const newZ = getMaxZIndex() + 1;
    const offset = (activeScreen.widgets.length % 6) * 35;
    
    // Sensible default sizes based on type
    let w = 320;
    let h = 260;
    let defaultTitle = title || 'Widget';

    if (type === 'clock') {
      w = 320;
      h = 220;
      defaultTitle = 'Unterrichtsuhr';
    } else if (type === 'timer') {
      w = 340;
      h = 380;
      defaultTitle = 'Countdown-Timer';
    } else if (type === 'visual-timer') {
      w = 320;
      h = 360;
      defaultTitle = 'Visueller Timer';
    } else if (type === 'stopwatch') {
      w = 320;
      h = 280;
      defaultTitle = 'Stoppuhr';
    } else if (type === 'calendar') {
      w = 340;
      h = 320;
      defaultTitle = 'Schulkalender';
    } else if (type === 'event-countdown') {
      w = 300;
      h = 260;
      defaultTitle = 'Event-Countdown';
    } else if (type === 'timetable') {
      w = 360;
      h = 380;
      defaultTitle = 'Stundenplan';
    } else if (type === 'traffic-light') {
      w = 200;
      h = 340;
      defaultTitle = 'Ampel';
    } else if (type === 'work-symbols') {
      w = 320;
      h = 280;
      defaultTitle = 'Arbeitsphasen';
    } else if (type === 'sound-level') {
      w = 340;
      h = 280;
      defaultTitle = 'Lärmampel';
    } else if (type === 'random-picker') {
      w = 340;
      h = 300;
      defaultTitle = 'Zufallsauswahl';
    } else if (type === 'group-maker') {
      w = 360;
      h = 360;
      defaultTitle = 'Gruppengenerator';
    } else if (type === 'dice') {
      w = 280;
      h = 260;
      defaultTitle = 'Würfel';
    } else if (type === 'text') {
      w = 360;
      h = 320;
      defaultTitle = 'Tafeltext';
    } else if (type === 'draw') {
      w = 380;
      h = 340;
      defaultTitle = 'Zeichnen';
    } else if (type === 'qr-code') {
      w = 260;
      h = 300;
      defaultTitle = 'QR-Code';
    } else if (type === 'image') {
      w = 340;
      h = 280;
      defaultTitle = 'Tafelbild';
    } else if (type === 'stickers') {
      w = 260;
      h = 260;
      defaultTitle = 'Sticker';
    } else if (type === 'scoreboard') {
      w = 340;
      h = 280;
      defaultTitle = 'Punktestand';
    } else if (type === 'webcam') {
      w = 380;
      h = 320;
      defaultTitle = 'Kamera / Visualizer';
    } else if (type === 'video') {
      w = 440;
      h = 330;
      defaultTitle = 'Video & YouTube-Suche';
    } else if (type === 'fokus-video') {
      w = 560;
      h = 430;
      defaultTitle = 'Fokus-Video';
    } else if (type === 'embed') {
      w = 420;
      h = 360;
      defaultTitle = 'Web-Tool';
    } else if (type === 'pdf') {
      w = 400;
      h = 360;
      defaultTitle = 'PDF-Dokument';
    } else if (type === 'hyperlink') {
      w = 520;
      h = 420;
      defaultTitle = 'Live-Weblink & Voransicht';
    } else if (type === 'poll') {
      w = 340;
      h = 320;
      defaultTitle = 'Abstimmung';
    } else if (type === 'curtain') {
      w = 420;
      h = 320;
      defaultTitle = 'Tafel-Vorhang / Spotlight';
    }

    // Ensure positive coordinates even on narrow mobile viewports
    const safeMaxX = typeof window !== 'undefined' ? Math.max(20, window.innerWidth - w - 20) : 60;
    const safeMaxY = typeof window !== 'undefined' ? Math.max(70, window.innerHeight - h - 100) : 80;

    recordSnapshot();
    const newWidget: BoardWidgetInstance = {
      id: `w-${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      title: defaultTitle,
      x: Math.max(20, Math.min(40 + offset, safeMaxX)),
      y: Math.max(70, Math.min(80 + offset, safeMaxY)),
      width: w,
      height: h,
      zIndex: newZ,
      data
    };

    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: [...scr.widgets, newWidget]
        };
      });
    });
  }, [activeScreenIndex, activeScreen.widgets, getMaxZIndex, recordSnapshot]);

  const removeWidget = useCallback((id: string) => {
    recordSnapshot();
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.filter((w) => w.id !== id)
        };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  const updateWidgetPosition = useCallback((id: string, x: number, y: number) => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.map((w) => (w.id === id ? { ...w, x, y } : w))
        };
      });
    });
  }, [activeScreenIndex]);

  const updateWidgetSize = useCallback((id: string, width: number, height: number) => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.map((w) => (w.id === id ? { ...w, width, height } : w))
        };
      });
    });
  }, [activeScreenIndex]);

  const updateWidgetData = useCallback((id: string, data: Record<string, any>) => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.map((w) => (w.id === id ? { ...w, data: { ...w.data, ...data } } : w))
        };
      });
    });
  }, [activeScreenIndex]);

  const toggleMinimize = useCallback((id: string) => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.map((w) => (w.id === id ? { ...w, isMinimized: !w.isMinimized } : w))
        };
      });
    });
  }, [activeScreenIndex]);

  const bringToFront = useCallback((id: string) => {
    const newZ = getMaxZIndex() + 1;
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          widgets: scr.widgets.map((w) => (w.id === id ? { ...w, zIndex: newZ } : w))
        };
      });
    });
  }, [activeScreenIndex, getMaxZIndex]);

  const setBackground = useCallback((backgroundId: BoardBackgroundId) => {
    recordSnapshot();
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          backgroundId
        };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  const addScreen = useCallback(() => {
    recordSnapshot();
    const newScreenNumber = screens.length + 1;
    const newScreen: BoardScreen = {
      id: `screen-${Date.now()}`,
      title: `Tafel ${newScreenNumber}`,
      backgroundId: activeScreen.backgroundId,
      widgets: []
    };
    setScreens((prev) => [...prev, newScreen]);
    setActiveScreenIndex(screens.length);
  }, [screens.length, activeScreen.backgroundId, recordSnapshot]);

  const switchScreen = useCallback((index: number) => {
    if (index >= 0 && index < screens.length) {
      setActiveScreenIndex(index);
    }
  }, [screens.length]);

  const deleteScreen = useCallback((index: number) => {
    if (screens.length <= 1) return; // Keep at least one screen
    recordSnapshot();
    setScreens((prev) => prev.filter((_, i) => i !== index));
    setActiveScreenIndex((prev) => Math.max(0, prev - 1));
  }, [screens.length, recordSnapshot]);

  const clearCurrentScreen = useCallback(() => {
    recordSnapshot();
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return { ...scr, widgets: [] };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  const loadPreset = useCallback((presetType: 'begruessung' | 'stillarbeit' | 'gruppenarbeit' | 'test') => {
    recordSnapshot();
    const timestamp = Date.now();
    let newWidgets: BoardWidgetInstance[] = [];

    if (presetType === 'begruessung') {
      newWidgets = [
        { id: `w-clock-${timestamp}`, type: 'clock', title: 'Unterrichtsuhr', x: 40, y: 40, width: 320, height: 220, zIndex: 10 },
        { id: `w-timetable-${timestamp}`, type: 'timetable', title: 'Stundenplan', x: 380, y: 40, width: 360, height: 380, zIndex: 11 },
        { id: `w-text-${timestamp}`, type: 'text', title: 'Stundenziel & Aufgaben', x: 760, y: 40, width: 360, height: 320, zIndex: 12 }
      ];
    } else if (presetType === 'stillarbeit') {
      newWidgets = [
        { id: `w-visual-timer-${timestamp}`, type: 'visual-timer', title: 'Kuchen-Timer', x: 60, y: 60, width: 320, height: 360, zIndex: 10 },
        { id: `w-work-symbols-${timestamp}`, type: 'work-symbols', title: 'Stillarbeit', x: 400, y: 60, width: 320, height: 280, zIndex: 11 },
        { id: `w-sound-level-${timestamp}`, type: 'sound-level', title: 'Lärmampel', x: 740, y: 60, width: 340, height: 280, zIndex: 12 }
      ];
    } else if (presetType === 'gruppenarbeit') {
      newWidgets = [
        { id: `w-timer-${timestamp}`, type: 'timer', title: 'Arbeitszeit', x: 60, y: 60, width: 340, height: 380, zIndex: 10 },
        { id: `w-group-maker-${timestamp}`, type: 'group-maker', title: 'Gruppen-Einteilung', x: 420, y: 60, width: 360, height: 360, zIndex: 11 },
        { id: `w-work-symbols-${timestamp}`, type: 'work-symbols', title: 'Gruppenarbeit', x: 800, y: 60, width: 320, height: 280, zIndex: 12 }
      ];
    } else if (presetType === 'test') {
      newWidgets = [
        { id: `w-clock-${timestamp}`, type: 'clock', title: 'Offizielle Prüfungszeit', x: 80, y: 60, width: 320, height: 220, zIndex: 10 },
        { id: `w-timer-${timestamp}`, type: 'timer', title: 'Restzeit Klassenarbeit', x: 420, y: 60, width: 340, height: 380, zIndex: 11 },
        { id: `w-traffic-light-${timestamp}`, type: 'traffic-light', title: 'Prüfungsphase', x: 780, y: 60, width: 200, height: 340, zIndex: 12 }
      ];
    }

    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return { ...scr, widgets: newWidgets };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  const loadCustomScreen = useCallback((screenToLoad: BoardScreen) => {
    recordSnapshot();
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          title: screenToLoad.title || scr.title,
          backgroundId: screenToLoad.backgroundId || scr.backgroundId,
          drawings: screenToLoad.drawings || [],
          widgets: screenToLoad.widgets.map((w, i) => ({
            ...w,
            id: `w-${w.type}-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`
          }))
        };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  // Native Full-Blackboard Drawing Layer Actions
  const addDrawingStroke = useCallback((stroke: any) => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        const currentDrawings = scr.drawings || [];
        return {
          ...scr,
          drawings: [...currentDrawings, stroke]
        };
      });
    });
  }, [activeScreenIndex]);

  const clearDrawings = useCallback(() => {
    recordSnapshot();
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        return {
          ...scr,
          drawings: []
        };
      });
    });
  }, [activeScreenIndex, recordSnapshot]);

  const undoDrawingStroke = useCallback(() => {
    setScreens((prev) => {
      return prev.map((scr, idx) => {
        if (idx !== activeScreenIndex) return scr;
        const currentDrawings = scr.drawings || [];
        if (currentDrawings.length === 0) return scr;
        return {
          ...scr,
          drawings: currentDrawings.slice(0, -1)
        };
      });
    });
  }, [activeScreenIndex]);

  return {
    screens,
    activeScreen,
    activeScreenIndex,
    addWidget,
    removeWidget,
    updateWidgetPosition,
    updateWidgetSize,
    updateWidgetData,
    toggleMinimize,
    bringToFront,
    setBackground,
    addScreen,
    switchScreen,
    deleteScreen,
    clearCurrentScreen,
    loadPreset,
    loadCustomScreen,
    addDrawingStroke,
    clearDrawings,
    undoDrawingStroke,
    recordSnapshot,
    undo,
    redo,
    canUndo,
    canRedo
  };
};
