export const buildUserFullName = (user) => (
    [user?.lastName, user?.firstName, user?.middleName]
        .filter(Boolean)
        .join(' ')
        .trim()
);

export const managerOptionFromUser = (user) => ({
    id: user.id,
    fullName: user.fullName || buildUserFullName(user) || user.id,
});

export const toCategoryModel = (category) => ({
    id: category.id,
    parentId: category.parentCategory?.id ?? null,
    name: category.name ?? '',
    score: category.score ?? null,
    isActive: Boolean(category.isActive),
    scoreLifeTime: category.scoreLifeTime ?? null,
    createdAt: category.createdAt ?? null,
    updatedAt: category.updatedAt ?? null,
    managers: Array.isArray(category.managers) ? category.managers : [],
    responsibleIds: (category.managers || []).map((manager) => manager.id),
    isGroup: Boolean(category.isGroup),
});

export const createCategoryNode = (category, parentId = null) => {
    const isGroup = Boolean(category.isGroup);

    return {
        key: category.id,
        data: {
            ...toCategoryModel(category),
            parentId: parentId ?? category.parentCategory?.id ?? null,
        },
        loaded: !isGroup,
        leaf: !isGroup,
    };
};

export const findCategoryNode = (nodes, id) => {
    for (const node of nodes || []) {
        if (node.key === id || node.data?.id === id) {
            return node;
        }

        const found = findCategoryNode(node.children, id);
        if (found) return found;
    }

    return null;
};

export const collectCategoryNodes = (nodes, acc = []) => {
    (nodes || []).forEach((node) => {
        acc.push(node);
        collectCategoryNodes(node.children, acc);
    });

    return acc;
};

export const snapshotCategory = (data) => ({
    name: data.name,
    score: data.score,
    isActive: data.isActive,
    scoreLifeTime: data.scoreLifeTime,
    responsibleIds: [...(data.responsibleIds || [])],
    managers: [...(data.managers || [])],
});

export const toClientModel = (client) => ({
    id: client.id,
    name: client.name ?? '',
    key: client.key ?? '',
    isActive: Boolean(client.isActive),
    createdAt: client.createdAt ?? null,
});

export const snapshotClient = (client) => ({
    name: client.name,
    key: client.key,
    isActive: client.isActive,
});
