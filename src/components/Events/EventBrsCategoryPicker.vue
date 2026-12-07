<template>
    <div class="event-brs-category">
        <div class="event-brs-category-trigger">
            <Button
                type="button"
                :label="selectedLabel"
                :severity="modelValue ? 'secondary' : 'primary'"
                :outlined="!modelValue"
                icon="pi pi-sitemap"
                class="event-brs-category-button"
                @click="open"
            />
            <Button
                v-if="modelValue"
                type="button"
                icon="pi pi-times"
                text
                severity="secondary"
                aria-label="Очистить категорию"
                @click="clear"
            />
        </div>

        <Dialog
            v-model:visible="visible"
            modal
            header="Категория БРС"
            :style="{ width: 'min(94vw, 34rem)' }"
            @show="loadRoot"
        >
            <p class="event-brs-category-hint">Выберите конечную категорию (без подкатегорий).</p>
            <div v-if="loadingRoot" class="event-brs-category-empty">Загрузка...</div>
            <div v-else-if="!nodes.length" class="event-brs-category-empty">Категории не найдены</div>
            <Tree
                v-else
                :value="nodes"
                class="event-brs-category-tree"
                @node-expand="onExpand"
            >
                <template #default="{ node }">
                    <span
                        class="event-brs-category-node"
                        :class="{ 'event-brs-category-node--leaf': !node.data?.isGroup }"
                        @click="selectNode(node)"
                    >
                        <i :class="node.data?.isGroup ? 'pi pi-folder' : 'pi pi-tag'" aria-hidden="true"></i>
                        <span>{{ node.label }}</span>
                    </span>
                </template>
            </Tree>
        </Dialog>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import Tree from 'primevue/tree';

import { getBrsCategories } from '@/api/brs.js';

const modelValue = defineModel({ type: Object, default: null });

const visible = ref(false);
const loadingRoot = ref(false);
const loaded = ref(false);
const nodes = ref([]);

const selectedLabel = computed(() => {
    if (modelValue.value?.name) return modelValue.value.name;
    if (modelValue.value?.id) return 'Категория выбрана';
    return 'Выбрать категорию';
});

const toNode = (category) => {
    const isGroup = Boolean(category.isGroup);
    return {
        key: category.id,
        label: category.name ?? '',
        data: {
            id: category.id,
            name: category.name ?? '',
            isGroup,
        },
        leaf: !isGroup,
        children: [],
    };
};

const loadRoot = async () => {
    if (loaded.value) return;

    loadingRoot.value = true;
    try {
        const response = await getBrsCategories({ page: 1, pageSize: 1000, isRoot: true });
        nodes.value = (response.data?.categories ?? []).map(toNode);
        loaded.value = true;
    } catch {
        nodes.value = [];
    } finally {
        loadingRoot.value = false;
    }
};

const onExpand = async (node) => {
    if (!node?.data?.isGroup || node.children?.length) return;

    try {
        const response = await getBrsCategories({ page: 1, pageSize: 1000, parentId: node.key });
        node.children = (response.data?.categories ?? []).map(toNode);
    } catch {
        node.children = [];
    }
};

const selectNode = (node) => {
    if (node?.data?.isGroup) return;
    modelValue.value = { id: node.data.id, name: node.data.name };
    visible.value = false;
};

const open = () => {
    visible.value = true;
    loadRoot();
};

const clear = () => {
    modelValue.value = null;
};
</script>

<style scoped>
.event-brs-category-trigger {
    display: flex;
    align-items: center;
    gap: 0.35rem;
}

.event-brs-category-button {
    min-height: 2.5rem;
}

.event-brs-category-hint {
    margin: 0 0 0.75rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-brs-category-empty {
    padding: 1rem;
    text-align: center;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-brs-category-tree {
    max-height: min(55vh, 420px);
    overflow: auto;
}

.event-brs-category-node {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    cursor: default;
}

.event-brs-category-node--leaf {
    cursor: pointer;
}

.event-brs-category-node--leaf:hover {
    color: var(--p-primary-color);
}
</style>
