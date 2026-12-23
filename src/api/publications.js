import qs from 'qs';
import axiosInstance from '@/utils/axios.js';
import { publicationsMocks, USE_MOCK_DATA } from '@/config/mockRuntime.js';

const base = '/api/publications';
const listSerializer = (params) => qs.stringify(params, { allowDots: true });

const normalizeListResponse = (data) => ({
    items: Array.isArray(data?.entities) ? data.entities : [],
    pagination: {
        page: data?.page ?? 1,
        pageSize: data?.pageSize ?? 10,
        countPages: data?.countPages ?? 0,
        countEntities: data?.countEntities ?? 0,
    },
});

const mockResponse = (data) => Promise.resolve({ data });

const assertMocks = () => {
    if (!publicationsMocks) throw new Error('Моки публикаций не подключены');
};

export async function getPublications({ page = 1, pageSize = 10, filters = {} } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(publicationsMocks.getPublications({ page, pageSize, filters })));
    }

    const { data } = await axiosInstance.get(base, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            Filters: filters,
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublication(id) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.getPublication(id));
    }

    const { data } = await axiosInstance.get(`${base}/${id}`);
    return { data };
}

export async function createPublication(payload) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.createPublication(payload));
    }

    const { data } = await axiosInstance.post(base, payload);
    return { data };
}

export function buildPublicationUpdateMask(payload = {}) {
    const map = {
        title: 'title',
        publicationTypeId: 'publication_type_id',
        packageId: 'package_id',
        numberOfPages: 'number_of_pages',
        month: 'month',
    };

    return Object.keys(map)
        .filter((key) => payload[key] !== undefined)
        .map((key) => map[key])
        .join(',');
}

export async function updatePublication(id, payload, updateMask = buildPublicationUpdateMask(payload)) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.updatePublication(id, payload));
    }

    const { data } = await axiosInstance.put(`${base}/${id}`, payload, {
        params: updateMask ? { updateMask } : undefined,
    });
    return { data };
}

export async function updatePublicationStatement(id, statement) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.updatePublicationStatement(id, statement));
    }

    const { data } = await axiosInstance.put(`${base}/${id}/statement`, { statement });
    return { data };
}

export async function addPublicationFormatType(publicationId, formatType) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.addPublicationFormatType(publicationId, formatType));
    }

    const { data } = await axiosInstance.post(`${base}/${publicationId}/format-types`, { formatType });
    return { data };
}

export async function updatePublicationFormatType(publicationId, id, formatType) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.updatePublicationFormatType(publicationId, id, formatType));
    }

    const { data } = await axiosInstance.put(`${base}/${publicationId}/format-types/${id}`, { formatType });
    return { data };
}

export async function addTargetGroupDirection(publicationId, code) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.addTargetGroupDirection(publicationId, code));
    }

    const { data } = await axiosInstance.post(`${base}/${publicationId}/target-group-directions`, { code });
    return { data };
}

export async function deleteTargetGroupDirection(publicationId, id) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.deleteTargetGroupDirection(publicationId, id));
    }

    const { data } = await axiosInstance.delete(`${base}/${publicationId}/target-group-directions/${id}`);
    return { data };
}

export async function addPublicationAuthor(publicationId, payload) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.addPublicationAuthor(publicationId, payload));
    }

    const { data } = await axiosInstance.post(`${base}/${publicationId}/authors`, payload);
    return { data };
}

export async function updatePublicationAuthor(publicationId, authorId, payload) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.updatePublicationAuthor(publicationId, authorId, payload));
    }

    const { data } = await axiosInstance.put(`${base}/${publicationId}/authors/${authorId}`, payload);
    return { data };
}

export async function deletePublicationAuthor(publicationId, authorId) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.deletePublicationAuthor(publicationId, authorId));
    }

    const { data } = await axiosInstance.delete(`${base}/${publicationId}/authors/${authorId}`);
    return { data };
}

export async function addAcademicSubject(publicationId, title) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.addAcademicSubject(publicationId, title));
    }

    const { data } = await axiosInstance.post(`${base}/${publicationId}/academic-subjects`, { title });
    return { data };
}

export async function deleteAcademicSubject(publicationId, id) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.deleteAcademicSubject(publicationId, id));
    }

    const { data } = await axiosInstance.delete(`${base}/${publicationId}/academic-subjects/${id}`);
    return { data };
}

export async function getPublicationPackages({ page = 1, pageSize = 10, filters = {}, includes = {} } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(publicationsMocks.getInstitutePackages({ page, pageSize, filters, includes })));
    }

    const { data } = await axiosInstance.get(`${base}/packages`, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            Filters: filters,
            Includes: includes,
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublicationInstitutes({ page = 1, pageSize = 10, filters = {}, includes = {} } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(publicationsMocks.getInstitutes({ page, pageSize, filters, includes })));
    }

    const { data } = await axiosInstance.get(`${base}/institutes`, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            Filters: filters,
            Includes: includes,
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublicationAcademicDepartments({ page = 1, pageSize = 10, filters = {}, includes = {} } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(
            publicationsMocks.getAcademicDepartments({ page, pageSize, filters, includes }),
        ));
    }

    const { data } = await axiosInstance.get(`${base}/academic-departments`, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            Filters: filters,
            Includes: includes,
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublicationTypes({ page = 1, pageSize = 100, title = '' } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(publicationsMocks.getPublicationTypes({ page, pageSize, title })));
    }

    const { data } = await axiosInstance.get(`${base}/publication-types`, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            ...(title ? { Title: title } : {}),
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublicationReviewDepartments({ page = 1, pageSize = 100, filters = {}, includes = {} } = {}) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(
            publicationsMocks.getReviewDepartments({ page, pageSize, filters, includes }),
        ));
    }

    const { data } = await axiosInstance.get(`${base}/review-departments`, {
        params: {
            Pagination: { Page: page, PageSize: pageSize },
            Filters: filters,
            Includes: includes,
        },
        paramsSerializer: listSerializer,
    });
    return { data: normalizeListResponse(data) };
}

export async function getPublicationMonths() {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.getMonths());
    }

    const { data } = await axiosInstance.get(`${base}/months`);
    return { data: Array.isArray(data) ? data : [] };
}

export async function getPublicationFormatTypes() {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(publicationsMocks.getFormatTypes());
    }

    const { data } = await axiosInstance.get(`${base}/format-types`);
    return { data: Array.isArray(data) ? data : [] };
}

export async function searchPublicationUsers(partOfName, page = 1, pageSize = 10) {
    if (USE_MOCK_DATA) {
        assertMocks();
        return mockResponse(normalizeListResponse(publicationsMocks.searchUsers(partOfName, page, pageSize)));
    }

    const { data } = await axiosInstance.get(
        `/api/users/user/by-part-of-name/${encodeURIComponent(partOfName)}/${page}/${pageSize}`,
    );
    return { data: normalizeListResponse(data) };
}
