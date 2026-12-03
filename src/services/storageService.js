const PERSONAL_STORAGE_KEY = 'careeros_personal_state_v1';
const DEMO_STORAGE_KEY = 'careeros_demo_state_v1';
const ACTIVE_MODE_KEY = 'careeros_active_mode_v1';
const LEGACY_STORAGE_KEY = 'careeros_state_v1';

function readJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    return parsed;
  } catch (error) {
    console.warn(`Unable to read ${key} from localStorage:`, error);
    return null;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Unable to write ${key} to localStorage:`, error);
    return false;
  }
}

function migrateLegacyStateIfNeeded() {
  const legacy = readJson(LEGACY_STORAGE_KEY);
  if (!legacy || !legacy.profile) return;

  if (legacy.mode === 'demo') {
    if (!readJson(DEMO_STORAGE_KEY)) {
      writeJson(DEMO_STORAGE_KEY, legacy);
    }
    if (!window.localStorage.getItem(ACTIVE_MODE_KEY)) {
      window.localStorage.setItem(ACTIVE_MODE_KEY, 'demo');
    }
  } else {
    if (!readJson(PERSONAL_STORAGE_KEY)) {
      writeJson(PERSONAL_STORAGE_KEY, { ...legacy, mode: 'personal' });
    }
    if (!window.localStorage.getItem(ACTIVE_MODE_KEY)) {
      window.localStorage.setItem(ACTIVE_MODE_KEY, 'personal');
    }
  }

  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore cleanup errors
  }
}

export function loadActiveMode() {
  migrateLegacyStateIfNeeded();
  try {
    const mode = window.localStorage.getItem(ACTIVE_MODE_KEY);
    if (mode === 'personal' || mode === 'demo') {
      return mode;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActiveMode(mode) {
  try {
    if (mode === 'personal' || mode === 'demo') {
      window.localStorage.setItem(ACTIVE_MODE_KEY, mode);
    } else {
      window.localStorage.removeItem(ACTIVE_MODE_KEY);
    }
    return true;
  } catch (error) {
    console.warn('Unable to save active mode to localStorage:', error);
    return false;
  }
}

export function loadPersonalState() {
  migrateLegacyStateIfNeeded();
  const parsed = readJson(PERSONAL_STORAGE_KEY);
  return parsed && parsed.profile ? parsed : null;
}

export function savePersonalState(state) {
  if (!state) return false;
  return writeJson(PERSONAL_STORAGE_KEY, {
    ...state,
    mode: 'personal',
    updatedAt: new Date().toISOString(),
  });
}

export function loadDemoState() {
  migrateLegacyStateIfNeeded();
  const parsed = readJson(DEMO_STORAGE_KEY);
  return parsed && parsed.profile ? parsed : null;
}

export function saveDemoState(state) {
  if (!state) return false;
  return writeJson(DEMO_STORAGE_KEY, {
    ...state,
    mode: 'demo',
    updatedAt: new Date().toISOString(),
  });
}
