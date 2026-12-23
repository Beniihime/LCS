<template>
    <Dialog
        class="pub-modal"
        :visible="visible"
        modal
        :header="isEdit ? 'Редактирование публикации' : 'Новая публикация'"
        :style="{ width: 'min(560px, 94vw)' }"
        :draggable="false"
        @update:visible="close"
    >
        <form class="pub-dialog-form" @submit.prevent="submit">
            <div class="pub-field">
                <label for="pub-form-title">Название</label>
                <InputText
                    id="pub-form-title"
                    v-model="form.title"
                    placeholder="Например, Развитие транспортной инфраструктуры"
                    autocomplete="off"
                />
            </div>

            <div class="pub-field">
                <label for="pub-form-type">Тип публикации</label>
                <Select
                    id="pub-form-type"
                    v-model="form.publicationTypeId"
                    :options="types"
                    option-label="title"
                    option-value="id"
                    filter
                    :loading="loadingOptions"
                    :placeholder="isEdit ? 'Не менять' : 'Выберите тип'"
                    show-clear
                />
            </div>

            <div class="pub-field">
                <label for="pub-form-package">Пакет</label>
                <Select
                    id="pub-form-package"
                    v-model="form.packageId"
                    :options="packages"
                    option-label="title"
                    option-value="id"
                    filter
                    :loading="loadingOptions"
                    :placeholder="isEdit ? 'Не менять' : 'Без пакета'"
                    show-clear
                />
                <small v-if="isEdit" class="pub-muted">
                    API не возвращает тип и пакет в карточке публикации — выберите их, только если нужно изменить.
                </small>
            </div>

            <div class="pub-dialog-grid">
                <div class="pub-field">
                    <label for="pub-form-pages">Количество страниц</label>
                    <div class="pub-input-icon">
                        <i class="pi pi-file"></i>
                        <InputNumber
                            id="pub-form-pages"
                            v-model="form.numberOfPages"
                            :min="0"
                            :max="100000"
                            :use-grouping="false"
                            placeholder="0"
                        />
                    </div>
                </div>

                <div class="pub-field">
                    <label for="pub-form-month">Месяц</label>
                    <div class="pub-input-icon">
                        <i class="pi pi-calendar"></i>
                        <Select
                            id="pub-form-month"
                            v-model="form.month"
                            :options="MONTH_OPTIONS"
                            option-label="label"
                            option-value="value"
                        />
                    </div>
                </div>
            </div>

            <div v-if="error" class="pub-dialog-error">{{ error }}</div>

            <div class="pub-dialog-actions">
                <Button label="Отмена" severity="secondary" text type="button" :disabled="saving" @click="close" />
                <Button
                    :label="isEdit ? 'Сохранить' : 'Создать'"
                    icon="pi pi-check"
                    type="submit"
                    :loading="saving"
                />
            </div>
        </form>
    </Dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { createPublication, getPublicationPackages, getPublicationTypes, updatePublication } from '@/api/publications.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { MONTH_OPTIONS } from '@/utils/publicationStatements.js';

const props = defineProps({
    visible: { type: Boolean, default: false },
    publication: { type: Object, default: null },
});

const emit = defineEmits(['update:visible', 'saved']);

const isEdit = computed(() => Boolean(props.publication?.id));

const types = ref([]);
const packages = ref([]);
const loadingOptions = ref(false);
const saving = ref(false);
const error = ref('');

const form = reactive({
    title: '',
    publicationTypeId: null,
    packageId: null,
    numberOfPages: null,
    month: new Date().getMonth() + 1,
});

const close = () => {
    if (saving.value) return;
    emit('update:visible', false);
};

const loadOptions = async () => {
    if (types.value.length && packages.value.length) return;

    loadingOptions.value = true;
    try {
        const [typesResponse, packagesResponse] = await Promise.all([
            getPublicationTypes({ page: 1, pageSize: 200 }),
            getPublicationPackages({ page: 1, pageSize: 200 }),
        ]);
        types.value = typesResponse.data.items;
        packages.value = packagesResponse.data.items;
    } catch (loadError) {
        error.value = getApiErrorMessage(loadError, 'Не удалось загрузить справочники');
    } finally {
        loadingOptions.value = false;
    }
};

watch(() => props.visible, (visible) => {
    if (!visible) return;

    error.value = '';
    form.title = props.publication?.title || '';
    form.publicationTypeId = null;
    form.packageId = null;
    form.numberOfPages = props.publication?.numberOfPages ?? null;
    form.month = Number(props.publication?.month) || (new Date().getMonth() + 1);
    loadOptions();
});

const submit = async () => {
    error.value = '';

    if (!form.title.trim()) {
        error.value = 'Укажите название публикации';
        return;
    }

    if (!isEdit.value && !form.publicationTypeId) {
        error.value = 'Выберите тип публикации';
        return;
    }

    saving.value = true;
    try {
        if (isEdit.value) {
            const payload = {
                title: form.title.trim(),
                month: form.month,
            };

            if (form.numberOfPages !== null && form.numberOfPages !== undefined) {
                payload.numberOfPages = Number(form.numberOfPages);
            }
            if (form.publicationTypeId) payload.publicationTypeId = form.publicationTypeId;
            if (form.packageId) payload.packageId = form.packageId;

            const { data } = await updatePublication(props.publication.id, payload);
            emit('saved', data);
        } else {
            const payload = {
                title: form.title.trim(),
                publicationTypeId: form.publicationTypeId,
                numberOfPages: form.numberOfPages === null || form.numberOfPages === undefined
                    ? 0
                    : Number(form.numberOfPages),
                month: form.month,
            };

            if (form.packageId) payload.packageId = form.packageId;

            const { data } = await createPublication(payload);
            emit('saved', data);
        }

        emit('update:visible', false);
    } catch (submitError) {
        error.value = getApiErrorMessage(submitError, 'Не удалось сохранить публикацию');
    } finally {
        saving.value = false;
    }
};
</script>

<style scoped>
.pub-dialog-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.85rem;
}

.pub-dialog-grid :deep(.p-inputnumber),
.pub-dialog-grid :deep(.p-select) {
    width: 100%;
}
</style>
