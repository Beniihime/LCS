<template>
    <Dialog
        :visible="visible"
        modal
        header="Читательский билет"
        :style="{ width: 'min(92vw, 420px)' }"
        :draggable="false"
        class="library-card-dialog"
        @update:visible="onVisibleChange"
    >
        <div class="library-card-body">
            <div class="library-card-barcode">
                <BarcodeImage
                    v-if="barcode"
                    :value="barcode"
                    :height="80"
                    :width="2"
                />
                <span v-else class="library-card-empty">Штрихкод не найден</span>
            </div>

            <div class="library-card-value">{{ barcode || '-' }}</div>

            <Button
                label="Скопировать"
                icon="pi pi-copy"
                severity="secondary"
                outlined
                class="library-card-copy"
                :disabled="!barcode"
                @click="copyBarcode"
            />
        </div>
    </Dialog>
</template>

<script setup>
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import { useToast } from 'primevue/usetoast';

import BarcodeImage from '@/components/Utils/BarcodeImage.vue';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
    barcode: {
        type: String,
        default: '',
    },
});

const emit = defineEmits(['update:visible']);

const toast = useToast();

const onVisibleChange = (value) => {
    emit('update:visible', value);
};

const copyBarcode = async () => {
    if (!props.barcode) return;

    try {
        await navigator.clipboard.writeText(props.barcode);
        toast.add({
            severity: 'success',
            summary: 'Скопировано',
            detail: 'Штрихкод читательского билета скопирован',
            life: 2000,
        });
    } catch {
        toast.add({
            severity: 'error',
            summary: 'Ошибка',
            detail: 'Не удалось скопировать штрихкод',
            life: 3000,
        });
    }
};
</script>

<style scoped>
.library-card-body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 0.25rem 0 0.5rem;
}

.library-card-barcode {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 96px;
    padding: 0.75rem;
    border-radius: 12px;
    background: #fff;
    overflow-x: auto;
}

.library-card-empty {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.9rem;
}

.library-card-value {
    font-family: 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: var(--p-text-color);
    word-break: break-all;
    text-align: center;
}

.library-card-copy {
    width: 100%;
    justify-content: center;
}
</style>
