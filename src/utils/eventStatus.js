export const EVENT_STATUS_META = {
    Draft: { label: 'Черновик', severity: 'secondary', order: 1 },
    Suggested: { label: 'Предложено', severity: 'info', order: 2 },
    Accepted: { label: 'Принято', severity: 'success', order: 3 },
    Rejected: { label: 'Отклонено', severity: 'danger', order: 4 },
    Open: { label: 'Открыто', severity: 'success', order: 5 },
    Closed: { label: 'Закрыто', severity: 'contrast', order: 6 },
};

export const EVENT_STATUS_OPTIONS = Object.entries(EVENT_STATUS_META)
    .sort(([, left], [, right]) => left.order - right.order)
    .map(([value, meta]) => ({ value, label: meta.label }));

const MANAGER_STATUS_TRANSITIONS = {
    Draft: ['Draft', 'Suggested'],
    Suggested: ['Draft', 'Suggested'],
    Accepted: ['Draft', 'Suggested', 'Open', 'Closed'],
    Open: ['Draft', 'Open', 'Closed'],
    Closed: ['Draft', 'Open', 'Closed'],
    Rejected: [],
};

const normalizeStatus = (value) => {
    if (value === 'Unspecified' || value === 0) return 'Draft';
    return value;
};

export const getEventStatusMeta = (value) => {
    if (value === null || value === undefined || value === '') return null;
    return EVENT_STATUS_META[value] ?? null;
};

export const getEventStatusLabel = (value) => getEventStatusMeta(value)?.label ?? '';

export const getManagerStatusTransitions = (current) => {
    const normalized = normalizeStatus(current);
    if (normalized === null || normalized === undefined || normalized === '') {
        return MANAGER_STATUS_TRANSITIONS.Draft;
    }

    return MANAGER_STATUS_TRANSITIONS[normalized] ?? [];
};

export const getAllowedStatusOptions = (current, { isAdmin = false } = {}) => {
    if (isAdmin) return EVENT_STATUS_OPTIONS;

    const values = new Set(getManagerStatusTransitions(current));
    if (getEventStatusMeta(current)) values.add(current);

    return EVENT_STATUS_OPTIONS.filter((option) => values.has(option.value));
};
