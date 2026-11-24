<template>
    <Dialog
        :visible="visible"
        modal
        :draggable="false"
        :style="{ width: 'min(96vw, 860px)' }"
        class="pf-transactions-dialog"
        @update:visible="emit('update:visible', $event)"
    >
        <template #header>
            <div class="pf-tx-header">
                <span class="pf-tx-kicker">Операции по счёту</span>
                <h3>{{ accountTitle }}</h3>
                <p v-if="check">
                    Баланс: <strong>{{ formattedBalance }}</strong>
                    <span v-if="!loading && !error">· {{ transactions.length }} операций</span>
                </p>
            </div>
        </template>

        <div v-if="loading" class="pf-tx-state">
            <ProgressSpinner style="width: 2rem; height: 2rem;" />
            <span>Загрузка операций…</span>
        </div>

        <div v-else-if="error" class="pf-tx-state">
            <i class="pi pi-exclamation-triangle"></i>
            <span>{{ error }}</span>
            <Button
                label="Повторить"
                icon="pi pi-refresh"
                outlined
                size="small"
                @click="emit('retry')"
            />
        </div>

        <PortfolioTransactionsList
            v-else
            :transactions="transactions"
            scrollable
        />

        <template #footer>
            <Button
                label="Закрыть"
                icon="pi pi-times"
                severity="secondary"
                text
                @click="emit('update:visible', false)"
            />
        </template>
    </Dialog>
</template>

<script setup>
import { computed } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import ProgressSpinner from 'primevue/progressspinner';
import PortfolioTransactionsList from '@/components/Portfolio/PortfolioTransactionsList.vue';

const props = defineProps({
    visible: { type: Boolean, default: false },
    check: { type: Object, default: null },
    transactions: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    error: { type: String, default: '' },
});

const emit = defineEmits(['update:visible', 'retry']);

const numberFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

const accountTitle = computed(() => (
    props.check?.categoryName || props.check?.rootCategory?.name || 'Счёт'
));
const formattedBalance = computed(() => numberFormatter.format(Number(props.check?.balance || 0)));
</script>

<style scoped>
.pf-tx-header {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
}

.pf-tx-kicker {
    color: var(--p-primary-color);
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
}

.pf-tx-header h3 {
    margin: 0;
    color: var(--p-text-color);
    font-size: 1.12rem;
    font-weight: 850;
    letter-spacing: -0.02em;
}

.pf-tx-header p {
    display: flex;
    align-items: baseline;
    gap: 0.3rem;
    margin: 0;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.82rem;
}

.pf-tx-header p strong {
    color: var(--p-primary-color);
    font-weight: 850;
}

.pf-tx-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    min-height: 200px;
    text-align: center;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.pf-tx-state i {
    font-size: 1.8rem;
    color: var(--p-primary-color);
}
</style>
