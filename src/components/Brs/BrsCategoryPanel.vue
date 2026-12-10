<template>
    <section class="brs-panel">
        <div class="brs-panel-head">
            <div class="brs-panel-copy">
                <h2>Категории и баллы</h2>
                <p>Группы объединяют категории. Баллы и срок жизни задаются только категориям.</p>
            </div>
            <div class="brs-panel-actions">
                <Tag
                    :value="query ? `${resultCount} найдено` : `${loadedCount} загружено`"
                    severity="secondary"
                />
                <Button
                    label="Развернуть"
                    icon="pi pi-angle-double-down"
                    severity="secondary"
                    text
                    size="small"
                    @click="handleExpandAll"
                />
                <Button
                    label="Свернуть"
                    icon="pi pi-angle-double-up"
                    severity="secondary"
                    text
                    size="small"
                    @click="handleCollapseAll"
                />
                <Button
                    v-if="canCreate"
                    label="Добавить группу"
                    icon="pi pi-plus"
                    size="small"
                    @click="$emit('create', null, true)"
                />
            </div>
        </div>

        <div class="brs-tree-toolbar">
            <label v-if="canUpdate && selectableKeys.length" class="brs-select-all">
                <input
                    type="checkbox"
                    :checked="allSelected"
                    :indeterminate="selectedCount > 0 && !allSelected"
                    aria-label="Выбрать все категории"
                    @change="toggleSelectAll"
                />
                <span>Все</span>
            </label>
            <div class="brs-search">
                <i class="pi pi-search"></i>
                <input
                    v-model="searchQuery"
                    type="search"
                    placeholder="Найти категорию…"
                    aria-label="Поиск категорий"
                />
                <button
                    v-if="searchQuery"
                    type="button"
                    class="brs-search-clear"
                    aria-label="Очистить поиск"
                    @click="searchQuery = ''"
                >
                    <i class="pi pi-times"></i>
                </button>
            </div>
        </div>

        <div v-if="selectedCount" class="brs-bulk-bar">
            <span><strong>{{ selectedCount }}</strong> выбрано</span>
            <div class="brs-bulk-actions">
                <Button label="Активировать" icon="pi pi-check-circle" size="small" text @click="applyBulk('activate')" />
                <Button label="Выключить" icon="pi pi-ban" size="small" text severity="secondary" @click="applyBulk('deactivate')" />
                <Button label="Сбросить" icon="pi pi-undo" size="small" text severity="secondary" @click="applyBulk('reset')" />
                <Button icon="pi pi-times" size="small" text rounded aria-label="Снять выбор" @click="clearSelection" />
            </div>
        </div>

        <div v-if="loading" class="brs-skeleton-list" aria-label="Загрузка категорий">
            <Skeleton v-for="index in 5" :key="index" height="4.25rem" border-radius="14px" />
        </div>

        <div v-else-if="error" class="brs-state brs-state--error">
            <span class="brs-state-icon"><i class="pi pi-exclamation-triangle"></i></span>
            <strong>Категории не загрузились</strong>
            <p>{{ errorDetail || 'Проверьте соединение и попробуйте снова.' }}</p>
            <Button label="Повторить" icon="pi pi-refresh" outlined @click="$emit('retry')" />
        </div>

        <div v-else-if="!nodes.length" class="brs-state">
            <span class="brs-state-icon"><i class="pi pi-folder-open"></i></span>
            <strong>Категорий пока нет</strong>
            <p>Создайте первую группу, чтобы начать настраивать баллы.</p>
            <Button
                v-if="canCreate"
                label="Создать группу"
                icon="pi pi-plus"
                @click="$emit('create', null, true)"
            />
        </div>

        <div v-else-if="query && !filteredNodes.length" class="brs-state brs-state--compact">
            <span class="brs-state-icon"><i class="pi pi-search"></i></span>
            <strong>Ничего не найдено</strong>
            <p>Попробуйте другое название или очистите поиск.</p>
            <Button
                label="Очистить поиск"
                icon="pi pi-times"
                severity="secondary"
                outlined
                @click="searchQuery = ''"
            />
        </div>

        <div v-else class="brs-tree" role="tree">
            <BrsCategoryNode
                v-for="node in filteredNodes"
                :key="node.key"
                :node="node"
                :expanded-keys="effectiveExpandedKeys"
                :editing-keys="editingKeys"
                :dirty-keys="dirtyKeys"
                :failed-keys="failedKeys"
                :selected-keys="selectedKeys"
                :can-update="canUpdate"
                :can-create="canCreate"
                @toggle="handleToggle"
                @toggle-select="toggleSelect"
                @edit="startEdit"
                @done="stopEdit"
                @reset="resetNode"
                @create="(parent, isGroup) => $emit('create', parent, isGroup)"
            />
        </div>

        <p class="brs-panel-hint">
            <i class="pi pi-info-circle"></i>
            Изменения копятся локально. Сохраните их кнопкой в шапке или сбросьте у строки.
        </p>
    </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
    nodes: { type: Array, default: () => [] },
    loadedCount: { type: Number, default: 0 },
    expandedKeys: { type: Object, default: () => ({}) },
    dirtyKeys: { type: Set, default: () => new Set() },
    failedKeys: { type: Set, default: () => new Set() },
    loading: { type: Boolean, default: false },
    error: { type: Boolean, default: false },
    errorDetail: { type: String, default: '' },
    canUpdate: { type: Boolean, default: false },
    canCreate: { type: Boolean, default: false },
});

const emit = defineEmits(['toggle', 'expand-all', 'collapse-all', 'create', 'reset', 'retry', 'bulk-action']);

const editingKeys = ref(new Set());
const selectedKeys = ref(new Set());
const searchQuery = ref('');
const query = computed(() => searchQuery.value.trim().toLocaleLowerCase('ru-RU'));
const searchExpandedKeys = ref({});

const filterNodes = (nodes) => {
    if (!query.value) return nodes;

    return nodes.flatMap((node) => {
        const children = node.children ? filterNodes(node.children) : [];
        const matches = String(node.data?.name || '')
            .toLocaleLowerCase('ru-RU')
            .includes(query.value);

        if (!matches && !children.length) return [];

        return [{ ...node, children: matches ? node.children : children }];
    });
};

const filteredNodes = computed(() => filterNodes(props.nodes));

const countNodes = (nodes) => nodes.reduce(
    (total, node) => total + 1 + countNodes(node.children || []),
    0,
);
const resultCount = computed(() => countNodes(filteredNodes.value));

const collectCategoryKeys = (nodes, keys = []) => {
    nodes.forEach((node) => {
        if (node.data?.isGroup) collectCategoryKeys(node.children || [], keys);
        else keys.push(node.key);
    });
    return keys;
};

const selectableKeys = computed(() => collectCategoryKeys(filteredNodes.value));
const selectedCount = computed(() => selectedKeys.value.size);
const allSelected = computed(() => (
    selectableKeys.value.length > 0
    && selectableKeys.value.every((key) => selectedKeys.value.has(key))
));

const toggleSelect = (node) => {
    const next = new Set(selectedKeys.value);
    if (next.has(node.key)) next.delete(node.key);
    else next.add(node.key);
    selectedKeys.value = next;
};

const toggleSelectAll = () => {
    selectedKeys.value = allSelected.value
        ? new Set()
        : new Set(selectableKeys.value);
};

const clearSelection = () => {
    selectedKeys.value = new Set();
};

const applyBulk = (action) => {
    if (!selectedKeys.value.size) return;

    emit('bulk-action', { action, keys: [...selectedKeys.value] });
    clearSelection();
};

const collectGroupKeys = (nodes, keys = {}) => {
    nodes.forEach((node) => {
        if (!node.data?.isGroup) return;
        keys[node.key] = true;
        collectGroupKeys(node.children || [], keys);
    });
    return keys;
};

const effectiveExpandedKeys = computed(() => (
    query.value ? searchExpandedKeys.value : props.expandedKeys
));

watch(query, (value) => {
    searchExpandedKeys.value = value ? collectGroupKeys(filteredNodes.value) : {};
});

const handleToggle = (node) => {
    if (!query.value) {
        emit('toggle', node);
        return;
    }

    const next = { ...searchExpandedKeys.value };
    if (next[node.key]) delete next[node.key];
    else next[node.key] = true;
    searchExpandedKeys.value = next;
};

const handleExpandAll = () => {
    if (!query.value) {
        emit('expand-all');
        return;
    }

    searchExpandedKeys.value = collectGroupKeys(filteredNodes.value);
};

const handleCollapseAll = () => {
    if (!query.value) {
        emit('collapse-all');
        return;
    }

    searchExpandedKeys.value = {};
};

const startEdit = (node) => {
    editingKeys.value.add(node.key);
};

const stopEdit = (node) => {
    if (node?.data) {
        node.data.name = String(node.data.name ?? '').replace(/\s+/g, ' ').trim();
    }

    editingKeys.value.delete(node.key);
    editingKeys.value = new Set(editingKeys.value);
};

const resetNode = (node) => {
    emit('reset', node);
    stopEdit(node);
};

watch(() => props.nodes, () => {
    editingKeys.value = new Set();
    selectedKeys.value = new Set();
});
</script>
