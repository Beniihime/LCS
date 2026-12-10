import { computed, reactive, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import {
    getBrsCategories,
    createBrsCategory,
    updateBrsCategory,
    updateBrsCategoryManagers,
} from '@/api/brs.js';
import {
    createCategoryNode,
    findCategoryNode,
    collectCategoryNodes,
    snapshotCategory,
} from '@/utils/brsTree.js';

const isSameIdSet = (left = [], right = []) => {
    const leftSet = new Set(left);
    const rightSet = new Set(right);

    if (leftSet.size !== rightSet.size) return false;

    for (const id of leftSet) {
        if (!rightSet.has(id)) return false;
    }

    return true;
};

const buildCategoryPayload = (data, snapshot) => {
    const payload = {};

    if (!snapshot) return payload;

    const name = String(data.name ?? '').trim();

    if (name !== snapshot.name) payload.name = name;
    if (Boolean(data.isActive) !== Boolean(snapshot.isActive)) payload.isActive = Boolean(data.isActive);

    if (!data.isGroup) {
        if (Number(data.score ?? 0) !== Number(snapshot.score ?? 0)) payload.score = data.score;
        if (Number(data.scoreLifeTime ?? 0) !== Number(snapshot.scoreLifeTime ?? 0)) {
            payload.scoreLifeTime = data.scoreLifeTime;
        }
    }

    return payload;
};

export function useBrsCategories() {
    const toast = useToast();
    const rootNodes = ref([]);
    const expandedKeys = ref({});
    const loading = ref(false);
    const treeLoading = ref(false);
    const error = ref(false);
    const errorDetail = ref('');
    const saving = ref(false);
    const snapshots = reactive(new Map());

    const loadedNodes = computed(() => collectCategoryNodes(rootNodes.value));
    const loadedCategoriesCount = computed(() => loadedNodes.value.length);
    const dirtyNodes = computed(() => loadedNodes.value.filter((node) => hasNodeChanges(node)));
    const dirtyCount = computed(() => dirtyNodes.value.length);
    const dirtyKeys = computed(() => new Set(dirtyNodes.value.map((node) => node.key)));

    const setSnapshot = (data) => {
        snapshots.set(data.id, snapshotCategory(data));
    };

    const hasNodeChanges = (node) => {
        const snapshot = snapshots.get(node.data?.id);
        if (!snapshot) return false;

        return Object.keys(buildCategoryPayload(node.data, snapshot)).length > 0
            || !isSameIdSet(node.data.responsibleIds, snapshot.responsibleIds);
    };

    const isNodeDirty = (node) => Boolean(node?.key && dirtyKeys.value.has(node.key));

    const loadRoots = async () => {
        loading.value = true;
        error.value = false;
        errorDetail.value = '';

        try {
            const response = await getBrsCategories({ page: 1, pageSize: 1000, isRoot: true });
            rootNodes.value = (response.data?.categories || []).map((category) => createCategoryNode(category));
            snapshots.clear();
            rootNodes.value.forEach((node) => setSnapshot(node.data));
            expandedKeys.value = {};
        } catch (requestError) {
            error.value = true;
            errorDetail.value = getApiErrorMessage(requestError);
            toast.add({
                severity: 'error',
                summary: 'Не удалось загрузить категории',
                detail: errorDetail.value,
                life: 4000,
            });
        } finally {
            loading.value = false;
        }
    };

    const loadChildren = async (node) => {
        if (!node || !node.data?.isGroup || node.loaded || node.loading) return;

        node.loading = true;
        treeLoading.value = true;

        try {
            const response = await getBrsCategories({ page: 1, pageSize: 1000, parentId: node.key });
            const children = (response.data?.categories || []).map((category) => createCategoryNode(category, node.key));
            node.children = children;
            node.loaded = true;
            node.leaf = false;
            rootNodes.value = [...rootNodes.value];
            children.forEach((child) => setSnapshot(child.data));
        } catch (requestError) {
            node.loaded = false;
            node.leaf = false;
            toast.add({
                severity: 'error',
                summary: 'Не удалось загрузить подкатегории',
                detail: getApiErrorMessage(requestError),
                life: 4000,
            });
        } finally {
            node.loading = false;
            treeLoading.value = false;
        }
    };

    const expandNode = async (node) => {
        if (!node?.data?.isGroup) return;

        if (!node.loaded) {
            await loadChildren(node);
        }

        if (!node.loaded) return;

        expandedKeys.value = { ...expandedKeys.value, [node.key]: true };
    };

    const collapseNode = (node) => {
        if (!node) return;

        const next = { ...expandedKeys.value };
        delete next[node.key];
        expandedKeys.value = next;
    };

    const toggleNode = async (node) => {
        if (!node?.data?.isGroup) return;

        if (expandedKeys.value[node.key]) {
            collapseNode(node);
            return;
        }

        await expandNode(node);
    };

    const expandAll = async () => {
        const walk = async (nodes) => {
            for (const node of nodes) {
                if (!node?.data?.isGroup) continue;

                if (!node.loaded) {
                    await loadChildren(node);
                }

                if (!node.loaded) continue;

                expandedKeys.value = { ...expandedKeys.value, [node.key]: true };

                if (node.children?.length) {
                    await walk(node.children);
                }
            }
        };

        await walk(rootNodes.value);
    };

    const collapseAll = () => {
        expandedKeys.value = {};
    };

    const resetNode = (node) => {
        const snapshot = node?.data?.id ? snapshots.get(node.data.id) : null;
        if (!snapshot) return;

        node.data.name = snapshot.name;
        node.data.score = snapshot.score;
        node.data.isActive = snapshot.isActive;
        node.data.scoreLifeTime = snapshot.scoreLifeTime;
        node.data.responsibleIds = [...snapshot.responsibleIds];
        node.data.managers = [...(snapshot.managers || [])];
    };

    const resetAll = () => {
        loadedNodes.value.forEach(resetNode);
    };

    const validateCategories = () => {
        const namesByParent = new Map();

        for (const node of loadedNodes.value) {
            const data = node.data;
            const name = String(data.name ?? '').trim();

            if (!name) {
                return data.isGroup
                    ? 'Название группы не может быть пустым.'
                    : 'Название категории не может быть пустым.';
            }

            if (!data.isGroup && !isValidScore(data.score)) {
                return `Для категории «${name}» укажите баллы от 0 до 1000.`;
            }

            if (!data.isGroup && !isValidScoreLifeTime(data.scoreLifeTime)) {
                return `Для категории «${name}» укажите срок жизни баллов целым неотрицательным числом.`;
            }

            const parentKey = data.parentId ?? '__root__';
            const siblingNames = namesByParent.get(parentKey) || new Set();
            const normalizedName = name.toLocaleLowerCase('ru-RU');

            if (siblingNames.has(normalizedName)) {
                return `Название «${name}» повторяется на одном уровне.`;
            }

            siblingNames.add(normalizedName);
            namesByParent.set(parentKey, siblingNames);
        }

        return null;
    };

    const hasSiblingWithName = (name, parentId, ignoredId = null) => {
        const normalizedName = String(name ?? '').trim().toLocaleLowerCase('ru-RU');
        const siblings = parentId
            ? findCategoryNode(rootNodes.value, parentId)?.children || []
            : rootNodes.value;

        return siblings.some((node) => (
            node.data.id !== ignoredId
            && String(node.data.name ?? '').trim().toLocaleLowerCase('ru-RU') === normalizedName
        ));
    };

    const validateNewCategory = (payload) => {
        const name = String(payload?.name ?? '').trim();

        if (!name) return 'Название не может быть пустым.';
        if (hasSiblingWithName(name, payload.parentId)) return 'Категория с таким названием уже существует на этом уровне.';

        if (!payload.isGroup && !isValidScore(payload.score)) return 'Баллы должны быть числом от 0 до 1000.';
        if (!payload.isGroup && !isValidScoreLifeTime(payload.scoreLifeTime)) {
            return 'Срок жизни баллов должен быть целым неотрицательным числом.';
        }

        return null;
    };

    const createCategory = async (payload) => {
        const response = await createBrsCategory({
            name: String(payload.name).trim(),
            parentCategoryId: payload.parentId,
            isGroup: payload.isGroup,
            isActive: payload.isActive,
            ...(payload.isGroup ? {} : {
                score: Number(payload.score),
                scoreLifeTime: payload.scoreLifeTime === null || payload.scoreLifeTime === ''
                    ? null
                    : Number(payload.scoreLifeTime),
            }),
        });

        const node = createCategoryNode(response.data, payload.parentId);

        if (payload.parentId) {
            const parentNode = findCategoryNode(rootNodes.value, payload.parentId);

            if (parentNode) {
                parentNode.loaded = false;
                await expandNode(parentNode);
            }
        } else {
            rootNodes.value.push(node);
            setSnapshot(node.data);
        }

        return node;
    };

    const saveSettings = async () => {
        saving.value = true;
        const failed = [];
        let saved = 0;

        try {
            for (const node of dirtyNodes.value) {
                const data = node.data;
                const snapshot = snapshots.get(data.id);
                const payload = buildCategoryPayload(data, snapshot);
                const managersChanged = !isSameIdSet(data.responsibleIds, snapshot.responsibleIds);

                try {
                    if (Object.keys(payload).length) {
                        await updateBrsCategory(data.id, payload);
                    }

                    if (managersChanged) {
                        await updateBrsCategoryManagers(data.id, data.responsibleIds || []);
                    }

                    setSnapshot(data);
                    saved += 1;
                } catch (requestError) {
                    failed.push({ node, error: requestError });
                }
            }
        } finally {
            saving.value = false;
        }

        return { saved, failed };
    };

    return {
        rootNodes,
        expandedKeys,
        loading,
        treeLoading,
        error,
        errorDetail,
        saving,
        loadedNodes,
        loadedCategoriesCount,
        dirtyNodes,
        dirtyCount,
        dirtyKeys,
        isNodeDirty,
        loadRoots,
        loadChildren,
        expandNode,
        expandAll,
        collapseAll,
        collapseNode,
        toggleNode,
        resetNode,
        resetAll,
        validateCategories,
        validateNewCategory,
        createCategory,
        saveSettings,
    };
}

const isValidScore = (value) => (
    value !== null
    && value !== undefined
    && value !== ''
    && Number.isFinite(Number(value))
    && Number(value) >= 0
    && Number(value) <= 1000
);

const isValidScoreLifeTime = (value) => (
    value === null
    || value === undefined
    || value === ''
    || (Number.isInteger(Number(value)) && Number(value) >= 0)
);
