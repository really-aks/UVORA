import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  type HistoryRecord,
  type LibraryCollection,
  type LibraryState,
  type WorkspaceFileRecord,
  addEntryToCollectionInState,
  clearWorkspaceFilesInState,
  createCollectionInState,
  createEmptyLibraryState,
  deleteCollectionInState,
  loadLibraryFromStorage,
  recordEntryViewInState,
  recordWorkspaceFileInState,
  removeEntryFromCollectionInState,
  removeSavedEntry,
  removeWorkspaceFileInState,
  renameCollectionInState,
  saveLibraryToStorage,
  toggleLessonCompletedInState,
  toggleSavedEntry,
} from '../../lib/storage/libraryStorage';

export interface LibraryContextValue {
  savedIds: string[];
  collections: LibraryCollection[];
  history: HistoryRecord[];
  completedLessonIds: string[];
  recentFiles: WorkspaceFileRecord[];
  storageError: string | null;
  isSaved: (entryId: string) => boolean;
  toggleSaved: (entryId: string) => boolean;
  removeSaved: (entryId: string) => void;
  createCollection: (name: string, description?: string) => LibraryCollection | null;
  renameCollection: (collectionId: string, name: string, description?: string) => void;
  deleteCollection: (collectionId: string) => void;
  addToCollection: (collectionId: string, entryId: string) => void;
  removeFromCollection: (collectionId: string, entryId: string) => void;
  getCollectionById: (collectionId: string) => LibraryCollection | undefined;
  recordEntryView: (entryId: string) => void;
  clearHistory: () => void;
  isLessonCompleted: (lessonId: string) => boolean;
  toggleLessonCompleted: (lessonId: string) => void;
  resetLessonProgress: () => void;
  recordWorkspaceFile: (file: {
    id?: string;
    fileName: string;
    extension: string;
    category: string;
    sizeBytes: number;
    snapshotText?: string;
  }) => { record: WorkspaceFileRecord; snapshotTruncated: boolean };
  removeWorkspaceFile: (fileId: string) => void;
  clearWorkspaceFiles: () => void;
  getWorkspaceFileById: (fileId: string) => WorkspaceFileRecord | undefined;
  clearSavedLibrary: () => void;
  resetAllLibraryData: () => void;
  clearLibraryWithoutPersist: () => void;
  reloadLibraryFromStorage: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(() => loadLibraryFromStorage());
  const [storageError, setStorageError] = useState<string | null>(null);

  const commit = useCallback((updater: (prev: LibraryState) => LibraryState) => {
    setState((prev) => {
      const next = updater(prev);
      const outcome = saveLibraryToStorage(next);
      setStorageError(outcome.ok ? null : outcome.error ?? null);
      return next;
    });
  }, []);

  const isSaved = useCallback(
    (entryId: string) => state.savedIds.includes(entryId),
    [state.savedIds]
  );

  const toggleSaved = useCallback(
    (entryId: string) => {
      let nowSaved = false;
      commit((prev) => {
        nowSaved = !prev.savedIds.includes(entryId);
        return toggleSavedEntry(prev, entryId);
      });
      return nowSaved;
    },
    [commit]
  );

  const removeSaved = useCallback(
    (entryId: string) => {
      commit((prev) => removeSavedEntry(prev, entryId));
    },
    [commit]
  );

  const createCollection = useCallback(
    (name: string, description = ''): LibraryCollection | null => {
      let created: LibraryCollection | null = null;
      commit((prev) => {
        const res = createCollectionInState(prev, name, description);
        if (!res) return prev;
        created = res.collection;
        return res.state;
      });
      return created;
    },
    [commit]
  );

  const renameCollection = useCallback(
    (collectionId: string, name: string, description?: string) => {
      commit((prev) => renameCollectionInState(prev, collectionId, name, description));
    },
    [commit]
  );

  const deleteCollection = useCallback(
    (collectionId: string) => {
      commit((prev) => deleteCollectionInState(prev, collectionId));
    },
    [commit]
  );

  const addToCollection = useCallback(
    (collectionId: string, entryId: string) => {
      commit((prev) => addEntryToCollectionInState(prev, collectionId, entryId));
    },
    [commit]
  );

  const removeFromCollection = useCallback(
    (collectionId: string, entryId: string) => {
      commit((prev) => removeEntryFromCollectionInState(prev, collectionId, entryId));
    },
    [commit]
  );

  const getCollectionById = useCallback(
    (collectionId: string) => state.collections.find((c) => c.id === collectionId),
    [state.collections]
  );

  const recordEntryView = useCallback(
    (entryId: string) => {
      commit((prev) => recordEntryViewInState(prev, entryId));
    },
    [commit]
  );

  const clearHistory = useCallback(() => {
    commit((prev) => ({ ...prev, history: [] }));
  }, [commit]);

  const isLessonCompleted = useCallback(
    (lessonId: string) => state.completedLessonIds.includes(lessonId),
    [state.completedLessonIds]
  );

  const toggleLessonCompleted = useCallback(
    (lessonId: string) => {
      commit((prev) => toggleLessonCompletedInState(prev, lessonId));
    },
    [commit]
  );

  const resetLessonProgress = useCallback(() => {
    commit((prev) => ({ ...prev, completedLessonIds: [] }));
  }, [commit]);

  const recordWorkspaceFile = useCallback(
    (file: {
      id?: string;
      fileName: string;
      extension: string;
      category: string;
      sizeBytes: number;
      snapshotText?: string;
    }) => {
      let result: { record: WorkspaceFileRecord; snapshotTruncated: boolean } = {
        record: {
          id: file.id ?? 'file-temp',
          fileName: file.fileName,
          extension: file.extension,
          category: file.category,
          sizeBytes: file.sizeBytes,
          editedAt: Date.now(),
          storageMode: 'memory-only',
        },
        snapshotTruncated: false,
      };
      commit((prev) => {
        const res = recordWorkspaceFileInState(prev, file);
        result = { record: res.record, snapshotTruncated: res.snapshotTruncated };
        return res.state;
      });
      return result;
    },
    [commit]
  );

  const removeWorkspaceFile = useCallback(
    (fileId: string) => {
      commit((prev) => removeWorkspaceFileInState(prev, fileId));
    },
    [commit]
  );

  const clearWorkspaceFiles = useCallback(() => {
    commit((prev) => clearWorkspaceFilesInState(prev));
  }, [commit]);

  const getWorkspaceFileById = useCallback(
    (fileId: string) => state.recentFiles.find((f) => f.id === fileId),
    [state.recentFiles]
  );

  const clearSavedLibrary = useCallback(() => {
    commit((prev) => ({ ...prev, savedIds: [], collections: [] }));
  }, [commit]);

  const resetAllLibraryData = useCallback(() => {
    commit(() => createEmptyLibraryState());
  }, [commit]);

  const clearLibraryWithoutPersist = useCallback(() => {
    setState(createEmptyLibraryState());
    setStorageError(null);
  }, []);

  const reloadLibraryFromStorage = useCallback(() => {
    setState(loadLibraryFromStorage());
    setStorageError(null);
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      savedIds: state.savedIds,
      collections: state.collections,
      history: state.history,
      completedLessonIds: state.completedLessonIds,
      recentFiles: state.recentFiles,
      storageError,
      isSaved,
      toggleSaved,
      removeSaved,
      createCollection,
      renameCollection,
      deleteCollection,
      addToCollection,
      removeFromCollection,
      getCollectionById,
      recordEntryView,
      clearHistory,
      isLessonCompleted,
      toggleLessonCompleted,
      resetLessonProgress,
      recordWorkspaceFile,
      removeWorkspaceFile,
      clearWorkspaceFiles,
      getWorkspaceFileById,
      clearSavedLibrary,
      resetAllLibraryData,
      clearLibraryWithoutPersist,
      reloadLibraryFromStorage,
    }),
    [
      state,
      storageError,
      isSaved,
      toggleSaved,
      removeSaved,
      createCollection,
      renameCollection,
      deleteCollection,
      addToCollection,
      removeFromCollection,
      getCollectionById,
      recordEntryView,
      clearHistory,
      isLessonCompleted,
      toggleLessonCompleted,
      resetLessonProgress,
      recordWorkspaceFile,
      removeWorkspaceFile,
      clearWorkspaceFiles,
      getWorkspaceFileById,
      clearSavedLibrary,
      resetAllLibraryData,
      clearLibraryWithoutPersist,
      reloadLibraryFromStorage,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return ctx;
}
