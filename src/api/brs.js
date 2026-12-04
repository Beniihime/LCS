import qs from 'qs';
import axiosInstance from '@/utils/axios.js';

const base = '/api/BRS';
const listSerializer = (params) => qs.stringify(params, { allowDots: true });

const emptyCategories = { data: { pagination: null, categories: [] } };
const emptyClients = { data: { pagination: null, clients: [] } };

export async function getBrsCategories({ page = 1, pageSize = 1000, isRoot = null, parentId = null } = {}) {
    const filters = {};

    if (isRoot !== null && isRoot !== undefined) {
        filters.IsRoot = isRoot;
    }

    if (parentId) {
        filters.RootId = parentId;
    }

    try {
        return await axiosInstance.get(`${base}/categories`, {
            params: {
                Pagination: { Page: page, PageSize: pageSize },
                ...(Object.keys(filters).length ? { Filters: filters } : {}),
            },
            paramsSerializer: listSerializer,
        });
    } catch (error) {
        if (error?.response?.status === 404) {
            return emptyCategories;
        }
        throw error;
    }
}

export async function getBrsClients({ page = 1, pageSize = 1000 } = {}) {
    try {
        return await axiosInstance.get(`${base}/clients`, {
            params: {
                Pagination: { Page: page, PageSize: pageSize },
            },
            paramsSerializer: listSerializer,
        });
    } catch (error) {
        if (error?.response?.status === 404) {
            return emptyClients;
        }
        throw error;
    }
}

const emptyChecks = { data: { pagination: null, checks: [] } };
const emptyTransactions = { data: { pagination: null, transactions: [] } };

export async function getBrsMyChecks({ page = 1, pageSize = 1000 } = {}) {
    try {
        return await axiosInstance.get(`${base}/checks/my`, {
            params: {
                Pagination: { Page: page, PageSize: pageSize },
            },
            paramsSerializer: listSerializer,
        });
    } catch (error) {
        if (error?.response?.status === 404) {
            return emptyChecks;
        }
        throw error;
    }
}

export async function getBrsCheckTransactions(checkId, { page = 1, pageSize = 1000 } = {}) {
    try {
        return await axiosInstance.get(`${base}/checks/my/${encodeURIComponent(checkId)}/transactions`, {
            params: {
                Pagination: { Page: page, PageSize: pageSize },
            },
            paramsSerializer: listSerializer,
        });
    } catch (error) {
        if (error?.response?.status === 404) {
            return emptyTransactions;
        }
        throw error;
    }
}

export function getBrsCategory(id) {
    return axiosInstance.get(`${base}/categories/${encodeURIComponent(id)}`);
}

export function createBrsCategory(payload) {
    return axiosInstance.post(`${base}/categories`, payload);
}

export function updateBrsCategory(id, payload) {
    return axiosInstance.put(`${base}/categories/${encodeURIComponent(id)}`, payload);
}

export function updateBrsCategoryManagers(id, managers) {
    return axiosInstance.put(`${base}/categories/${encodeURIComponent(id)}/managers`, { managers });
}

export function searchBrsUsers(partOfName, page = 1, pageSize = 10) {
    return axiosInstance.get(
        `/api/users/user/by-part-of-name/${encodeURIComponent(partOfName)}/${page}/${pageSize}`,
    );
}

export function createBrsClient(payload) {
    return axiosInstance.post(`${base}/clients`, payload);
}

export function updateBrsClient(id, payload) {
    return axiosInstance.put(`${base}/clients/${encodeURIComponent(id)}`, payload);
}

export function deleteBrsClient(id) {
    return axiosInstance.delete(`${base}/clients/${encodeURIComponent(id)}`);
}
