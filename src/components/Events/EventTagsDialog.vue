<template>
    <Dialog
        :visible="visible"
        modal
        :draggable="false"
        :style="{ width: 'min(94vw, 620px)' }"
        header="Теги мероприятий"
        class="event-tags-dialog"
        @update:visible="emit('update:visible', $event)"
    >
        <div class="event-tags">
            <div v-if="canCreate" class="event-tags-create">
                <InputText
                    v-model.trim="newTitle"
                    placeholder="Название нового тега"
                    class="w-100"
                    @keydown.enter="create"
                />
                <Button
                    label="Добавить"
                    icon="pi pi-plus"
                    :loading="creating"
                    :disabled="!newTitle"
                    @click="create"
                />
            </div>

            <InputText
                v-model.trim="query"
                placeholder="Поиск тега"
                class="w-100"
            />

            <div v-if="loading" class="event-tags-empty">
                Загрузка...
            </div>

            <div v-else-if="!tags.length" class="event-tags-empty">
                Теги не найдены
            </div>

            <div v-else class="event-tags-list">
                <div v-for="tag in tags" :key="tag.id" class="event-tags-row">
                    <template v-if="editingId === tag.id">
                        <InputText
                            v-model.trim="editingTitle"
                            class="w-100"
                            @keydown.enter="save(tag)"
                        />
                        <Button
                            icon="pi pi-check"
                            severity="success"
                            text
                            rounded
                            :loading="saving"
                            aria-label="Сохранить"
                            @click="save(tag)"
                        />
                        <Button
                            icon="pi pi-times"
                            severity="secondary"
                            text
                            rounded
                            aria-label="Отменить"
                            @click="cancelEdit"
                        />
                    </template>

                    <template v-else>
                        <span class="event-tags-title">{{ tag.title }}</span>
                        <Button
                            v-if="canUpdate"
                            icon="pi pi-pencil"
                            severity="secondary"
                            text
                            rounded
                            aria-label="Переименовать"
                            @click="startEdit(tag)"
                        />
                        <Button
                            v-if="canDelete"
                            icon="pi pi-trash"
                            severity="danger"
                            text
                            rounded
                            aria-label="Удалить"
                            @click="remove(tag)"
                        />
                    </template>
                </div>
            </div>
        </div>
    </Dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';

import { createTag, deleteTag, getTags, updateTag } from '@/api/events.js';
import { usePermissionStore } from '@/stores/permissions.js';
import {
    canCreateTag,
    canDeleteTag,
    canUpdateTag,
} from '@/utils/eventPermissions.js';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['update:visible', 'changed']);

const permissionStore = usePermissionStore();
const confirm = useConfirm();
const toast = useToast();

const tags = ref([]);
const loading = ref(false);
const creating = ref(false);
const saving = ref(false);
const query = ref('');
const newTitle = ref('');
const editingId = ref(null);
const editingTitle = ref('');

const canCreate = computed(() => canCreateTag(permissionStore));
const canUpdate = computed(() => canUpdateTag(permissionStore));
const canDelete = computed(() => canDeleteTag(permissionStore));

const showError = (message) => {
    toast.add({
        severity: 'error',
        summary: 'Ошибка',
        detail: message,
        life: 3500,
    });
};

const load = async (title = '') => {
    loading.value = true;

    try {
        const response = await getTags(title);
        tags.value = response.entities;
    } catch {
        showError('Не удалось загрузить теги');
    } finally {
        loading.value = false;
    }
};

const notifyChanged = async () => {
    emit('changed');
    await load(query.value.trim());
};

const create = async () => {
    if (!newTitle.value || creating.value) return;

    creating.value = true;

    try {
        await createTag(newTitle.value);
        newTitle.value = '';
        await notifyChanged();
        toast.add({ severity: 'success', summary: 'Тег создан', life: 2200 });
    } catch {
        showError('Не удалось создать тег');
    } finally {
        creating.value = false;
    }
};

const startEdit = (tag) => {
    editingId.value = tag.id;
    editingTitle.value = tag.title;
};

const cancelEdit = () => {
    editingId.value = null;
    editingTitle.value = '';
};

const save = async (tag) => {
    if (!editingTitle.value || saving.value) return;

    saving.value = true;

    try {
        await updateTag(tag.id, editingTitle.value);
        cancelEdit();
        await notifyChanged();
        toast.add({ severity: 'success', summary: 'Тег изменён', life: 2200 });
    } catch {
        showError('Не удалось изменить тег');
    } finally {
        saving.value = false;
    }
};

const remove = (tag) => {
    confirm.require({
        message: `Удалить тег «${tag.title}»?`,
        header: 'Удаление тега',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Удалить',
        rejectLabel: 'Отмена',
        acceptClass: 'p-button-danger',
        accept: async () => {
            try {
                await deleteTag(tag.id);
                await notifyChanged();
                toast.add({ severity: 'success', summary: 'Тег удалён', life: 2200 });
            } catch {
                showError('Не удалось удалить тег');
            }
        },
    });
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
        newTitle.value = '';
        cancelEdit();
        load();
    }
});
</script>

<style scoped>
.event-tags {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-tags-create {
    display: flex;
    gap: 0.5rem;
}

.event-tags-list {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    max-height: min(55vh, 520px);
    overflow-y: auto;
}

.event-tags-row {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    min-height: 2.6rem;
    padding: 0.25rem 0.35rem 0.25rem 0.75rem;
    border-radius: 10px;
    background: var(--p-grey-7);
}

.event-tags-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    color: var(--p-text-color);
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.event-tags-empty {
    padding: 1rem;
    border-radius: 10px;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}
</style>
