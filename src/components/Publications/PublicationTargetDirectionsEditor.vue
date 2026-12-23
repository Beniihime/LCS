<template>
    <div>
        <div class="pub-section-head">
            <h2>Группы направлений</h2>
        </div>

        <form v-if="canEdit" class="pub-inline-form" @submit.prevent="add">
            <InputText v-model="code" placeholder="Код группы, например 08.03.01" />
            <Button label="Добавить" icon="pi pi-plus" type="submit" size="small" :loading="saving" />
        </form>

        <div v-if="!publication.targetGroupDirections?.length" class="pub-muted">Группы направлений не указаны.</div>

        <div v-else class="pub-chip-list">
            <span
                v-for="direction in publication.targetGroupDirections"
                :key="direction.id"
                class="pub-chip pub-chip--primary"
            >
                {{ direction.code }}
                <Button
                    v-if="canEdit"
                    icon="pi pi-times"
                    severity="secondary"
                    text
                    rounded
                    size="small"
                    aria-label="Удалить группу направлений"
                    @click="remove(direction)"
                />
            </span>
        </div>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { addTargetGroupDirection, deleteTargetGroupDirection } from '@/api/publications.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { PublicationStatement } from '@/utils/publicationStatements.js';

const props = defineProps({
    publication: { type: Object, required: true },
    editable: { type: Boolean, default: false },
});

const emit = defineEmits(['changed']);
const toast = useToast();

const code = ref('');
const saving = ref(false);

const canEdit = computed(() => (
    props.editable && Number(props.publication.statement) === PublicationStatement.Draft
));

const add = async () => {
    const value = code.value.trim();
    if (!value) return;

    saving.value = true;
    try {
        await addTargetGroupDirection(props.publication.id, value);
        code.value = '';
        toast.add({ severity: 'success', summary: 'Группа направлений добавлена', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось добавить группу направлений'),
            life: 3500,
        });
    } finally {
        saving.value = false;
    }
};

const remove = async (direction) => {
    try {
        await deleteTargetGroupDirection(props.publication.id, direction.id);
        toast.add({ severity: 'success', summary: 'Группа направлений удалена', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось удалить группу направлений'),
            life: 3500,
        });
    }
};
</script>

<style scoped>
.pub-chip-remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 0.7rem;
}
</style>
