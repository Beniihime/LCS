<template>
    <div>
        <div class="pub-section-head">
            <h2>Форматы публикации</h2>
        </div>

        <div v-if="canCreate" class="pub-format-add">
            <div class="pub-format-options" role="radiogroup" aria-label="Формат для добавления">
                <button
                    v-for="option in FORMAT_TYPE_OPTIONS"
                    :key="option.value"
                    type="button"
                    role="radio"
                    class="pub-format-choice"
                    :class="{
                        'pub-format-choice--selected': newFormat === option.value && !isFormatUsed(option.value),
                        'pub-format-choice--used': isFormatUsed(option.value),
                    }"
                    :disabled="isFormatUsed(option.value)"
                    :aria-checked="newFormat === option.value"
                    @click="newFormat = option.value"
                >
                    <i :class="formatIcon(option.value)" aria-hidden="true"></i>
                    <span>{{ option.label }}</span>
                </button>
            </div>
            <Button
                label="Добавить"
                icon="pi pi-plus"
                type="button"
                size="small"
                :disabled="!newFormat"
                :loading="saving"
                @click="add"
            />
        </div>

        <div v-if="!publication.formatTypes?.length" class="pub-muted">Форматы не указаны.</div>

        <div v-else class="pub-format-list">
            <div
                v-for="item in publication.formatTypes"
                :key="item.id"
                class="pub-format-item"
            >
                <span class="pub-format-icon" aria-hidden="true">
                    <i :class="formatIcon(item.formatType)"></i>
                </span>

                <div class="pub-format-main">
                    <span class="pub-format-label">
                        {{ getFormatTypeMeta(item.formatType).label }}
                    </span>
                    <span class="pub-format-sub">
                        {{ formatDescription(item.formatType) }}
                    </span>
                </div>

                <div v-if="editingId === item.id" class="pub-format-switch">
                    <Button
                        v-for="option in availableAlternatives(item)"
                        :key="option.value"
                        :label="option.label"
                        :icon="formatIcon(option.value)"
                        size="small"
                        :loading="updatingId === item.id"
                        @click="updateFormat(item, option.value)"
                    />
                    <Button
                        icon="pi pi-times"
                        severity="secondary"
                        text
                        rounded
                        size="small"
                        aria-label="Отменить изменение формата"
                        :disabled="updatingId === item.id"
                        @click="editingId = null"
                    />
                </div>

                <Button
                    v-else-if="canUpdate && availableAlternatives(item).length"
                    icon="pi pi-pencil"
                    severity="secondary"
                    text
                    rounded
                    size="small"
                    aria-label="Изменить формат"
                    @click="editingId = item.id"
                />
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { addPublicationFormatType, updatePublicationFormatType } from '@/api/publications.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';
import { FORMAT_TYPE_OPTIONS, getFormatTypeMeta } from '@/utils/publicationStatements.js';

const props = defineProps({
    publication: { type: Object, required: true },
    canCreate: { type: Boolean, default: false },
    canUpdate: { type: Boolean, default: false },
});

const emit = defineEmits(['changed']);
const toast = useToast();

const newFormat = ref(null);
const saving = ref(false);
const editingId = ref(null);
const updatingId = ref(null);

const formatIcon = (value) => (
    Number(value) === 2 ? 'pi pi-globe' : 'pi pi-print'
);

const formatDescription = (value) => (
    Number(value) === 2 ? 'Электронная версия публикации' : 'Печатный экземпляр публикации'
);

const isFormatUsed = (value) => (
    props.publication.formatTypes?.some(
        (item) => Number(item.formatType) === Number(value),
    ) || false
);

const availableAlternatives = (item) => (
    FORMAT_TYPE_OPTIONS.filter((option) => (
        Number(option.value) !== Number(item.formatType)
        && !isFormatUsed(option.value)
    ))
);

const add = async () => {
    if (!newFormat.value || isFormatUsed(newFormat.value)) return;

    saving.value = true;
    try {
        await addPublicationFormatType(props.publication.id, newFormat.value);
        newFormat.value = null;
        toast.add({ severity: 'success', summary: 'Формат добавлен', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось добавить формат'),
            life: 3500,
        });
    } finally {
        saving.value = false;
    }
};

const updateFormat = async (item, value) => {
    if (!value || Number(value) === Number(item.formatType) || isFormatUsed(value)) return;

    updatingId.value = item.id;
    try {
        await updatePublicationFormatType(props.publication.id, item.id, value);
        editingId.value = null;
        toast.add({ severity: 'success', summary: 'Формат обновлён', life: 2000 });
        emit('changed');
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: getApiErrorMessage(error, 'Не удалось обновить формат'),
            life: 3500,
        });
    } finally {
        updatingId.value = null;
    }
};
</script>
