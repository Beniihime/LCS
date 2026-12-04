import { computed, ref } from 'vue';

import { getInterfaceSettings, saveInterfaceViewModes } from '@/api/interfaceSettings.js';

const DEFAULT_VIEW_MODE = 'cards';
const STORAGE_PREFIX = 'view-mode:';
const SAVE_DEBOUNCE_MS = 300;

const viewModes = ref({});
const loaded = ref(false);
let loadPromise = null;
let saveTimer = null;

const storageKey = (key) => `${STORAGE_PREFIX}${key}`;

const readLocal = (key) => {
    try {
        const value = localStorage.getItem(storageKey(key));
        return value === 'cards' || value === 'table' ? value : null;
    } catch {
        return null;
    }
};

const writeLocal = (key, value) => {
    try {
        localStorage.setItem(storageKey(key), value);
    } catch {
        // ignore storage errors
    }
};

const normalizeMode = (value) => (value === 'table' ? 'table' : 'cards');

const loadSettings = async () => {
    if (loaded.value) return;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
        try {
            const settings = await getInterfaceSettings();
            const serverModes = settings?.viewModes && typeof settings.viewModes === 'object'
                ? settings.viewModes
                : {};

            // Локальные изменения, сделанные до загрузки, не перетираем.
            viewModes.value = { ...serverModes, ...viewModes.value };
        } catch {
            // fallback to localStorage
        } finally {
            loaded.value = true;
            loadPromise = null;
        }
    })();

    return loadPromise;
};

const persist = () => {
    if (saveTimer) clearTimeout(saveTimer);

    saveTimer = setTimeout(() => {
        saveTimer = null;
        saveInterfaceViewModes({ ...viewModes.value }).catch((error) => {
            console.debug('Не удалось сохранить режим отображения:', error);
        });
    }, SAVE_DEBOUNCE_MS);
};

export const useViewModePreference = (key, fallback = DEFAULT_VIEW_MODE) => {
    loadSettings();

    const viewMode = computed(() => {
        const stored = viewModes.value[key];
        if (stored === 'cards' || stored === 'table') return stored;

        return readLocal(key) || fallback;
    });

    const setViewMode = (mode) => {
        const normalized = normalizeMode(mode);
        viewModes.value = { ...viewModes.value, [key]: normalized };
        writeLocal(key, normalized);
        persist();
    };

    return { viewMode, setViewMode };
};
