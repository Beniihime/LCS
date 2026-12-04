<template>
    <div
        class="panel-card library-card-widget"
        role="button"
        tabindex="0"
        :aria-label="'Читательский билет'"
        @click="openDialog"
        @keydown.enter.prevent="openDialog"
        @keydown.space.prevent="openDialog"
    >
        <div class="panel-header">
            <div class="panel-header-main">
                <h3>Читательский билет</h3>
            </div>
            <span class="panel-header-action" aria-hidden="true">
                <i class="pi pi-arrow-up-right"></i>
            </span>
        </div>

        <div class="panel-content">
            <div class="library-card-widget-barcode">
                <BarcodeImage
                    v-if="barcode"
                    :value="barcode"
                    :height="70"
                    :width="2"
                />
                <span v-else class="activity-item muted">Штрихкод не найден</span>
            </div>

            <div class="library-card-widget-value">{{ barcode || '—' }}</div>
        </div>

        <LibraryCardDialog
            v-model:visible="dialogVisible"
            :barcode="barcode"
        />
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import BarcodeImage from '@/components/Utils/BarcodeImage.vue';
import LibraryCardDialog from '@/components/Library/LibraryCardDialog.vue';
import { getRequestAccess } from '@/utils/requestAccess.js';

const barcode = ref('');
const dialogVisible = ref(false);

const load = async () => {
    try {
        const access = await getRequestAccess();
        barcode.value = access?.libraryBarcode || '';
    } catch {
        barcode.value = '';
    }
};

const openDialog = () => {
    dialogVisible.value = true;
};

onMounted(load);

defineExpose({ refetch: load });
</script>

<style scoped src="./dashboardWidget.css"></style>

<style scoped>
.library-card-widget {
    cursor: pointer;
}

.library-card-widget:focus-visible {
    outline: 2px solid var(--p-primary-color);
    outline-offset: 2px;
}

.library-card-widget-barcode {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 90px;
    padding: 0.5rem;
    border-radius: 12px;
    background: #fff;
    overflow-x: auto;
}

.library-card-widget-value {
    font-family: 'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--p-text-color);
    word-break: break-all;
    text-align: center;
}
</style>
