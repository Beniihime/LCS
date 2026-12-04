<template>
    <Dialog
        v-model:visible="visible"
        modal
        :header="isEditing ? 'Сотрудник' : 'Добавить сотрудника'"
        :style="{ width: 'min(94vw, 34rem)' }"
    >
        <div class="event-staff-dialog">
            <div class="event-staff-field">
                <label>Тип сотрудника</label>
                <Select
                    v-model="mode"
                    :options="modeOptions"
                    optionLabel="label"
                    optionValue="value"
                    class="w-100"
                />
            </div>

            <template v-if="mode === 'system'">
                <div class="event-staff-field">
                    <label>Пользователь системы</label>
                    <AutoComplete
                        v-model="selectedUser"
                        :suggestions="userOptions"
                        optionLabel="fullName"
                        :minLength="3"
                        placeholder="ФИО (минимум 3 символа)"
                        class="w-100"
                        @complete="onUserSearch"
                        @item-select="onUserSelect"
                        @clear="selectedUser = null"
                    />
                </div>
            </template>

            <template v-else>
                <div class="event-staff-name-row">
                    <div class="event-staff-field">
                        <label>Фамилия</label>
                        <InputText v-model.trim="external.surname" class="w-100" />
                    </div>
                    <div class="event-staff-field">
                        <label>Имя</label>
                        <InputText v-model.trim="external.name" class="w-100" />
                    </div>
                    <div class="event-staff-field">
                        <label>Отчество</label>
                        <InputText v-model.trim="external.patronymic" class="w-100" />
                    </div>
                </div>
            </template>

            <div class="event-staff-field">
                <label>Должность</label>
                <InputText v-model.trim="position" placeholder="Необязательно" class="w-100" />
            </div>

            <div class="event-staff-field">
                <label>Контакты</label>
                <InputText v-model.trim="contacts" placeholder="Необязательно" class="w-100" />
            </div>

            <div class="event-staff-checkbox">
                <Checkbox v-model="isManualCheckInManager" inputId="staff-manual-checkin" binary />
                <label for="staff-manual-checkin">Ответственный за ручную отметку</label>
            </div>

            <p v-if="error" class="event-staff-error">{{ error }}</p>

            <div class="event-staff-actions">
                <Button label="Отмена" severity="secondary" text @click="close" />
                <Button label="Сохранить" icon="pi pi-check" @click="save" />
            </div>
        </div>
    </Dialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import AutoComplete from 'primevue/autocomplete';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';

import { searchUsers } from '@/api/events.js';

const visible = defineModel('visible', { type: Boolean, default: false });

const props = defineProps({
    staff: {
        type: Object,
        default: null,
    },
});

const emit = defineEmits(['save']);

const modeOptions = [
    { label: 'Из системы', value: 'system' },
    { label: 'Не из системы', value: 'external' },
];

const mode = ref('system');
const selectedUser = ref(null);
const userOptions = ref([]);
const external = ref({ surname: '', name: '', patronymic: '' });
const position = ref('');
const contacts = ref('');
const isManualCheckInManager = ref(false);
const error = ref('');
let searchTimer = null;

const isEditing = ref(false);

const reset = () => {
    const staff = props.staff;
    isEditing.value = Boolean(staff?.id);
    mode.value = staff?.mode === 'external' ? 'external' : 'system';
    selectedUser.value = staff?.userId
        ? { id: staff.userId, fullName: staff.userFullName || staff.userId }
        : null;
    userOptions.value = selectedUser.value ? [selectedUser.value] : [];
    external.value = {
        surname: staff?.externalPerson?.surname ?? '',
        name: staff?.externalPerson?.name ?? '',
        patronymic: staff?.externalPerson?.patronymic ?? '',
    };
    position.value = staff?.position ?? '';
    contacts.value = staff?.contacts ?? '';
    isManualCheckInManager.value = Boolean(staff?.isManualCheckInManager);
    error.value = '';
};

watch(visible, (value) => {
    if (value) reset();
});

const onUserSearch = (event) => {
    window.clearTimeout(searchTimer);

    const query = String(event?.query ?? '').trim();
    if (query.length < 3) {
        userOptions.value = [];
        return;
    }

    searchTimer = window.setTimeout(async () => {
        try {
            const response = await searchUsers(query, 1, 20);
            const entities = Array.isArray(response.data?.entities) ? response.data.entities : [];
            userOptions.value = entities.map((user) => ({
                id: user.id,
                fullName: [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' '),
            }));
        } catch {
            userOptions.value = [];
        }
    }, 300);
};

const onUserSelect = (event) => {
    selectedUser.value = event.value;
    userOptions.value = [event.value];
};

const close = () => {
    visible.value = false;
};

const save = () => {
    error.value = '';

    if (mode.value === 'system' && !selectedUser.value?.id) {
        error.value = 'Выберите пользователя из системы';
        return;
    }

    if (mode.value === 'external') {
        const fio = external.value;
        if (!fio.surname.trim() && !fio.name.trim() && !fio.patronymic.trim()) {
            error.value = 'Укажите ФИО сотрудника';
            return;
        }
    }

    emit('save', {
        id: props.staff?.id ?? null,
        mode: mode.value,
        userId: mode.value === 'system' ? selectedUser.value.id : null,
        userFullName: mode.value === 'system' ? selectedUser.value.fullName : '',
        externalPerson: mode.value === 'external'
            ? {
                surname: external.value.surname || null,
                name: external.value.name || null,
                patronymic: external.value.patronymic || null,
            }
            : null,
        position: position.value || null,
        contacts: contacts.value || null,
        isManualCheckInManager: Boolean(isManualCheckInManager.value),
        isPaid: Boolean(props.staff?.isPaid),
    });

    visible.value = false;
};
</script>

<style scoped>
.event-staff-dialog {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.event-staff-field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.event-staff-field label {
    font-size: var(--app-font-sm);
    font-weight: 600;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-staff-name-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.6rem;
}

.event-staff-checkbox {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.event-staff-error {
    margin: 0;
    color: var(--p-red-500, #ef4444);
    font-size: var(--app-font-sm);
}

.event-staff-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
}

@media (max-width: 640px) {
    .event-staff-name-row {
        grid-template-columns: 1fr;
    }
}
</style>
