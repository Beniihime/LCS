import qs from 'qs';
import axiosInstance from '@/utils/axios.js';
import { brsMocks, USE_MOCK_DATA } from '@/config/mockRuntime.js';

const base = '/api/BRS';
const listSerializer = (params) => qs.stringify(params, { allowDots: true });

const emptyCategories = { data: { pagination: null, categories: [] } };
const emptyClients = { data: { pagination: null, clients: [] } };

const clone = (value) => JSON.parse(JSON.stringify(value));
const mockCategories = clone(brsMocks.categories || []);
const mockClients = clone(brsMocks.clients || []);
const mockUsers = clone(brsMocks.users || []);

const mockResponse = (data) => Promise.resolve({ data });

const paginate = (items, page = 1, pageSize = 1000) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const size = Math.max(1, Number(pageSize) || 1000);
    const start = (currentPage - 1) * size;

    return {
        items: items.slice(start, start + size),
        pagination: { page: currentPage, pageSize: size, total: items.length },
    };
};

const userFullName = (user) => (
    [user?.lastName, user?.firstName, user?.middleName].filter(Boolean).join(' ').trim()
);

export async function getBrsCategories({ page = 1, pageSize = 1000, isRoot = null, parentId = null } = {}) {
    if (USE_MOCK_DATA) {
        let items = mockCategories;

        if (isRoot === true) {
            items = items.filter((category) => !category.parentCategory);
        } else if (parentId) {
            items = items.filter((category) => category.parentCategory?.id === parentId);
        }

        const { items: categories, pagination } = paginate(items, page, pageSize);
        return mockResponse({ pagination, categories });
    }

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
    if (USE_MOCK_DATA) {
        const { items: clients, pagination } = paginate(mockClients, page, pageSize);
        return mockResponse({ pagination, clients });
    }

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
    if (USE_MOCK_DATA) {
        return mockResponse({ pagination: null, checks: [] });
    }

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
    if (USE_MOCK_DATA) {
        return mockResponse({ pagination: null, transactions: [] });
    }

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
    if (USE_MOCK_DATA) {
        return mockResponse(mockCategories.find((category) => category.id === id) || null);
    }

    return axiosInstance.get(`${base}/categories/${encodeURIComponent(id)}`);
}

export function createBrsCategory(payload) {
    if (USE_MOCK_DATA) {
        const parent = payload.parentCategoryId
            ? mockCategories.find((category) => category.id === payload.parentCategoryId)
            : null;
        const now = new Date().toISOString();
        const category = {
            id: crypto.randomUUID(),
            name: payload.name,
            parentCategory: parent ? { id: parent.id, name: parent.name } : null,
            score: payload.isGroup ? null : (payload.score ?? null),
            isActive: payload.isActive ?? true,
            scoreLifeTime: payload.isGroup ? 0 : (payload.scoreLifeTime ?? 0),
            createdAt: now,
            updatedAt: now,
            isGroup: Boolean(payload.isGroup),
            managers: [],
        };

        mockCategories.push(category);
        return mockResponse(category);
    }

    return axiosInstance.post(`${base}/categories`, payload);
}

export function updateBrsCategory(id, payload) {
    if (USE_MOCK_DATA) {
        const category = mockCategories.find((item) => item.id === id);
        if (!category) return mockResponse(null);

        if (payload.name !== undefined) category.name = payload.name;
        if (payload.isActive !== undefined) category.isActive = payload.isActive;
        if (payload.score !== undefined) category.score = payload.score;
        if (payload.scoreLifeTime !== undefined) category.scoreLifeTime = payload.scoreLifeTime;
        category.updatedAt = new Date().toISOString();

        return mockResponse(category);
    }

    return axiosInstance.put(`${base}/categories/${encodeURIComponent(id)}`, payload);
}

export function updateBrsCategoryManagers(id, managers) {
    if (USE_MOCK_DATA) {
        const category = mockCategories.find((item) => item.id === id);
        if (!category) return mockResponse(null);

        category.managers = (managers || [])
            .map((managerId) => mockUsers.find((user) => user.id === managerId))
            .filter(Boolean);
        category.updatedAt = new Date().toISOString();

        return mockResponse(category);
    }

    return axiosInstance.put(`${base}/categories/${encodeURIComponent(id)}/managers`, { managers });
}

export function searchBrsUsers(partOfName, page = 1, pageSize = 10) {
    if (USE_MOCK_DATA) {
        const query = String(partOfName || '').trim().toLocaleLowerCase('ru-RU');
        const matched = query
            ? mockUsers.filter((user) => userFullName(user).toLocaleLowerCase('ru-RU').includes(query))
            : mockUsers;
        const { items: entities, pagination } = paginate(matched, page, pageSize);

        return mockResponse({
            entities,
            page: pagination.page,
            pageSize: pagination.pageSize,
            total: pagination.total,
            countPages: Math.ceil(pagination.total / pagination.pageSize),
        });
    }

    return axiosInstance.get(
        `/api/users/user/by-part-of-name/${encodeURIComponent(partOfName)}/${page}/${pageSize}`,
    );
}

export function createBrsClient(payload) {
    if (USE_MOCK_DATA) {
        const client = {
            id: crypto.randomUUID(),
            name: payload.name,
            key: payload.key,
            isActive: payload.isActive ?? true,
        };

        mockClients.push(client);
        return mockResponse(client);
    }

    return axiosInstance.post(`${base}/clients`, payload);
}

export function updateBrsClient(id, payload) {
    if (USE_MOCK_DATA) {
        const client = mockClients.find((item) => item.id === id);
        if (!client) return mockResponse(null);

        if (payload.name !== undefined) client.name = payload.name;
        if (payload.key !== undefined) client.key = payload.key;
        if (payload.isActive !== undefined) client.isActive = payload.isActive;

        return mockResponse(client);
    }

    return axiosInstance.put(`${base}/clients/${encodeURIComponent(id)}`, payload);
}

export function deleteBrsClient(id) {
    if (USE_MOCK_DATA) {
        const index = mockClients.findIndex((client) => client.id === id);
        if (index >= 0) mockClients.splice(index, 1);
        return mockResponse(null);
    }

    return axiosInstance.delete(`${base}/clients/${encodeURIComponent(id)}`);
}
