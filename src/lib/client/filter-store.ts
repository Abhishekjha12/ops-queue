import {
  DEFAULT_FILTERS,
  FILTER_STORAGE_KEY,
  parseStoredFilters,
  type WorkspaceFilters,
} from "./filters";

const listeners = new Set<() => void>();
let currentFilters: WorkspaceFilters | null = null;
let storageListenerAttached = false;

function areFiltersEqual(a: WorkspaceFilters, b: WorkspaceFilters): boolean {
  return (
    a.status === b.status &&
    a.priority === b.priority &&
    a.skill === b.skill &&
    a.query === b.query
  );
}

function parseFilters(raw: string | null): WorkspaceFilters {
  if (!raw) {
    return { ...DEFAULT_FILTERS };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return parseStoredFilters(parsed);
  } catch {
    return { ...DEFAULT_FILTERS };
  }
}

function readFiltersFromStorage(): WorkspaceFilters {
  try {
    return parseFilters(window.localStorage.getItem(FILTER_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_FILTERS };
  }
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key !== FILTER_STORAGE_KEY) {
    return;
  }

  currentFilters = parseFilters(event.newValue);
  emitChange();
}

export function subscribeFilters(listener: () => void): () => void {
  listeners.add(listener);

  if (!storageListenerAttached && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);

    if (
      listeners.size === 0 &&
      storageListenerAttached &&
      typeof window !== "undefined"
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      storageListenerAttached = false;
    }
  };
}

export function getFiltersSnapshot(): WorkspaceFilters {
  if (typeof window === "undefined") {
    return DEFAULT_FILTERS;
  }

  if (currentFilters === null) {
    currentFilters = readFiltersFromStorage();
  }

  return currentFilters;
}

export function getFiltersServerSnapshot(): WorkspaceFilters {
  return DEFAULT_FILTERS;
}

export function setFiltersSnapshot(next: WorkspaceFilters): void {
  if (currentFilters !== null && areFiltersEqual(currentFilters, next)) {
    return;
  }

  currentFilters = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable; filters still persist in memory.
    }
  }

  emitChange();
}
