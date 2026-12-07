<template>
    <section class="pf-section pf-accounts-section">
        <div class="pf-section-head">
            <h3>Счета</h3>
            <span>Баланс баллов по направлениям и история операций</span>
        </div>

        <div v-if="loading" class="pf-accounts-state">
            <ProgressSpinner style="width: 2rem; height: 2rem;" />
            <span>Загрузка счетов…</span>
        </div>

        <div v-else-if="error" class="pf-accounts-state">
            <i class="pi pi-exclamation-triangle"></i>
            <span>{{ errorDetail || 'Не удалось загрузить счета.' }}</span>
            <Button
                label="Повторить"
                icon="pi pi-refresh"
                outlined
                size="small"
                @click="loadAccounts"
            />
        </div>

        <div v-else-if="!accounts.length" class="pf-accounts-state">
            <i class="pi pi-wallet"></i>
            <span>Счета пока не найдены.</span>
        </div>

        <div v-else class="pf-accounts-grid">
            <button
                v-for="account in accounts"
                :key="account.id"
                type="button"
                class="pf-account-card"
                @click="openTransactions(account)"
            >
                <span class="pf-account-head">
                    <span class="pf-account-icon">
                        <i class="pi pi-wallet"></i>
                    </span>
                </span>

                <span class="pf-account-category">{{ account.categoryName }}</span>

                <span class="pf-account-balance">
                    {{ formatBalance(account.balance) }}
                    <small>баллов</small>
                </span>

                <span class="pf-account-open">
                    Посмотреть операции
                    <i class="pi pi-arrow-right"></i>
                </span>
            </button>
        </div>

        <PortfolioTransactionsDialog
            v-model:visible="dialogVisible"
            :check="activeAccount"
            :transactions="transactions"
            :loading="transactionsLoading"
            :error="transactionsError"
            @retry="loadTransactions"
        />
    </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import PortfolioTransactionsDialog from '@/components/Portfolio/PortfolioTransactionsDialog.vue';
import { getBrsCheckTransactions, getBrsMyChecks } from '@/api/brs.js';
import { getApiErrorMessage } from '@/utils/apiErrors.js';

const loading = ref(false);
const error = ref(false);
const errorDetail = ref('');
const accounts = ref([]);

const dialogVisible = ref(false);
const activeAccount = ref(null);
const transactions = ref([]);
const transactionsLoading = ref(false);
const transactionsError = ref('');

const numberFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

const formatBalance = (value) => numberFormatter.format(Number(value || 0));

const loadAccounts = async () => {
    loading.value = true;
    error.value = false;
    errorDetail.value = '';

    try {
        const response = await getBrsMyChecks();
        const checks = response.data?.checks || [];

        accounts.value = checks.map((check) => ({
            id: check.id,
            balance: check.balance,
            categoryName: check.category?.name || 'Без категории',
            rootCategory: check.category,
        }));
    } catch (requestError) {
        error.value = true;
        errorDetail.value = getApiErrorMessage(requestError);
    } finally {
        loading.value = false;
    }
};

const loadTransactions = async () => {
    if (!activeAccount.value?.id) return;

    const checkId = activeAccount.value.id;
    transactionsLoading.value = true;
    transactionsError.value = '';

    try {
        const response = await getBrsCheckTransactions(checkId);
        if (activeAccount.value?.id !== checkId) return;

        transactions.value = response.data?.transactions || [];
    } catch (requestError) {
        if (activeAccount.value?.id !== checkId) return;

        transactions.value = [];
        transactionsError.value = getApiErrorMessage(requestError);
    } finally {
        if (activeAccount.value?.id === checkId) {
            transactionsLoading.value = false;
        }
    }
};

const openTransactions = (account) => {
    activeAccount.value = account;
    transactions.value = [];
    transactionsError.value = '';
    dialogVisible.value = true;
    loadTransactions();
};

onMounted(loadAccounts);
</script>

<style scoped>
.pf-accounts-section {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.pf-section-head {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    flex-wrap: wrap;
}

.pf-section-head h3 {
    margin: 0;
    font-size: 1.12rem;
    font-weight: 800;
    letter-spacing: -0.02em;
}

.pf-section-head span {
    color: var(--p-text-muted-color, var(--p-grey-2));
    font-size: 0.82rem;
}

.pf-accounts-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    min-height: 200px;
    text-align: center;
    color: var(--p-text-muted-color, var(--p-grey-1));
}

.pf-accounts-state i {
    font-size: 1.8rem;
    color: var(--p-primary-color);
}

.pf-accounts-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
    gap: 0.85rem;
}

.pf-account-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 1rem;
    border: 1px solid rgba(var(--p-blue-500-rgb), 0.16);
    border-radius: 16px;
    background:
        linear-gradient(135deg, color-mix(in srgb, var(--p-primary-color) 10%, transparent), transparent 60%),
        var(--p-bg-color-1);
    color: var(--p-text-color);
    text-align: left;
    cursor: pointer;
    transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.pf-account-card:hover,
.pf-account-card:focus-visible {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--p-primary-color) 45%, transparent);
    box-shadow: 0 14px 28px rgba(15, 23, 42, 0.1);
    outline: none;
}

.pf-account-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
}

.pf-account-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.2rem;
    height: 2.2rem;
    border-radius: 12px;
    color: var(--p-primary-color);
    background: color-mix(in srgb, var(--p-primary-color) 14%, transparent);
}

.pf-account-icon i {
    font-size: 1rem;
}

.pf-account-category {
    margin-top: 0.15rem;
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    text-transform: uppercase;
}

.pf-account-balance {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    color: var(--p-primary-color);
    font-size: 1.7rem;
    font-weight: 850;
    letter-spacing: -0.03em;
    line-height: 1.1;
}

.pf-account-balance small {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0;
}

.pf-account-open {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.35rem;
    color: var(--p-primary-color);
    font-size: 0.82rem;
    font-weight: 700;
}

.pf-account-open i {
    font-size: 0.75rem;
    transition: transform 0.2s ease;
}

.pf-account-card:hover .pf-account-open i {
    transform: translateX(3px);
}
</style>
