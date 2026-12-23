<template>
    <div>
        <div class="pub-section-head">
            <h2>Предметы</h2>
        </div>

        <form v-if="canEdit" class="pub-inline-form" @submit.prevent="add">
            <InputText v-model="title" placeholder="Название предмета" />
            <Button label="Добавить" icon="pi pi-plus" type="submit" size="small" :loading="saving" />
        </form>

        <div v-if="!publication.academicSubjects?.length" class="pub-muted">Предметы не указаны.</div>

        <div v-else>
            <div v-for="subject in publication.academicSubjects" :key="subject.id" class="pub-list-item">
                <span class="pub-list-item-title">{{ subject.title }}</span>
                <Button
                    v-if="canEdit"
                    icon="pi pi-trash"
                    severity="danger"
                    text
                    rounded
                    size="small"
                    aria-label="Удалить предмет"
                    @click="remove(subject)"
                />
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { addAcademicSubject, deleteAcademicSubject } from '@/api/publications.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { PublicationStatement } from '@/utils/publicationStatements.js';

const props = defineProps({
    publication: { type: Object, required: true },
    editable: { type: Boolean, default: false },
});

const emit = defineEmits(['changed']);
const toast = useToast();

const title = ref('');
const saving = ref(false);

const canEdit = computed(() => (
    props.editable && Number(props.publication.statement) === PublicationStatement.Draft
));

const add = async () => {
    const value = title.value.trim();
    if (!value) return;

    saving.value = true;
    try {
        await addAcademicSubject(props.publication.id, value);
        title.value = '';
        toast.add({ severity: 'success', summary: 'Предмет добавлен', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось добавить предмет'),
            life: 3500,
        });
    } finally {
        saving.value = false;
    }
};

const remove = async (subject) => {
    try {
        await deleteAcademicSubject(props.publication.id, subject.id);
        toast.add({ severity: 'success', summary: 'Предмет удалён', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось удалить предмет'),
            life: 3500,
        });
    }
};
</script>
