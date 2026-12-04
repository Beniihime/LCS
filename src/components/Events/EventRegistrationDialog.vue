<template>
    <Dialog
        :visible="visible"
        modal
        header="Регистрация на мероприятие"
        :style="{ width: 'min(94vw, 480px)' }"
        :draggable="false"
        class="event-registration-dialog"
        @update:visible="onVisibleChange"
    >
        <div v-if="categories.length" class="event-registration-body">
            <p class="event-registration-hint">Выберите категорию участника</p>

            <div class="event-registration-list">
                <button
                    v-for="category in categories"
                    :key="category.id"
                    type="button"
                    class="event-registration-option"
                    :class="{ 'event-registration-option--active': selectedCategoryId === category.id }"
                    :disabled="saving"
                    @click="selectedCategoryId = category.id"
                >
                    <span class="event-registration-option-main">
                        <span class="event-registration-option-title">{{ category.title }}</span>
                        <span v-if="category.hint" class="event-registration-option-hint">{{ category.hint }}</span>
                    </span>
                    <i
                        class="pi event-registration-option-check"
                        :class="selectedCategoryId === category.id ? 'pi-check-circle' : 'pi-circle'"
                        aria-hidden="true"
                    ></i>
                </button>
            </div>
        </div>
        <p v-else class="event-registration-empty">Нет доступных категорий участников.</p>

        <template #footer>
            <Button
                label="Отмена"
                severity="secondary"
                outlined
                :disabled="saving"
                @click="close"
            />
            <Button
                label="Зарегистрироваться"
                icon="pi pi-user-plus"
                :loading="saving"
                :disabled="!selectedCategoryId || saving"
                @click="submit"
            />
        </template>
    </Dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

import { useToast } from 'primevue/usetoast';

import { registerForEvent } from '@/api/events.js';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
    event: {
        type: Object,
        default: null,
    },
});

const emit = defineEmits(['update:visible', 'registered']);

const toast = useToast();
const selectedCategoryId = ref(null);
const saving = ref(false);

const isRegistrationOpen = (category) => {
    const now = Date.now();
    const start = category.startRegistrationTime
        ? new Date(category.startRegistrationTime).getTime()
        : null;
    const end = category.endRegistrationTime
        ? new Date(category.endRegistrationTime).getTime()
        : null;

    if (start !== null && !Number.isNaN(start) && now < start) return false;
    if (end !== null && !Number.isNaN(end) && now > end) return false;

    return true;
};

const categories = computed(() => (
    (props.event?.participantCategories ?? [])
        .filter(Boolean)
        .filter(isRegistrationOpen)
        .map((category, index) => {
            const hint = category.maxParticipants
                ? `до ${category.maxParticipants} участников`
                : '';

            return {
                id: category.id ?? `category-${index}`,
                title: category.title || 'Категория участников',
                hint,
            };
        })
));

watch(
    () => props.visible,
    (visible) => {
        if (visible) selectedCategoryId.value = null;
    },
);

const onVisibleChange = (value) => {
    if (saving.value) return;
    emit('update:visible', value);
};

const close = () => {
    if (saving.value) return;
    emit('update:visible', false);
};

const getErrorMessage = (error) => (
    error?.response?.data?.detail
    || error?.response?.data?.title
    || error?.message
    || 'Не удалось зарегистрироваться'
);

const submit = async () => {
    if (!props.event?.id || !selectedCategoryId.value || saving.value) return;

    saving.value = true;
    try {
        await registerForEvent(props.event.id, selectedCategoryId.value);
        toast.add({
            severity: 'success',
            summary: 'Готово',
            detail: 'Вы зарегистрированы на мероприятие',
            life: 2500,
        });
        emit('registered', props.event.id);
        emit('update:visible', false);
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getErrorMessage(error),
            life: 4000,
        });
    } finally {
        saving.value = false;
    }
};
</script>

<style scoped>
.event-registration-body {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-registration-hint {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.9rem;
}

.event-registration-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.event-registration-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    padding: 0.75rem 0.9rem;
    border: 1px solid color-mix(in srgb, var(--p-primary-color) 18%, var(--p-grey-4));
    border-radius: 12px;
    background: var(--p-bg-color-1);
    color: var(--p-text-color);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;
}

.event-registration-option:hover {
    border-color: color-mix(in srgb, var(--p-primary-color) 45%, var(--p-grey-4));
}

.event-registration-option:disabled {
    cursor: default;
    opacity: 0.7;
}

.event-registration-option--active {
    border-color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 8%, var(--p-bg-color-1));
}

.event-registration-option-main {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
}

.event-registration-option-title {
    font-weight: 650;
}

.event-registration-option-hint {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.78rem;
}

.event-registration-option-check {
    flex-shrink: 0;
    color: var(--p-primary-color);
}

.event-registration-empty {
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
}
</style>
