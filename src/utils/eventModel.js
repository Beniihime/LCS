import { getBaseUrl } from '@/utils/baseUrl.js';
import { toDateKey } from '@/utils/events.js';

const COVER_META_TYPE = 'Label';
const COVER_VALUE_KEYS = ['value', 'url', 'address', 'href', 'link', 'title'];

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

const getCoverUrl = (source = {}) => {
    const explicit = normalizeUrl(source.cover);
    if (explicit) return explicit;

    const metas = Array.isArray(source.metas)
        ? source.metas
        : (Array.isArray(source.meta) ? source.meta : []);

    const coverMeta = metas.find((meta) => (
        meta && String(meta.type).toLowerCase() === COVER_META_TYPE.toLowerCase()
    ));
    if (!coverMeta) return null;

    for (const key of COVER_VALUE_KEYS) {
        const url = normalizeUrl(coverMeta[key]);
        if (url) return url;
    }

    return null;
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
        isParticipant: Boolean(source.isParticipant),
    };
};

export const normalizeEvents = (events = []) => (Array.isArray(events)
    ? events.map(normalizeEvent)
    : []);
