import qs from 'qs';
import axiosInstance from '@/utils/axios.js';
import { eventMocks, USE_MOCK_DATA } from '@/config/mockRuntime.js';

const mockResponse = (data) => Promise.resolve({ data });

const base = '/api/Events';
const pageSize = 100;
const serializer = (params) => qs.stringify(params, {
    allowDots: true,
    arrayFormat: 'indices',
});

const pagination = (page = 1, size = pageSize) => ({
    Pagination: {
        Page: page,
        PageSize: size,
    },
});

const eventParams = (filters = {}, page = 1, size = pageSize) => ({
    ...pagination(page, size),
    Filters: {
        Title: '',
        ...filters,
    },
});

const normalizeList = (response) => {
    const data = response?.data ?? {};
    return {
        entities: Array.isArray(data.entities) ? data.entities : [],
        countEntities: data.countEntities ?? 0,
        page: data.page ?? 1,
        pageSize: data.pageSize ?? pageSize,
    };
};

async function getEventList(path, filters = {}, page = 1, size = pageSize) {
    if (USE_MOCK_DATA) {
        return eventMocks.getList(path, filters, page, size);
    }

    const response = await axiosInstance.get(`${base}/${path}`, {
        params: eventParams(filters, page, size),
        paramsSerializer: serializer,
    });

    return normalizeList(response);
}

export const getOpenEvents = (filters = {}, page = 1) => getEventList('events/open/by-created-at', filters, page);
export const getRegisteredEvents = (filters = {}, page = 1) => getEventList('events/open/registered', filters, page);
export const getRecommendedEvents = (filters = {}, page = 1) => getEventList('events/open/recommended', filters, page);
export const getPopularEvents = (filters = {}, page = 1) => getEventList('events/open/most-populer', filters, page);
export const getMyEvents = (filters = {}, page = 1) => getEventList('events/my', filters, page);
export const getAdminEvents = (filters = {}, page = 1, size = pageSize) => getEventList('su/events', filters, page, size);
export const getManualCheckInEvents = (filters = {}, page = 1, size = pageSize) => getEventList('events/manual-check-in', filters, page, size);

export const getEventPublic = (id) => (
    USE_MOCK_DATA
        ? mockResponse(eventMocks.getEvent(id))
        : axiosInstance.get(`${base}/events/${encodeURIComponent(id)}`)
);
export const getEventManage = (id) => (
    USE_MOCK_DATA
        ? mockResponse({ event: eventMocks.getEvent(id) })
        : axiosInstance.get(`${base}/events/${encodeURIComponent(id)}/manage`)
);
export const getEventAdmin = (id) => (
    USE_MOCK_DATA
        ? mockResponse({ event: eventMocks.getEvent(id) })
        : axiosInstance.get(`${base}/events/${encodeURIComponent(id)}/su`)
);

export async function getEventCalendar(filters = {}) {
    if (USE_MOCK_DATA) return eventMocks.getCalendar();

    const response = await axiosInstance.get(`${base}/calendar`, {
        params: filters,
        paramsSerializer: serializer,
    });

    return Array.isArray(response?.data) ? response.data : [];
}

export async function getTags(title = '', page = 1, size = pageSize) {
    if (USE_MOCK_DATA) return eventMocks.getTags(title);

    const response = await axiosInstance.get(`${base}/tags`, {
        params: {
            ...pagination(page, size),
            ...(title ? { Title: title } : {}),
        },
        paramsSerializer: serializer,
    });

    return normalizeList(response);
}

export async function getUserTags(title = '', page = 1, size = pageSize) {
    if (USE_MOCK_DATA) return { entities: eventMocks.getUserTags(), countEntities: 2, page, pageSize: size };

    const response = await axiosInstance.get(`${base}/tags/user`, {
        params: {
            ...pagination(page, size),
            ...(title ? { Title: title } : {}),
        },
        paramsSerializer: serializer,
    });

    return normalizeList(response);
}

export function addUserTag(tagId) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.addUserTag(tagId));

    return axiosInstance.post(`${base}/tags/user/${encodeURIComponent(tagId)}`);
}

export function removeUserTag(tagId) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.removeUserTag(tagId));

    return axiosInstance.delete(`${base}/tags/user/${encodeURIComponent(tagId)}`);
}

export function createTag(title) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.createTag(title));

    return axiosInstance.post(`${base}/tags`, { Title: title });
}

export function updateTag(id, title) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.updateTag(id, title));

    return axiosInstance.put(`${base}/tags/${encodeURIComponent(id)}`, { Title: title });
}

export function deleteTag(id) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.deleteTag(id));

    return axiosInstance.delete(`${base}/tags/${encodeURIComponent(id)}`);
}

export function searchUsers(partOfName, page = 1, pageSize = 20) {
    return axiosInstance.get(
        `/api/users/user/by-part-of-name/${encodeURIComponent(partOfName)}/${page}/${pageSize}`,
    );
}

const writePath = (su, path) => `${base}${su ? '/su' : ''}/${path}`;

export function createEvent(payload, su = false) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.createEvent(payload));

    return axiosInstance.post(writePath(su, 'events'), payload);
}

export function updateEvent(id, payload, su = false) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.updateEvent(id, payload));

    return axiosInstance.put(writePath(su, encodeURIComponent(id)), payload);
}

export function addEventTag(eventId, tagId, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/tags/${encodeURIComponent(tagId)}`));
}

export function removeEventTag(eventId, tagId, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/tags/${encodeURIComponent(tagId)}`));
}

export function addEventLocation(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/locations`), payload);
}

export function updateEventLocation(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/locations/${encodeURIComponent(id)}`), payload);
}

export function deleteEventLocation(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/locations/${encodeURIComponent(id)}`));
}

export function addEventLink(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/links`), payload);
}

export function updateEventLink(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/links/${encodeURIComponent(id)}`), payload);
}

export function deleteEventLink(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/links/${encodeURIComponent(id)}`));
}

export function addEventMeta(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/metas`), payload);
}

export function updateEventMeta(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/metas/${encodeURIComponent(id)}`), payload);
}

export function deleteEventMeta(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/metas/${encodeURIComponent(id)}`));
}

export function getEventMetaFile(metaId) {
    return axiosInstance.get(`${base}/metas/${encodeURIComponent(metaId)}/file`, {
        responseType: 'blob',
    });
}

export function addEventPriceCategory(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/price-categories`), payload);
}

export function updateEventPriceCategory(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/price-categories/${encodeURIComponent(id)}`), payload);
}

export function deleteEventPriceCategory(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/price-categories/${encodeURIComponent(id)}`));
}

export function addEventPrice(eventId, priceCategoryId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/price-categories/${encodeURIComponent(priceCategoryId)}/prices`), payload);
}

export function updateEventPrice(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/prices/${encodeURIComponent(id)}`), payload);
}

export function deleteEventPrice(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/prices/${encodeURIComponent(id)}`));
}

export function addEventParticipantCategory(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/participant-categories`), payload);
}

export function updateEventParticipantCategory(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/participant-categories/${encodeURIComponent(id)}`), payload);
}

export function deleteEventParticipantCategory(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/participant-categories/${encodeURIComponent(id)}`));
}

export function registerForEvent(eventId, categoryId) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.register(eventId, categoryId));

    return axiosInstance.post(`${base}/events/${encodeURIComponent(eventId)}/participant-categories/${encodeURIComponent(categoryId)}/participants`);
}

export function unregisterFromEvent(eventId, categoryId) {
    if (USE_MOCK_DATA) return mockResponse(eventMocks.unregister(eventId, categoryId));

    return axiosInstance.post(
        `${base}/events/${encodeURIComponent(eventId)}/participant-categories/unregistration`,
        null,
        categoryId ? { params: { categoryId } } : undefined,
    );
}

export function checkInQr(eventId, code) {
    return axiosInstance.post(`${base}/events/${encodeURIComponent(eventId)}/participants/check-in-qr`, {
        Code: code,
    });
}

export function searchEventCheckInParticipants(eventId, partOfName, page = 1, pageSize = 20) {
    return axiosInstance.get(
        `${base}/events/${encodeURIComponent(eventId)}/participants/check-in/search`,
        {
            params: {
                PartOfName: partOfName,
                Page: page,
                PageSize: pageSize,
            },
        },
    );
}

export function manualCheckIn(eventId, userId) {
    return axiosInstance.post(
        `${base}/events/${encodeURIComponent(eventId)}/participants/check-in/${encodeURIComponent(userId)}`,
    );
}

export function manualUncheckIn(eventId, userId) {
    return axiosInstance.delete(
        `${base}/events/${encodeURIComponent(eventId)}/participants/check-in/${encodeURIComponent(userId)}`,
    );
}

export function addEventRole(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/roles`), payload);
}

export function updateEventRole(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/roles/${encodeURIComponent(id)}`), payload);
}

export function deleteEventRole(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/roles/${encodeURIComponent(id)}`));
}

export function addEventRoleStaff(eventId, roleId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/roles/${encodeURIComponent(roleId)}/staff`), payload);
}

export function updateEventRoleStaff(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/roles/staff/${encodeURIComponent(id)}`), payload);
}

export function deleteEventRoleStaff(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/roles/staff/${encodeURIComponent(id)}`));
}

export function accrueStaffPoints(eventId, staffId, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/staff/${encodeURIComponent(staffId)}/points/accrue`));
}

export function withdrawStaffPoints(eventId, staffId, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/staff/${encodeURIComponent(staffId)}/points/withdraw`));
}

export function getEventQrSettings(eventId) {
    return axiosInstance.get(`${base}/events/${encodeURIComponent(eventId)}/qr-settings`);
}

export function getEventQrSettingsAdmin(eventId) {
    return axiosInstance.get(`${base}/su/events/${encodeURIComponent(eventId)}/qr-settings`);
}

export function getEventQrSettingsParticipants(eventId) {
    return axiosInstance.get(`${base}/events/${encodeURIComponent(eventId)}/participants/qr-settings`);
}

export function addEventQrSetting(eventId, payload, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/qr-settings`), payload);
}

export function updateEventQrSetting(eventId, id, payload, su = false) {
    return axiosInstance.put(writePath(su, `events/${encodeURIComponent(eventId)}/qr-settings/${encodeURIComponent(id)}`), payload);
}

export function deleteEventQrSetting(eventId, id, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/qr-settings/${encodeURIComponent(id)}`));
}

export function addEventSimilarEvent(eventId, similarEventId, su = false) {
    return axiosInstance.post(writePath(su, `events/${encodeURIComponent(eventId)}/similar-events/${encodeURIComponent(similarEventId)}`));
}

export function removeEventSimilarEvents(eventId, su = false) {
    return axiosInstance.delete(writePath(su, `events/${encodeURIComponent(eventId)}/similar-events`));
}
