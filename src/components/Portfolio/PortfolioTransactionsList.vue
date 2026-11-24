<template>
    <div
        v-if="transactionGroups.length"
        class="pf-tx-list"
        :class="{ 'pf-tx-list--scrollable': scrollable }"
    >
        <section
            v-for="group in transactionGroups"
            :key="group.key"
            class="pf-tx-group"
        >
            <div class="pf-tx-date">
                <span>{{ group.label }}</span>
            </div>

            <article
                v-for="transaction in group.items"
                :key="transaction.id"
                class="pf-tx-card"
            >
                <span class="pf-tx-comment">{{ transaction.comment || '—' }}</span>

                <span class="pf-tx-delta" :class="deltaClass(transaction.delta)">
                    {{ formatDelta(transaction.delta) }}
                </span>

                <span class="pf-tx-category">{{ transaction.category?.name || '—' }}</span>

                <span class="pf-tx-client">{{ transaction.client?.name || '—' }}</span>
            </article>
        </section>
    </div>

    <div v-else class="pf-empty-state">
        <i class="pi pi-inbox"></i>
        <h4>{{ emptyTitle }}</h4>
        <p>{{ emptyText }}</p>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { formatDateRuLong } from '@/utils/date.js';

const props = defineProps({
    transactions: { type: Array, default: () => [] },
    scrollable: { type: Boolean, default: false },
    emptyTitle: { type: String, default: 'Операций нет' },
    emptyText: { type: String, default: 'По этому счёту ещё не было операций.' },
});

const numberFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

const sortedTransactions = computed(() => (
    [...props.transactions].sort(
        (left, right) => new Date(right.dateTime) - new Date(left.dateTime),
    )
));

const transactionGroups = computed(() => {
    const groups = [];

    for (const transaction of sortedTransactions.value) {
        const date = new Date(transaction.dateTime);
        if (Number.isNaN(date.getTime())) continue;

        const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
        const lastGroup = groups[groups.length - 1];

        if (lastGroup?.key === key) {
            lastGroup.items.push(transaction);
            continue;
        }

        groups.push({
            key,
            label: formatDateRuLong(date),
            items: [transaction],
        });
    }

    return groups;
});

const formatDelta = (value) => {
    const numeric = Number(value || 0);
    const sign = numeric > 0 ? '+' : '';
    return `${sign}${numberFormatter.format(numeric)}`;
};

const deltaClass = (value) => {
    const numeric = Number(value || 0);
    if (numeric > 0) return 'pf-tx-delta--positive';
    if (numeric < 0) return 'pf-tx-delta--negative';
    return '';
};
</script>

<style scoped>
.pf-tx-list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.pf-tx-list--scrollable {
    max-height: 52vh;
    overflow-y: auto;
    padding-right: 0.25rem;
}

.pf-tx-group {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.pf-tx-date {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.pf-tx-date::before,
.pf-tx-date::after {
    content: '';
    flex: 1 1 auto;
    height: 1px;
    background: rgba(var(--p-blue-500-rgb), 0.18);
}

.pf-tx-date span {
    flex-shrink: 0;
}

.pf-tx-card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: auto auto;
    gap: 0.35rem 0.85rem;
    padding: 0.8rem 0.95rem;
    border: 1px solid rgba(var(--p-blue-500-rgb), 0.14);
    border-radius: 14px;
    background: var(--p-bg-color-1);
}

.pf-tx-comment {
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
    color: var(--p-text-color);
    font-weight: 700;
    line-height: 1.35;
    overflow-wrap: anywhere;
}

.pf-tx-delta {
    grid-column: 2;
    grid-row: 1;
    justify-self: end;
    min-width: 4rem;
    font-weight: 850;
    font-variant-numeric: tabular-nums;
    text-align: right;
}

.pf-tx-category {
    grid-column: 1;
    grid-row: 2;
    min-width: 0;
    overflow: hidden;
    color: var(--p-primary-color);
    font-size: 0.8rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.pf-tx-client {
    grid-column: 2;
    grid-row: 2;
    justify-self: end;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.8rem;
    white-space: nowrap;
}

.pf-tx-delta--positive {
    color: var(--p-green-500, #22c55e);
}

.pf-tx-delta--negative {
    color: var(--p-red-500, #ef4444);
}

.pf-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 200px;
    text-align: center;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.pf-empty-state i {
    font-size: 2rem;
    color: var(--p-grey-1);
}

.pf-empty-state h4,
.pf-empty-state p {
    margin: 0;
}
</style>
