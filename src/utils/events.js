import { getBaseUrl } from '@/utils/baseUrl.js';

const MONTHS_GENITIVE = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
];

const WEEKDAYS_GENITIVE = [
    'воскресенье',
    'понедельник',
    'вторник',
    'среда',
    'четверг',
    'пятница',
    'суббота',
];

const MONTHS_SHORT = [
    'янв',
    'фев',
    'мар',
    'апр',
    'мая',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
];

const DAY_MS = 86400000;

export const pluralize = (count, forms) => {
    const safeCount = Math.abs(Number(count) || 0);
    const lastTwo = safeCount % 100;
    const last = safeCount % 10;

    if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
    if (last === 1) return forms[0];
    if (last >= 2 && last <= 4) return forms[1];

    return forms[2];
};

export const countLabel = (count, forms) => `${count} ${pluralize(count, forms)}`;

export const toDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const toDateTimeKey = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${toDateKey(date)}T${hours}:${minutes}`;
};

export const fromDateKey = (key) => {
    const [year, month, day] = String(key).slice(0, 10).split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
};

export const getTodayKey = () => toDateKey(new Date());

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const dayDiff = (fromKey, toKey) => (
    Math.round((startOfDay(fromDateKey(toKey)) - startOfDay(fromDateKey(fromKey))) / DAY_MS)
);

export const formatEventDate = (key) => {
    const date = fromDateKey(key);
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
};

export const getShortEventDateParts = (key) => {
    if (!key) return { day: '', month: '' };

    const date = fromDateKey(key);
    return {
        day: String(date.getDate()),
        month: MONTHS_SHORT[date.getMonth()],
    };
};

/**
 * Компактные части даты для бейджа виджета: один день, диапазон в том же месяце
 * или дата начала с подписью «до …» для диапазона через месяцы.
 */
export const getEventDateBadge = (startKey, endKey) => {
    const start = getShortEventDateParts(startKey);
    if (!start.day) return { day: '', month: '', rangeEnd: '', title: '' };

    const hasRange = Boolean(endKey) && String(endKey).slice(0, 10) !== String(startKey).slice(0, 10);
    if (!hasRange) {
        return { ...start, rangeEnd: '', title: `${start.day} ${start.month}` };
    }

    const startDate = fromDateKey(startKey);
    const endDate = fromDateKey(endKey);
    const sameMonth = startDate.getFullYear() === endDate.getFullYear()
        && startDate.getMonth() === endDate.getMonth();
    const title = formatEventDateRange(startKey, endKey);

    if (sameMonth) {
        return {
            day: `${startDate.getDate()}–${endDate.getDate()}`,
            month: start.month,
            rangeEnd: '',
            title,
        };
    }

    const end = getShortEventDateParts(endKey);
    return {
        ...start,
        rangeEnd: `до ${end.day} ${end.month}`,
        title,
    };
};

export const formatEventDateLong = (key) => {
    const date = fromDateKey(key);
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}, ${WEEKDAYS_GENITIVE[date.getDay()]}`;
};

export const formatEventDateFull = (key) => {
    const date = fromDateKey(key);
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}, ${WEEKDAYS_GENITIVE[date.getDay()]}`;
};

export const formatEventDateRange = (startKey, endKey, style = 'short') => {
    const start = startKey ? fromDateKey(startKey) : null;
    if (!start) return '';

    const formatSingle = (date) => {
        if (style === 'long') return formatEventDateLong(toDateKey(date));
        if (style === 'full') return formatEventDateFull(toDateKey(date));
        return formatEventDate(toDateKey(date));
    };

    if (!endKey || String(endKey).slice(0, 10) === toDateKey(start)) {
        return formatSingle(start);
    }

    const end = fromDateKey(endKey);
    const sameMonth = start.getFullYear() === end.getFullYear()
        && start.getMonth() === end.getMonth();

    if (!sameMonth) {
        if (start.getFullYear() !== end.getFullYear()) {
            return `${formatEventDate(startKey)} ${start.getFullYear()} — ${formatEventDate(endKey)} ${end.getFullYear()}`;
        }
        return `${formatSingle(start)} — ${formatSingle(end)}`;
    }

    const month = MONTHS_GENITIVE[start.getMonth()];
    const days = `${start.getDate()}–${end.getDate()}`;

    if (style === 'short') return `${days} ${month}`;

    const weekdays = `${WEEKDAYS_GENITIVE[start.getDay()]}–${WEEKDAYS_GENITIVE[end.getDay()]}`;
    if (style === 'long') return `${days} ${month}, ${weekdays}`;

    return `${days} ${month} ${start.getFullYear()}, ${weekdays}`;
};

export const formatEventDateTimeLong = (key, time) => (
    time ? `${formatEventDateFull(key)}, ${time}` : formatEventDateFull(key)
);

export const formatParticipants = (count) => (
    `${count} ${pluralize(count, ['участник', 'участника', 'участников'])}`
);

export const formatRegistrationLeft = (deadlineKey, todayKey) => {
    if (!deadlineKey || !todayKey) return '';

    const diff = dayDiff(todayKey, deadlineKey);
    if (diff < 0) return 'Регистрация закрыта';
    if (diff === 0) return 'Регистрация заканчивается сегодня';
    if (diff === 1) return 'Регистрация заканчивается завтра';

    return `Регистрация ещё ${diff} ${pluralize(diff, ['день', 'дня', 'дней'])}`;
};

export const isRecentlyCreated = (createdAt, todayKey) => {
    if (!createdAt || !todayKey) return false;

    const ageInDays = dayDiff(String(createdAt).slice(0, 10), todayKey);
    return ageInDays >= 0 && ageInDays <= 3;
};

export const formatRegistrationDeadline = (deadlineKey, todayKey) => {
    if (!deadlineKey || !todayKey) return '';

    const diff = dayDiff(todayKey, deadlineKey);
    if (diff < 0) return 'Регистрация закрыта';
    if (diff === 0) return 'Регистрация заканчивается сегодня';
    if (diff === 1) return 'Регистрация заканчивается завтра';

    return `Регистрация заканчивается через ${diff} ${pluralize(diff, ['день', 'дня', 'дней'])}`;
};

export const getInitials = (name) => {
    const letters = String(name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]);

    return letters.join('').toUpperCase();
};

const hashString = (value) => {
    let hash = 0;

    for (let index = 0; index < String(value).length; index += 1) {
        hash = (hash * 31 + String(value).charCodeAt(index)) % 100000;
    }

    return hash;
};

export const stringHue = (value) => hashString(value) % 360;

export const personAvatarColor = (value) => `hsl(${stringHue(value)}, 38%, 44%)`;

export const buildEventCheckInUrl = (eventId, code) => {
    if (!eventId || !code) return '';

    const base = getBaseUrl().replace(/\/+$/, '');
    return `${base}/services/events/${encodeURIComponent(eventId)}/check-in-qr/${encodeURIComponent(code)}`;
};
