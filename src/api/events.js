import qs from 'qs';
import axiosInstance from '@/utils/axios.js';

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

async function getEventList(path, filters = {}, page = 1) {
    const response = await axiosInstance.get(`${base}/${path}`, {
        params: eventParams(filters, page),
        paramsSerializer: serializer,
    });

    return normalizeList(response);
}

export const getOpenEvents = (filters = {}, page = 1) => getEventList('events/open/by-created-at', filters, page);
export const getRegisteredEvents = (filters = {}, page = 1) => getEventList('events/open/registered', filters, page);
export const getRecommendedEvents = (filters = {}, page = 1) => getEventList('events/open/recommended', filters, page);
export const getPopularEvents = (filters = {}, page = 1) => getEventList('events/open/most-populer', filters, page);
export const getMyEvents = (filters = {}, page = 1) => getEventList('events/my', filters, page);

export const getEvent = (id) => axiosInstance.get(`${base}/events/${encodeURIComponent(id)}`);
export const getEventAdmin = (id) => axiosInstance.get(`${base}/events/${encodeURIComponent(id)}/su`);

export async function getEventCalendar(filters = {}) {
    const response = await axiosInstance.get(`${base}/calendar`, {
        params: filters,
        paramsSerializer: serializer,
    });

    return Array.isArray(response?.data) ? response.data : [];
}

export async function getTags(title = '', page = 1, size = pageSize) {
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
    return axiosInstance.post(`${base}/tags/user/${encodeURIComponent(tagId)}`);
}

export function removeUserTag(tagId) {
    return axiosInstance.delete(`${base}/tags/user/${encodeURIComponent(tagId)}`);
}

export function createTag(title) {
    return axiosInstance.post(`${base}/tags`, { Title: title });
}

export function updateTag(id, title) {
    return axiosInstance.put(`${base}/tags/${encodeURIComponent(id)}`, { Title: title });
}

export function deleteTag(id) {
    return axiosInstance.delete(`${base}/tags/${encodeURIComponent(id)}`);
}

export function createEvent(payload) {
    return axiosInstance.post(`${base}/events`, payload);
}

export function updateEvent(id, payload) {
    return axiosInstance.put(`${base}/${encodeURIComponent(id)}`, payload);
}
