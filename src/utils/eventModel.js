import { getBaseUrl } from '@/utils/baseUrl.js';
import { toDateKey } from '@/utils/events.js';

const COVER_META_TYPE = 'Label';
const COVER_VALUE_KEYS = ['value', 'url', 'address', 'href', 'link', 'title'];
const COVER_MIME_TYPES = {
    jpg: 'jpeg',
    jpeg: 'jpeg',
    png: 'png',
    gif: 'gif',
    webp: 'webp',
    bmp: 'bmp',
    svg: 'svg+xml',
};

const parseDate = (value) => {
    if (!value) return null;

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const formatTime = (date) => {
    if (!date) return '';

    return date.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });
};

const formatTimeRange = (start, end) => {
    const startTime = formatTime(start);
    const endTime = formatTime(end);

    if (!startTime) return '';
    if (!endTime || startTime === endTime) return startTime;

    return `${startTime} — ${endTime}`;
};

const normalizeUrl = (value) => {
    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (!trimmed) return null;

    if (/^(https?:\/\/|\/\/|data:image\/|blob:)/i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/')) return `${getBaseUrl().replace(/\/+$/, '')}${trimmed}`;

    return null;
};

const getMetaMimeType = (meta) => {
    const title = String(meta?.title ?? meta?.value ?? '').toLowerCase();
    const match = title.match(/\.([a-z0-9]+)$/);
    const mimeType = match ? COVER_MIME_TYPES[match[1]] : null;

    return mimeType ? `image/${mimeType}` : 'image/jpeg';
};

export const isCoverMeta = (meta) => {
    if (!meta || typeof meta !== 'object') return false;

    const type = String(meta.type ?? '').toLowerCase();
    const purpose = meta.filePurpose ?? meta.FilePurpose;

    return type === COVER_META_TYPE.toLowerCase()
        || String(purpose ?? '').toLowerCase() === COVER_META_TYPE.toLowerCase()
        || Number(purpose) === 1;
};

export const isDocumentMeta = (meta) => {
    if (!meta || typeof meta !== 'object') return false;

    const purpose = meta.filePurpose ?? meta.FilePurpose;

    return String(purpose ?? '').toLowerCase() === 'document' || Number(purpose) === 2;
};

export const getCoverUrlFromMetas = (metas = []) => {
    const coverMeta = (Array.isArray(metas) ? metas : []).find(isCoverMeta);
    if (!coverMeta) return '';

    for (const key of COVER_VALUE_KEYS) {
        const url = normalizeUrl(coverMeta[key]);
        if (url) return url;
    }

    const data = coverMeta.data ?? coverMeta.Data;
    if (typeof data === 'string' && data.trim()) {
        return `data:${getMetaMimeType(coverMeta)};base64,${data.replace(/\s/g, '')}`;
    }

    return '';
};

const getCoverUrl = (source = {}) => {
    const explicit = normalizeUrl(source.cover);
    if (explicit) return explicit;

    const metas = Array.isArray(source.metas)
        ? source.metas
        : (Array.isArray(source.meta) ? source.meta : []);

    return getCoverUrlFromMetas(metas) || null;
};

const getRegistrationEnd = (categories = []) => {
    const dates = categories
        .map((category) => category.endRegistrationTime)
        .filter(Boolean)
        .map((value) => new Date(value))
        .filter((value) => !Number.isNaN(value.getTime()))
        .sort((left, right) => left - right);

    return dates[0] ?? null;
};

const getParticipantsCount = (categories = []) => categories
    .reduce((total, category) => total + (category.participants?.length ?? 0), 0);

const PARTICIPATION_STATE_NAMES = {
    1: 'NotParticipating',
    2: 'Registered',
    3: 'Visited',
    4: 'Missed',
    5: 'Canceled',
};

export const normalizeParticipationState = (value) => {
    if (typeof value === 'number') {
        return PARTICIPATION_STATE_NAMES[value] ?? 'Unspecified';
    }

    const raw = String(value ?? '').trim();
    if (!raw) return 'NotParticipating';
    if (/^\d+$/.test(raw)) return PARTICIPATION_STATE_NAMES[Number(raw)] ?? 'Unspecified';

    const matched = Object.values(PARTICIPATION_STATE_NAMES)
        .find((name) => name.toLowerCase() === raw.toLowerCase());

    return matched ?? 'Unspecified';
};

export const hasParticipation = (value) => {
    const state = normalizeParticipationState(value);

    return state === 'Registered'
        || state === 'Visited'
        || state === 'Missed'
        || state === 'Canceled';
};

const PARTICIPATION_INFO = {
    Registered: { label: 'Вы записаны', variant: 'registered', severity: 'success', isActive: true },
    Visited: { label: 'Посещено', variant: 'visited', severity: 'info', isActive: true },
    Missed: { label: 'Пропущено', variant: 'missed', severity: 'danger', isActive: false },
    Canceled: { label: 'Регистрация отменена', variant: 'canceled', severity: 'secondary', isActive: false },
};

export const getParticipationInfo = (value) => {
    const state = normalizeParticipationState(value);
    const info = PARTICIPATION_INFO[state];

    return info ? { state, ...info } : null;
};

export const isActiveParticipation = (value) => {
    const state = normalizeParticipationState(value);

    return state === 'Registered' || state === 'Visited';
};

export const normalizeEvent = (source = {}) => {
    const start = parseDate(source.startDateTime);
    const end = parseDate(source.endDateTime);
    const tags = (source.tags ?? []).map((tag) => ({
        id: tag.id,
        title: tag.title ?? '',
    }));
    const locations = source.locations ?? [];
    const primaryLocation = locations[0] ?? null;
    const registrationEndsAt = getRegistrationEnd(source.participantCategories);

    return {
        ...source,
        start,
        end,
        date: start ? toDateKey(start) : '',
        endDate: end ? toDateKey(end) : '',
        time: formatTimeRange(start, end),
        tags,
        tagIds: tags.map((tag) => tag.id),
        locations,
        location: primaryLocation?.title || primaryLocation?.address || '',
        city: primaryLocation?.address || '',
        cover: getCoverUrl(source),
        participants: getParticipantsCount(source.participantCategories),
        registrationEndsAt: registrationEndsAt ? toDateKey(registrationEndsAt) : null,
        createdAt: source.createdAt ?? null,
        participationState: normalizeParticipationState(source.participationState),
    };
};

export const normalizeEvents = (events = []) => (Array.isArray(events)
    ? events.map(normalizeEvent)
    : []);
