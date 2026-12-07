<template>
    <div class="event-tag-picker">
        <button
            type="button"
            class="event-tag-picker-trigger"
            :class="{ 'event-tag-picker-trigger--open': isOpen }"
            @click="togglePanel"
        >
            <span v-if="selectedTags.length" class="event-tag-picker-values">
                <span
                    v-for="tag in selectedTags"
                    :key="tag.id"
                    class="event-tag-picker-chip event-tag-picker-chip--selected"
                >
                    <span class="event-tag-picker-chip-label">{{ tag.title }}</span>
                    <span
                        class="event-tag-picker-chip-remove"
                        role="button"
                        tabindex="0"
                        aria-label="Убрать тег"
                        @click.stop="toggleTag(tag.id)"
                        @keydown.enter.stop.prevent="toggleTag(tag.id)"
                        @keydown.space.stop.prevent="toggleTag(tag.id)"
                    >
                        <i class="pi pi-times" aria-hidden="true"></i>
                    </span>
                </span>
            </span>
            <span v-else class="event-tag-picker-placeholder">{{ placeholder }}</span>

            <i class="pi pi-chevron-down event-tag-picker-chevron" aria-hidden="true"></i>
        </button>

        <Popover
            ref="popoverRef"
            class="event-tag-picker-popover"
            :breakpoints="{ '768px': 'min(94vw, 520px)' }"
            @show="onShow"
            @hide="isOpen = false"
        >
            <div class="event-tag-picker-panel">
                <IconField class="event-tag-picker-search">
                    <InputIcon class="pi pi-search" />
                    <InputText
                        v-model.trim="query"
                        placeholder="Поиск тега"
                        aria-label="Поиск тега"
                        class="w-100"
                    />
                </IconField>

                <div v-if="loading && !loadedTags.length" class="event-tag-picker-empty">Загрузка...</div>
                <div v-else-if="!visibleTags.length" class="event-tag-picker-empty">Теги не найдены</div>

                <div v-else class="event-tag-picker-options">
                    <button
                        v-for="tag in visibleTags"
                        :key="tag.id"
                        type="button"
                        class="event-tag-picker-chip event-tag-picker-option"
                        :class="{ 'event-tag-picker-option--selected': isSelected(tag.id) }"
                        @click="toggleTag(tag.id)"
                    >
                        <i v-if="isSelected(tag.id)" class="pi pi-check" aria-hidden="true"></i>
                        <span class="event-tag-picker-option-label">{{ tag.title }}</span>
                    </button>

                    <button
                        v-if="hasMore"
                        type="button"
                        class="event-tag-picker-chip event-tag-picker-more"
                        :disabled="loading"
                        @click="loadPage()"
                    >
                        <i v-if="loading" class="pi pi-spinner pi-spin" aria-hidden="true"></i>
                        <span v-else>…</span>
                    </button>
                </div>
            </div>
        </Popover>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import Popover from 'primevue/popover';
import { useToast } from 'primevue/usetoast';

import { getTags } from '@/api/events.js';

const props = defineProps({
    modelValue: {
        type: Array,
        default: () => [],
    },
    initialTags: {
        type: Array,
        default: () => [],
    },
    placeholder: {
        type: String,
        default: 'Теги',
    },
});

const emit = defineEmits(['update:modelValue']);

const PAGE_SIZE = 12;
const SEARCH_DELAY = 300;

const toast = useToast();
const popoverRef = ref(null);
const isOpen = ref(false);
const query = ref('');
const loadedTags = ref([]);
const knownTags = reactive(new Map());
const page = ref(1);
const total = ref(0);
const loading = ref(false);
let searchTimer = null;
let requestId = 0;
let skipNextSearch = false;

const isSelected = (tagId) => props.modelValue.includes(tagId);

const selectedTags = computed(() => props.modelValue
    .map((tagId) => knownTags.get(tagId))
    .filter(Boolean));

const hasMore = computed(() => loadedTags.value.length < total.value);

const visibleTags = computed(() => {
    const loadedIds = new Set(loadedTags.value.map((tag) => tag.id));
    const selected = props.modelValue
        .map((tagId) => knownTags.get(tagId))
        .filter((tag) => tag && !loadedIds.has(tag.id));

    return [...loadedTags.value, ...selected];
});

const rememberTags = (tags = []) => {
    tags.forEach((tag) => {
        if (!tag || tag.id == null) return;
        knownTags.set(tag.id, { id: tag.id, title: tag.title ?? '' });
    });
};

const mergeTags = (current, incoming) => {
    const merged = new Map(current.map((tag) => [tag.id, tag]));
    incoming.forEach((tag) => {
        if (tag?.id != null) merged.set(tag.id, tag);
    });

    return [...merged.values()];
};

const showError = () => {
    toast.add({
        severity: 'error',
        summary: 'Ошибка',
        detail: 'Не удалось загрузить теги',
        life: 3500,
    });
};

const loadPage = async ({ reset = false } = {}) => {
    const currentRequest = ++requestId;
    if (reset) {
        page.value = 1;
        loadedTags.value = [];
        total.value = 0;
    }

    loading.value = true;

    try {
        const response = await getTags(query.value.trim(), page.value, PAGE_SIZE);
        if (currentRequest !== requestId) return;

        const entities = Array.isArray(response.entities) ? response.entities : [];
        rememberTags(entities);
        loadedTags.value = reset ? mergeTags([], entities) : mergeTags(loadedTags.value, entities);

        const count = Number(response.countEntities);
        total.value = Number.isFinite(count) && count > 0 ? count : loadedTags.value.length;
        if (!entities.length) total.value = loadedTags.value.length;
        page.value += 1;
    } catch {
        if (currentRequest !== requestId) return;
        total.value = 0;
        showError();
    } finally {
        if (currentRequest === requestId) loading.value = false;
    }
};

const reload = () => {
    window.clearTimeout(searchTimer);
    loadPage({ reset: true });
};

const togglePanel = (event) => {
    popoverRef.value?.toggle(event);
};

const onShow = () => {
    isOpen.value = true;
    if (query.value) {
        skipNextSearch = true;
        query.value = '';
    }
    reload();
};

const toggleTag = (tagId) => {
    const nextValue = isSelected(tagId)
        ? props.modelValue.filter((id) => id !== tagId)
        : [...props.modelValue, tagId];

    emit('update:modelValue', nextValue);
};

watch(() => props.initialTags, rememberTags, { immediate: true, deep: true });

watch(query, () => {
    if (skipNextSearch) {
        skipNextSearch = false;
        return;
    }

    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => loadPage({ reset: true }), SEARCH_DELAY);
});

onBeforeUnmount(() => {
    window.clearTimeout(searchTimer);
});

defineExpose({ selectedTags });
</script>

<style scoped>
.event-tag-picker {
    width: 100%;
}

.event-tag-picker-trigger {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 2.75rem;
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--p-grey-4);
    border-radius: var(--p-border-radius, 8px);
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s ease;
}

.event-tag-picker-trigger:hover,
.event-tag-picker-trigger--open {
    border-color: var(--p-primary-color);
}

.event-tag-picker-values {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 0.35rem;
    min-width: 0;
}

.event-tag-picker-placeholder {
    flex: 1 1 auto;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-tag-picker-chevron {
    flex: 0 0 auto;
    font-size: 0.75rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-tag-picker-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    max-width: 100%;
    padding: 0.35rem 0.65rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    font: inherit;
    font-size: var(--app-font-sm);
    font-weight: 600;
    line-height: 1.1;
}

.event-tag-picker-chip--selected {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, var(--p-grey-4));
    background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-bg-color-1));
}

.event-tag-picker-chip-label,
.event-tag-picker-option-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-tag-picker-chip-remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    cursor: pointer;
}

.event-tag-picker-panel {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.event-tag-picker-search {
    width: 100%;
}

.event-tag-picker-options {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    max-height: min(45vh, 320px);
    overflow-y: auto;
    padding: 0.15rem;
}

.event-tag-picker-option,
.event-tag-picker-more {
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.event-tag-picker-option:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, var(--p-grey-4));
}

.event-tag-picker-option--selected {
    border-color: var(--p-primary-color);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.event-tag-picker-option-label {
    max-width: 13rem;
}

.event-tag-picker-more {
    justify-content: center;
    min-width: 2.5rem;
    font-size: 1rem;
}

.event-tag-picker-empty {
    padding: 1rem;
    border-radius: 10px;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}

:deep(.event-tag-picker-popover) {
    width: min(94vw, 520px);
    max-width: none;
}

:deep(.event-tag-picker-popover .p-popover-content) {
    padding: 0.75rem;
}
</style>
