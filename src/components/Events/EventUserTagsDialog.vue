<template>
    <Dialog
        :visible="visible"
        modal
        :draggable="false"
        :style="{ width: 'min(94vw, 620px)' }"
        header="Мои теги"
        class="event-user-tags-dialog"
        @update:visible="emit('update:visible', $event)"
    >
        <div class="event-user-tags">
            <p class="event-user-tags-hint">
                Отметьте темы, которые вам интересны. Они помогут подобрать мероприятия.
            </p>

            <InputText
                v-model.trim="query"
                placeholder="Поиск тега"
                class="w-100"
            />

            <div v-if="loading" class="event-user-tags-empty">Загрузка...</div>
            <div v-else-if="!tags.length" class="event-user-tags-empty">Теги не найдены</div>

            <div v-else class="event-user-tags-list">
                <button
                    v-for="tag in tags"
                    :key="tag.id"
                    type="button"
                    class="event-user-tag"
                    :class="{ 'event-user-tag--selected': isSelected(tag.id) }"
                    :disabled="savingIds.includes(tag.id)"
                    @click="toggle(tag)"
                >
                    <span class="event-user-tag-check">
                        <i
                            :class="isSelected(tag.id) ? 'pi pi-check' : 'pi pi-plus'"
                            aria-hidden="true"
                        ></i>
                    </span>
                    <span>{{ tag.title }}</span>
                </button>
            </div>
        </div>
    </Dialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import { useToast } from 'primevue/usetoast';

import {
    addUserTag,
    getTags,
    getUserTags,
    removeUserTag,
} from '@/api/events.js';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['update:visible', 'changed']);

const toast = useToast();

const tags = ref([]);
const selectedIds = ref([]);
const savingIds = ref([]);
const loading = ref(false);
const query = ref('');

const showError = (message) => {
    toast.add({
        severity: 'error',
        summary: 'Ошибка',
        detail: message,
        life: 3500,
    });
};

const isSelected = (tagId) => selectedIds.value.includes(tagId);

const load = async (title = '') => {
    loading.value = true;

    try {
        const [allTags, userTags] = await Promise.all([
            getTags(title),
            getUserTags(),
        ]);

        tags.value = allTags.entities;
        selectedIds.value = userTags.entities.map((tag) => tag.id);
    } catch {
        showError('Не удалось загрузить теги');
    } finally {
        loading.value = false;
    }
};

const toggle = async (tag) => {
    if (savingIds.value.includes(tag.id)) return;

    savingIds.value = [...savingIds.value, tag.id];
    const wasSelected = isSelected(tag.id);

    try {
        if (wasSelected) {
            await removeUserTag(tag.id);
            selectedIds.value = selectedIds.value.filter((id) => id !== tag.id);
        } else {
            await addUserTag(tag.id);
            selectedIds.value = [...selectedIds.value, tag.id];
        }

        emit('changed');
    } catch {
        showError(wasSelected ? 'Не удалось убрать тег' : 'Не удалось добавить тег');
    } finally {
        savingIds.value = savingIds.value.filter((id) => id !== tag.id);
    }
};

let searchTimer = null;

watch(query, (value) => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
        load(value.trim());
    }, 300);
});

watch(() => props.visible, (visible) => {
    if (visible) {
        query.value = '';
        load();
    }
});
</script>

<style scoped>
.event-user-tags {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-user-tags-hint {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    line-height: 1.5;
}

.event-user-tags-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    max-height: min(55vh, 520px);
    overflow-y: auto;
}

.event-user-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 0.8rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 999px;
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    font: inherit;
    font-size: var(--app-font-sm);
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.event-user-tag:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 55%, var(--p-grey-4));
}

.event-user-tag--selected {
    border-color: var(--p-primary-color);
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color, #fff);
}

.event-user-tag-check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
    font-size: 0.7rem;
}

.event-user-tags-empty {
    padding: 1rem;
    border-radius: 10px;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}
</style>
