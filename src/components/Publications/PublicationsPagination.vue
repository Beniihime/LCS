<template>
    <div class="pub-pagination">
        <span class="pub-pagination-summary">
            Показано {{ shown }} из {{ countEntities }} ·
            страница {{ page }} из {{ Math.max(1, countPages) }}
        </span>

        <div class="pub-pagination-actions">
            <Button
                icon="pi pi-chevron-left"
                severity="secondary"
                outlined
                size="small"
                aria-label="Предыдущая страница"
                :disabled="page <= 1"
                @click="goToPage(page - 1)"
            />
            <Button
                icon="pi pi-chevron-right"
                severity="secondary"
                outlined
                size="small"
                aria-label="Следующая страница"
                :disabled="page >= countPages"
                @click="goToPage(page + 1)"
            />
        </div>

        <div class="pub-page-size">
            <span class="pub-page-size-label">На странице</span>
            <span class="pub-page-size-switch" role="group" aria-label="Элементов на странице">
                <button
                    v-for="option in PAGE_SIZE_OPTIONS"
                    :key="option"
                    type="button"
                    class="pub-page-size-option"
                    :class="{ active: pageSize === option }"
                    :aria-pressed="pageSize === option"
                    @click="setPageSize(option)"
                >
                    {{ option }}
                </button>
            </span>
        </div>
    </div>
</template>

<script setup>
import Button from 'primevue/button';

const PAGE_SIZE_OPTIONS = [12, 24, 48];

const props = defineProps({
    page: { type: Number, required: true },
    pageSize: { type: Number, required: true },
    countPages: { type: Number, default: 0 },
    countEntities: { type: Number, default: 0 },
    shown: { type: Number, default: 0 },
});

const emit = defineEmits(['change-page', 'change-page-size']);

const goToPage = (page) => {
    if (page < 1 || page > props.countPages) return;
    emit('change-page', page);
};

const setPageSize = (pageSize) => {
    if (props.pageSize === pageSize) return;
    emit('change-page-size', pageSize);
};
</script>
