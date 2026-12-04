<template>
    <Dialog
        v-model:visible="visible"
        modal
        header="Создание мероприятия"
        :style="{ width: 'min(94vw, 36rem)' }"
        @show="reset"
    >
        <div class="event-create-dialog">
            <div class="event-create-field">
                <label for="event-create-title">Название <span class="event-create-required">*</span></label>
                <InputText
                    inputId="event-create-title"
                    v-model.trim="form.title"
                    placeholder="Название мероприятия"
                    required
                    class="w-100"
                />
            </div>

            <div class="event-create-field">
                <label for="event-create-description">Описание <span class="event-create-required">*</span></label>
                <Textarea
                    inputId="event-create-description"
                    v-model="form.description"
                    rows="5"
                    autoResize
                    placeholder="Описание мероприятия"
                    required
                    class="w-100"
                />
            </div>

            <div class="event-create-row">
                <div class="event-create-field">
                    <label for="event-create-start">Начало <span class="event-create-required">*</span></label>
                    <DatePicker
                        inputId="event-create-start"
                        v-model="form.startDateTime"
                        showTime
                        hourFormat="24"
                        placeholder="Начало"
                        required
                        class="w-100"
                    />
                </div>
                <div class="event-create-field">
                    <label for="event-create-end">Окончание <span class="event-create-required">*</span></label>
                    <DatePicker
                        inputId="event-create-end"
                        v-model="form.endDateTime"
                        showTime
                        hourFormat="24"
                        placeholder="Окончание"
                        required
                        class="w-100"
                    />
                </div>
            </div>

            <div class="event-create-field">
                <label for="event-create-level">Уровень</label>
                <InputText
                    inputId="event-create-level"
                    v-model.trim="form.level"
                    placeholder="Уровень мероприятия"
                    class="w-100"
                />
            </div>

            <p v-if="error" class="event-create-error">{{ error }}</p>

            <div class="event-create-actions">
                <Button label="Отмена" severity="secondary" text :disabled="saving" @click="close" />
                <Button
                    label="Создать"
                    icon="pi pi-check"
                    :loading="saving"
                    :disabled="!canSubmit || saving"
                    @click="save"
                />
            </div>
        </div>
    </Dialog>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import Button from 'primevue/button';
import DatePicker from 'primevue/datepicker';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import { useToast } from 'primevue/usetoast';

import { createEvent } from '@/api/events.js';
import { usePermissionStore } from '@/stores/permissions.js';
import { canCreateEventAdmin } from '@/utils/eventPermissions.js';

const visible = defineModel('visible', { type: Boolean, default: false });
const emit = defineEmits(['created']);
const toast = useToast();
const permissionStore = usePermissionStore();
const useAdminApi = computed(() => canCreateEventAdmin(permissionStore));

const form = reactive({
    title: '',
    description: '',
    level: '',
    startDateTime: null,
    endDateTime: null,
});

const saving = ref(false);
const error = ref('');

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

const reset = () => {
    form.title = '';
    form.description = '';
    form.level = '';
    form.startDateTime = null;
    form.endDateTime = null;
    error.value = '';
};

const close = () => {
    visible.value = false;
};

const validate = () => {
    if (!form.title.trim()) return 'Укажите название мероприятия';
    if (!form.description.trim()) return 'Укажите описание мероприятия';
    if (!form.startDateTime || !form.endDateTime) return 'Укажите даты начала и окончания';
    if (form.startDateTime >= form.endDateTime) return 'Дата окончания должна быть позже начала';
    return '';
};

const canSubmit = computed(() => !validate());

const save = async () => {
    error.value = validate();
    if (error.value || saving.value) return;

    saving.value = true;
    try {
        const response = await createEvent({
            title: form.title,
            description: form.description,
            level: form.level || null,
            startDateTime: toIso(form.startDateTime),
            endDateTime: toIso(form.endDateTime),
            statement: 'Draft',
            qrCheckInIsActive: false,
            manualCheckInIsActive: false,
        }, useAdminApi.value);

        const eventId = response?.data?.id;
        if (!eventId) {
            throw new Error('Не удалось получить id мероприятия');
        }

        toast.add({
            severity: 'success',
            summary: 'Мероприятие создано',
            detail: 'Черновик сохранён, можно заполнить остальные разделы',
            life: 2500,
        });

        visible.value = false;
        emit('created', eventId);
    } catch (requestError) {
        error.value = requestError?.response?.data?.detail
            || requestError?.response?.data?.title
            || requestError?.message
            || 'Не удалось создать мероприятие';
    } finally {
        saving.value = false;
    }
};
</script>

<style scoped>
.event-create-dialog {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
}

.event-create-field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.event-create-field label {
    font-size: var(--app-font-sm);
    font-weight: 600;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-create-required {
    color: var(--p-red-500, #ef4444);
}

.event-create-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

.event-create-error {
    margin: 0;
    color: var(--p-red-500, #ef4444);
    font-size: var(--app-font-sm);
}

.event-create-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
}

@media (max-width: 640px) {
    .event-create-row {
        grid-template-columns: 1fr;
    }
}
</style>
