import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Project } from './types';
import { createProject, migrateProject } from './defaults';

const STORAGE_KEY = 'elm-studio:project:v1';
const HISTORY_LIMIT = 80;

export type SaveState = 'saved' | 'dirty';

interface EditorApi {
  project: Project;
  saveState: SaveState;
  canUndo: boolean;
  canRedo: boolean;
  /** Mutate a draft copy of the project. */
  update: (recipe: (draft: Project) => void, coalesceKey?: string) => void;
  replace: (project: Project) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  lastSavedAt: number | null;
}

const EditorContext = createContext<EditorApi | null>(null);

function loadInitial(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createProject();
    return migrateProject(JSON.parse(raw));
  } catch {
    return createProject();
  }
}

function clone(project: Project): Project {
  return structuredClone(project);
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const [project, setProject] = useState<Project>(loadInitial);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const past = useRef<Project[]>([]);
  const future = useRef<Project[]>([]);
  const coalesce = useRef<{ key: string; at: number } | null>(null);
  const [, forceRender] = useState(0);

  useEffect(() => {
    setSaveState('dirty');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
        setSaveState('saved');
        setLastSavedAt(Date.now());
      } catch {
        /* storage full / disabled — the project still lives in memory */
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [project]);

  const update = useCallback((recipe: (draft: Project) => void, coalesceKey?: string) => {
    setProject((current) => {
      const next = clone(current);
      recipe(next);
      const now = Date.now();
      const withinWindow =
        coalesceKey !== undefined &&
        coalesce.current?.key === coalesceKey &&
        now - coalesce.current.at < 900;
      if (!withinWindow) {
        past.current = [...past.current.slice(-(HISTORY_LIMIT - 1)), current];
        future.current = [];
      }
      coalesce.current = coalesceKey !== undefined ? { key: coalesceKey, at: now } : null;
      return next;
    });
    forceRender((n) => n + 1);
  }, []);

  const replace = useCallback((next: Project) => {
    setProject((current) => {
      past.current = [...past.current.slice(-(HISTORY_LIMIT - 1)), current];
      future.current = [];
      coalesce.current = null;
      return migrateProject(next);
    });
    forceRender((n) => n + 1);
  }, []);

  const undo = useCallback(() => {
    setProject((current) => {
      const previous = past.current.pop();
      if (!previous) return current;
      future.current = [...future.current, current];
      coalesce.current = null;
      return previous;
    });
    forceRender((n) => n + 1);
  }, []);

  const redo = useCallback(() => {
    setProject((current) => {
      const next = future.current.pop();
      if (!next) return current;
      past.current = [...past.current, current];
      coalesce.current = null;
      return next;
    });
    forceRender((n) => n + 1);
  }, []);

  const reset = useCallback(() => {
    setProject((current) => {
      past.current = [...past.current.slice(-(HISTORY_LIMIT - 1)), current];
      future.current = [];
      return createProject();
    });
    forceRender((n) => n + 1);
  }, []);

  const api = useMemo<EditorApi>(
    () => ({
      project,
      saveState,
      canUndo: past.current.length > 0,
      canRedo: future.current.length > 0,
      update,
      replace,
      undo,
      redo,
      reset,
      lastSavedAt,
    }),
    [project, saveState, lastSavedAt, update, replace, undo, redo, reset],
  );

  return <EditorContext.Provider value={api}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorApi {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useEditor must be used inside <EditorProvider>');
  return ctx;
}
