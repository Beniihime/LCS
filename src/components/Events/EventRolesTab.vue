<template>
    <div class="event-roles-tab">
        <div class="event-roles-tab-header">
            <div>
                <h2>Роли и сотрудники</h2>
                <p>Создайте роли и назначьте на них сотрудников для начисления баллов.</p>
            </div>
            <Button
                label="Добавить роль"
                icon="pi pi-plus"
                size="small"
                @click="addRole"
            />
        </div>

        <p v-if="!roles.length" class="event-roles-empty">
            Роли пока не добавлены
        </p>

        <section
            v-for="(role, roleIndex) in roles"
            :key="role.key"
            class="event-role-card"
        >
            <div class="event-role-card-head">
                <InputText
                    v-model.trim="role.title"
                    placeholder="Название роли"
                    class="event-role-title"
                />
                <Button
                    icon="pi pi-trash"
                    text
                    severity="danger"
                    aria-label="Удалить роль"
                    @click="removeRole(roleIndex)"
                />
            </div>

            <div class="event-role-rating">
                <div class="event-role-field">
                    <label :for="`role-rating-${roleIndex}`">Тип системы начисления</label>
                    <Select
                        :inputId="`role-rating-${roleIndex}`"
                        v-model="role.ratingSystem"
                        :options="ratingOptions"
                        optionLabel="label"
                        optionValue="value"
                        class="w-100"
                    />
                </div>

                <template v-if="role.ratingSystem === 'Brs'">
                    <div class="event-role-field">
                        <label>Категория БРС</label>
                        <EventBrsCategoryPicker v-model="role.defaultRatingCategory" />
                    </div>
                    <div class="event-role-field">
                        <label :for="`role-comment-${roleIndex}`">Комментарий для начисления</label>
                        <InputText
                            :inputId="`role-comment-${roleIndex}`"
                            v-model.trim="role.defaultCommentForRating"
                            placeholder="Обязателен для начисления баллов"
                            class="w-100"
                        />
                    </div>
                </template>
            </div>

            <div class="event-role-staff">
                <div class="event-role-staff-head">
                    <span>Сотрудники</span>
                    <Button
                        label="Добавить сотрудника"
                        icon="pi pi-user-plus"
                        size="small"
                        severity="secondary"
                        outlined
                        @click="openStaffDialog(roleIndex)"
                    />
                </div>

                <p v-if="!role.staff.length" class="event-role-staff-empty">
                    Сотрудники не назначены
                </p>

                <div
                    v-for="(staff, staffIndex) in role.staff"
                    :key="staff.key"
                    class="event-role-staff-row"
                >
                    <div class="event-role-staff-name">
                        <span>{{ staffDisplayName(staff) }}</span>
                        <small>{{ staff.mode === 'system' ? 'Из системы' : 'Внешний' }}{{ staff.position ? ` · ${staff.position}` : '' }}</small>
                    </div>
                    <Tag
                        v-if="staff.isPaid"
                        value="Баллы начислены"
                        severity="success"
                    />
                    <div class="event-role-staff-actions">
                        <Button
                            v-if="canUsePoints(role, staff) && !staff.isPaid"
                            icon="pi pi-check-circle"
                            text
                            severity="success"
                            aria-label="Начислить баллы"
                            v-tooltip.top="'Начислить баллы'"
                            :loading="isPointsLoading(staff)"
                            :disabled="isPointsLoading(staff)"
                            @click="emit('accrue', { roleIndex, staff })"
                        />
                        <Button
                            v-if="canUsePoints(role, staff) && staff.isPaid"
                            icon="pi pi-undo"
                            text
                            severity="danger"
                            aria-label="Снять начисление"
                            v-tooltip.top="'Снять начисление'"
                            :loading="isPointsLoading(staff)"
                            :disabled="isPointsLoading(staff)"
                            @click="emit('withdraw', { roleIndex, staff })"
                        />
                        <Button
                            icon="pi pi-pencil"
                            text
                            severity="secondary"
                            aria-label="Изменить сотрудника"
                            @click="editStaff(roleIndex, staffIndex)"
                        />
                        <Button
                            icon="pi pi-trash"
                            text
                            severity="danger"
                            aria-label="Удалить сотрудника"
                            @click="removeStaff(roleIndex, staffIndex)"
                        />
                    </div>
                </div>
            </div>
        </section>

        <EventStaffDialog
            v-model:visible="staffDialogVisible"
            :staff="editingStaff"
            @save="onStaffSaved"
        />
    </div>
</template>

<script setup>
import { ref } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Tag from 'primevue/tag';

import EventBrsCategoryPicker from '@/components/Events/EventBrsCategoryPicker.vue';
import EventStaffDialog from '@/components/Events/EventStaffDialog.vue';

const roles = defineModel({ type: Array, default: () => [] });

const props = defineProps({
    pointsLoadingIds: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits(['accrue', 'withdraw']);

const ratingOptions = [
    { label: 'Не начислять', value: '' },
    { label: 'БРС', value: 'Brs' },
];

const isPointsLoading = (staff) => props.pointsLoadingIds.includes(staff?.id);

const canUsePoints = (role, staff) => Boolean(
    staff?.id
    && staff.mode === 'system'
    && staff.userId
    && role?.ratingSystem === 'Brs'
    && role?.defaultRatingCategory?.id
    && String(role?.defaultCommentForRating ?? '').trim()
);

const staffDialogVisible = ref(false);
const editingRoleIndex = ref(-1);
const editingStaffIndex = ref(-1);
const editingStaff = ref(null);

const nextKey = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const addRole = () => {
    roles.value.push({
        key: nextKey('role'),
        id: null,
        title: '',
        ratingSystem: '',
        defaultRatingCategory: null,
        defaultCommentForRating: '',
        staff: [],
    });
};

const removeRole = (index) => {
    roles.value.splice(index, 1);
};

const openStaffDialog = (roleIndex) => {
    editingRoleIndex.value = roleIndex;
    editingStaffIndex.value = -1;
    editingStaff.value = null;
    staffDialogVisible.value = true;
};

const editStaff = (roleIndex, staffIndex) => {
    editingRoleIndex.value = roleIndex;
    editingStaffIndex.value = staffIndex;
    editingStaff.value = roles.value[roleIndex].staff[staffIndex];
    staffDialogVisible.value = true;
};

const removeStaff = (roleIndex, staffIndex) => {
    roles.value[roleIndex].staff.splice(staffIndex, 1);
};

const onStaffSaved = (staff) => {
    const role = roles.value[editingRoleIndex.value];
    if (!role) return;

    const prepared = { ...staff, key: nextKey('staff') };

    if (editingStaffIndex.value >= 0) {
        role.staff.splice(editingStaffIndex.value, 1, prepared);
    } else {
        role.staff.push(prepared);
    }
};

const staffDisplayName = (staff) => {
    if (staff.mode === 'system') {
        return staff.userFullName || staff.userId || 'Пользователь';
    }

    const person = staff.externalPerson ?? {};
    return [person.surname, person.name, person.patronymic].filter(Boolean).join(' ') || 'Сотрудник';
};
</script>

<style scoped>
.event-roles-tab {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.event-roles-tab-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
}

.event-roles-tab-header h2 {
    margin: 0;
    font-size: 1.1rem;
}

.event-roles-tab-header p {
    margin: 0.25rem 0 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
}

.event-roles-empty,
.event-role-staff-empty {
    margin: 0;
    padding: 0.75rem;
    border-radius: 0.65rem;
    background: var(--p-grey-7);
    color: var(--p-text-muted-color, var(--p-grey-1));
    text-align: center;
}

.event-role-card {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1rem;
    border: 1px solid var(--p-grey-4);
    border-radius: 0.85rem;
    background: var(--p-bg-color-1);
}

.event-role-card-head {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.event-role-title {
    flex: 1 1 auto;
    font-weight: 600;
}

.event-role-rating {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: 0.75rem;
}

.event-role-field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.event-role-field label {
    font-size: var(--app-font-sm);
    font-weight: 600;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-role-staff {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding-top: 0.35rem;
    border-top: 1px dashed var(--p-grey-4);
}

.event-role-staff-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    font-weight: 600;
}

.event-role-staff-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.55rem 0.75rem;
    border: 1px solid var(--p-grey-5, var(--p-grey-4));
    border-radius: 0.65rem;
}

.event-role-staff-name {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
}

.event-role-staff-name span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.event-role-staff-name small {
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.event-role-staff-actions {
    display: flex;
    flex: 0 0 auto;
    gap: 0.15rem;
}
</style>
