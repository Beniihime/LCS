<template>
    <Dialog
        :visible="visible"
        modal
        :header="dialogHeader"
        :style="{ width: 'min(94vw, 520px)' }"
        :draggable="false"
        class="event-qr-dialog"
        @update:visible="onVisibleChange"
    >
        <div class="event-qr-dialog-body">
            <div class="event-qr-dialog-preview">
                <QrCodeImage
                    ref="previewRef"
                    :value="qrValue"
                    :form="draft.form"
                    :color="draft.color"
                    :background-color="draft.backgroundColor"
                    :size="220"
                />
            </div>

            <div v-if="mode === 'edit'" class="event-qr-dialog-fields">
                <div class="event-qr-field">
                    <label for="event-qr-dialog-code">Код</label>
                    <InputText
                        inputId="event-qr-dialog-code"
                        v-model.trim="draft.code"
                        placeholder="Текст для QR"
                        class="w-100"
                    />
                </div>
                <div class="event-qr-field">
                    <label for="event-qr-dialog-form">Форма модулей</label>
                    <Select
                        inputId="event-qr-dialog-form"
                        v-model="draft.form"
                        :options="formOptions"
                        optionLabel="label"
                        optionValue="value"
                        class="w-100"
                    />
                </div>
                <div class="event-qr-row">
                    <div class="event-qr-field">
                        <label>Цвет</label>
                        <ColorPicker v-model="draft.color" format="hex" />
                    </div>
                    <div class="event-qr-field">
                        <label>Цвет фона</label>
                        <ColorPicker v-model="draft.backgroundColor" format="hex" />
                    </div>
                </div>
            </div>
            <p v-else class="event-qr-dialog-code">{{ draft.code }}</p>
        </div>

        <template #footer>
            <template v-if="mode === 'edit'">
                <Button label="Отмена" severity="secondary" outlined @click="close" />
                <Button
                    label="Сохранить"
                    icon="pi pi-check"
                    :disabled="!draft.code"
                    @click="save"
                />
            </template>
            <template v-else>
                <Button
                    label="Скачать PNG"
                    icon="pi pi-download"
                    severity="secondary"
                    outlined
                    :loading="downloading === 'png'"
                    @click="download('png')"
                />
                <Button
                    label="Скачать SVG"
                    icon="pi pi-download"
                    severity="secondary"
                    outlined
                    :loading="downloading === 'svg'"
                    @click="download('svg')"
                />
                <Button label="Закрыть" @click="close" />
            </template>
        </template>
    </Dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';

import { useToast } from 'primevue/usetoast';

import QrCodeImage from '@/components/Events/QrCodeImage.vue';
import { buildEventCheckInUrl } from '@/utils/events.js';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
    mode: {
        type: String,
        default: 'edit',
    },
    settings: {
        type: Object,
        default: null,
    },
    eventId: {
        type: String,
        default: '',
    },
});

const emit = defineEmits(['update:visible', 'save']);

const toast = useToast();
const previewRef = ref(null);
const downloading = ref('');

const formOptions = [
    { label: 'Квадрат', value: 'square' },
    { label: 'Скругления', value: 'rounded' },
    { label: 'Точки', value: 'dots' },
];

const draft = reactive({
    code: '',
    form: 'square',
    color: '#111827',
    backgroundColor: '#ffffff',
});

const qrValue = computed(() => buildEventCheckInUrl(props.eventId, draft.code));

const dialogHeader = computed(() => {
    if (props.mode === 'view') return 'QR-код';

    return props.settings?.id ? 'Редактирование QR-кода' : 'Новый QR-код';
});

const normalizeColor = (value, fallback) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return fallback;

    return /^[0-9a-f]{3,8}$/i.test(raw) ? `#${raw}` : raw;
};

const resetDraft = () => {
    const source = props.settings ?? {};

    draft.code = source.code ?? '';
    draft.form = formOptions.some((option) => option.value === source.form) ? source.form : 'square';
    draft.color = source.color || '#111827';
    draft.backgroundColor = source.backgroundColor || '#ffffff';
};

watch(
    () => props.visible,
    (visible) => {
        if (visible) resetDraft();
    },
);

const onVisibleChange = (value) => {
    emit('update:visible', value);
};

const close = () => {
    emit('update:visible', false);
};

const save = () => {
    if (!String(draft.code ?? '').trim()) return;

    emit('save', {
        code: draft.code,
        form: draft.form,
        color: normalizeColor(draft.color, '#111827'),
        backgroundColor: normalizeColor(draft.backgroundColor, '#ffffff'),
    });
    emit('update:visible', false);
};

const download = async (format) => {
    if (!draft.code || downloading.value) return;

    downloading.value = format;
    try {
        const raw = await previewRef.value?.getRawData(format);
        const mime = format === 'svg' ? 'image/svg+xml' : 'image/png';
        const blob = raw instanceof Blob ? raw : new Blob([raw], { type: mime });
        const url = URL.createObjectURL(blob);
        const safeName = String(draft.code).trim().replace(/[^\w.-]+/g, '_').slice(0, 40) || 'code';
        const link = document.createElement('a');

        link.href = url;
        link.download = `qr-${safeName}.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось скачать QR',
            life: 3000,
        });
    } finally {
        downloading.value = '';
    }
};
</script>

<style scoped>
.event-qr-dialog-body {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.event-qr-dialog-preview {
    display: flex;
    justify-content: center;
    padding: 1rem;
    border-radius: 14px;
    background: var(--p-grey-7);
}

.event-qr-dialog-fields {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.event-qr-field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.event-qr-field label {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: var(--app-font-sm);
    font-weight: 600;
}

.event-qr-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

.event-qr-dialog-code {
    margin: 0;
    padding: 0.6rem 0.75rem;
    border-radius: 10px;
    background: var(--p-grey-7);
    color: var(--p-text-color);
    font-family: 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
    font-weight: 700;
    text-align: center;
    word-break: break-all;
}

@media (max-width: 480px) {
    .event-qr-row {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
