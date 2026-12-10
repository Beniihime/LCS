const DEFAULT_LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const parseList = (value, fallback = []) => {
    if (value === undefined || value === '') return fallback;

    return String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
};

const parseBoolean = (value, fallback = false) => {
    if (value === undefined || value === '') return fallback;

    return value === 'true';
};

const isCurrentHostIn = (hosts) => (
    typeof window !== 'undefined' && hosts.includes(window.location.hostname)
);

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
export const CONTROL_ROOM_CODE = import.meta.env.VITE_CONTROL_ROOM_CODE || '';

export const BYPASS_AUTH = parseBoolean(import.meta.env.VITE_BYPASS_AUTH, false);
export const AUTH_BYPASS_HOSTS = parseList(
    import.meta.env.VITE_AUTH_BYPASS_HOSTS,
    DEFAULT_LOCAL_HOSTS,
);

export const MOCK_HOSTS = parseList(import.meta.env.VITE_MOCK_HOSTS, DEFAULT_LOCAL_HOSTS);
export const IS_LOCAL_HOST = isCurrentHostIn(MOCK_HOSTS);

export const USE_MOCK_DATA = parseBoolean(import.meta.env.VITE_USE_MOCK_DATA, IS_LOCAL_HOST);
export const USE_PROJECT_SHOWCASE_MOCK_DATA = parseBoolean(
    import.meta.env.VITE_USE_PROJECT_SHOWCASE_MOCK_DATA,
    IS_LOCAL_HOST,
);
export const FAQ_ADMIN_SEGMENT = import.meta.env.VITE_FAQ_ADMIN_SEGMENT || 'su';
