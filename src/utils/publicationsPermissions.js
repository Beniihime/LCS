import { USE_MOCK_DATA } from '@/config/mockRuntime.js';

export const PUBLICATION_RESOURCES = Object.freeze({
    AUTHOR: 'Publications_Author',
    ADMIN: 'Publications_Admin',
    DIRECTOR_INSTITUTE: 'Publications_Director_Institute',
    DIRECTOR_UMU: 'Publications_Director_UMU',
    DIRECTOR_LIBRARY: 'Publications_Director_Library',
    DIRECTOR_OD: 'Publications_Director_OD',
    DIRECTOR_NR_I_CT: 'Publications_Director_NR_I_CT',
    DIRECTOR_RIO: 'Publications_Director_RIO',
    HEAD_OF_DEPARTMENT: 'Publications_Head_Of_Department',
});

export const PUBLICATION_DIRECTOR_RESOURCES = [
    PUBLICATION_RESOURCES.DIRECTOR_UMU,
    PUBLICATION_RESOURCES.DIRECTOR_LIBRARY,
    PUBLICATION_RESOURCES.DIRECTOR_OD,
    PUBLICATION_RESOURCES.DIRECTOR_NR_I_CT,
    PUBLICATION_RESOURCES.DIRECTOR_RIO,
];

const ALL_RESOURCES = Object.values(PUBLICATION_RESOURCES);
const ALL_ACTIONS = ['Read', 'Create', 'Update', 'Delete'];

const has = (store, resource, action) => (
    USE_MOCK_DATA || Boolean(store?.hasPermission?.(resource, action))
);

export const canCreatePublication = (store) => (
    has(store, PUBLICATION_RESOURCES.AUTHOR, 'Create')
    || has(store, PUBLICATION_RESOURCES.ADMIN, 'Create')
);

export const canUpdatePublication = (store) => (
    has(store, PUBLICATION_RESOURCES.AUTHOR, 'Update')
    || has(store, PUBLICATION_RESOURCES.ADMIN, 'Update')
);

export const canUpdatePublicationsAsAdmin = (store) => has(store, PUBLICATION_RESOURCES.ADMIN, 'Update');

export const canDeletePublication = (store) => (
    has(store, PUBLICATION_RESOURCES.AUTHOR, 'Delete')
    || has(store, PUBLICATION_RESOURCES.ADMIN, 'Delete')
);

export const canManagePublicationFormats = (store) => (
    has(store, PUBLICATION_RESOURCES.ADMIN, 'Create')
    || has(store, PUBLICATION_RESOURCES.ADMIN, 'Update')
);

export const canCreatePublicationFormats = (store) => has(store, PUBLICATION_RESOURCES.ADMIN, 'Create');

export const canUpdatePublicationFormats = (store) => has(store, PUBLICATION_RESOURCES.ADMIN, 'Update');

export const canReadAdminPublications = (store) => has(store, PUBLICATION_RESOURCES.ADMIN, 'Read');

export const canViewPackageDetails = (store) => (
    has(store, PUBLICATION_RESOURCES.ADMIN, 'Read')
    || PUBLICATION_DIRECTOR_RESOURCES.some((resource) => has(store, resource, 'Read'))
    || has(store, PUBLICATION_RESOURCES.DIRECTOR_INSTITUTE, 'Read')
);

export const canReadPublicationsByRole = (store) => (
    has(store, PUBLICATION_RESOURCES.ADMIN, 'Read')
    || PUBLICATION_DIRECTOR_RESOURCES.some((resource) => has(store, resource, 'Read'))
    || has(store, PUBLICATION_RESOURCES.DIRECTOR_INSTITUTE, 'Read')
    || has(store, PUBLICATION_RESOURCES.HEAD_OF_DEPARTMENT, 'Read')
);

export const canReadInstitutes = (store) => (
    has(store, PUBLICATION_RESOURCES.ADMIN, 'Read')
    || has(store, PUBLICATION_RESOURCES.DIRECTOR_INSTITUTE, 'Read')
);

export const canReadAcademicDepartments = (store) => (
    has(store, PUBLICATION_RESOURCES.ADMIN, 'Read')
    || has(store, PUBLICATION_RESOURCES.DIRECTOR_INSTITUTE, 'Read')
    || has(store, PUBLICATION_RESOURCES.HEAD_OF_DEPARTMENT, 'Read')
);

export const canReadReviewDepartments = (store) => has(store, PUBLICATION_RESOURCES.ADMIN, 'Read');

export const canUpdatePublicationStatementAsHead = (store) => (
    has(store, PUBLICATION_RESOURCES.HEAD_OF_DEPARTMENT, 'Update')
);

export const canAccessPublications = (store) => (
    ALL_RESOURCES.some((resource) => ALL_ACTIONS.some((action) => has(store, resource, action)))
);
