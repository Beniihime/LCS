export const BRS_CATEGORY_RESOURCE = 'Brs_Category_Manage';
export const BRS_CLIENT_RESOURCE = 'Brs_Client_Manage';

export const canReadBrsCategories = (permissionStore) => (
    permissionStore.hasPermission(BRS_CATEGORY_RESOURCE, 'Read')
);

export const canReadBrsClients = (permissionStore) => (
    permissionStore.hasPermission(BRS_CLIENT_RESOURCE, 'Read')
);

export const canAccessBrs = (permissionStore) => (
    canReadBrsCategories(permissionStore) || canReadBrsClients(permissionStore)
);
