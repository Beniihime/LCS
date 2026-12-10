<template>
    <section class="brs-panel">
        <div class="brs-panel-head">
            <div class="brs-panel-copy">
                <h2>Интеграции</h2>
                <p>Системы, которые обращаются к BRS. Ключ используется для авторизации запросов.</p>
            </div>
            <div class="brs-panel-actions">
                <Tag
                    :value="query ? `${filteredClients.length} найдено` : `${activeCount} активных`"
                    severity="secondary"
                />
                <Button
                    v-if="canCreate"
                    label="Добавить систему"
                    icon="pi pi-plus"
                    size="small"
                    @click="$emit('create')"
                />
            </div>
        </div>

        <div class="brs-tree-toolbar">
            <div class="brs-search">
                <i class="pi pi-search"></i>
                <input
                    v-model="searchQuery"
                    type="search"
                    placeholder="Найти систему…"
                    aria-label="Поиск интеграций"
                />
                <button
                    v-if="searchQuery"
                    type="button"
                    class="brs-search-clear"
                    aria-label="Очистить поиск"
                    @click="searchQuery = ''"
                >
                    <i class="pi pi-times"></i>
                </button>
            </div>
            <span v-if="query" class="brs-search-hint">Активные системы показаны первыми</span>
        </div>

        <div v-if="loading" class="brs-client-grid" aria-label="Загрузка интеграций">
            <Skeleton v-for="index in 4" :key="index" height="10.5rem" border-radius="18px" />
        </div>

        <div v-else-if="error" class="brs-state brs-state--error">
            <span class="brs-state-icon"><i class="pi pi-exclamation-triangle"></i></span>
            <strong>Интеграции не загрузились</strong>
            <p>{{ errorDetail || 'Проверьте соединение и попробуйте снова.' }}</p>
            <Button label="Повторить" icon="pi pi-refresh" outlined @click="$emit('retry')" />
        </div>

        <div v-else-if="!clients.length" class="brs-state">
            <span class="brs-state-icon"><i class="pi pi-box"></i></span>
            <strong>Интеграций пока нет</strong>
            <p>Добавьте первую систему и выдайте ей ключ доступа.</p>
            <Button v-if="canCreate" label="Добавить систему" icon="pi pi-plus" @click="$emit('create')" />
        </div>

        <div v-else-if="query && !filteredClients.length" class="brs-state brs-state--compact">
            <span class="brs-state-icon"><i class="pi pi-search"></i></span>
            <strong>Ничего не найдено</strong>
            <p>Попробуйте другое название или очистите поиск.</p>
            <Button
                label="Очистить поиск"
                icon="pi pi-times"
                severity="secondary"
                outlined
                @click="searchQuery = ''"
            />
        </div>

        <TransitionGroup v-else name="brs-client" tag="div" class="brs-client-grid">
            <article
                v-for="client in filteredClients"
                :key="client.id"
                class="brs-client-card"
                :class="{ 'brs-client-card--off': !client.isActive }"
            >
                <div class="brs-client-head">
                    <span class="brs-client-icon"><i class="pi pi-box"></i></span>
                    <div class="brs-client-title">
                        <strong>{{ client.name }}</strong>
                        <div class="brs-client-badges">
                            <Tag
                                :value="client.isActive ? 'Активна' : 'Выключена'"
                                :severity="client.isActive ? 'success' : 'danger'"
                            />
                            <Tag
                                v-if="client.createdAt"
                                :value="formatDateRuShort(client.createdAt)"
                                severity="secondary"
                            />
                        </div>
                    </div>
                </div>

                <div class="brs-client-key">
                    <code>{{ visibleKey(client) }}</code>
                    <Button
                        :icon="revealed.has(client.id) ? 'pi pi-eye-slash' : 'pi pi-eye'"
                        severity="secondary"
                        text
                        rounded
                        size="small"
                        :aria-label="revealed.has(client.id) ? 'Скрыть ключ' : 'Показать ключ'"
                        @click="toggleReveal(client.id)"
                    />
                    <Button
                        :icon="copiedId === client.id ? 'pi pi-check' : 'pi pi-copy'"
                        :severity="copiedId === client.id ? 'success' : 'secondary'"
                        text
                        rounded
                        size="small"
                        :aria-label="copiedId === client.id ? 'Ключ скопирован' : 'Скопировать ключ'"
                        @click="copyKey(client)"
                    />
                </div>

                <div class="brs-client-footer">
                    <label class="brs-client-toggle">
                        <ToggleSwitch
                            :model-value="client.isActive"
                            :disabled="!canUpdate || updatingIds.has(client.id)"
                            @update:model-value="(value) => $emit('toggle', client, value)"
                        />
                        <span>{{ updatingIds.has(client.id) ? 'Сохраняем…' : 'Доступ' }}</span>
                    </label>
                    <div class="brs-client-actions">
                        <Button
                            v-if="canUpdate"
                            icon="pi pi-pencil"
                            severity="secondary"
                            text
                            rounded
                            size="small"
                            aria-label="Редактировать систему"
                            @click="$emit('edit', client)"
                        />
                        <Button
                            v-if="canDelete"
                            icon="pi pi-trash"
                            severity="danger"
                            text
                            rounded
                            size="small"
                            aria-label="Удалить систему"
                            @click="$emit('delete', client)"
                        />
                    </div>
                </div>
            </article>
        </TransitionGroup>
    </section>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { formatDateRuShort } from '@/utils/date.js';

const props = defineProps({
    clients: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    error: { type: Boolean, default: false },
    errorDetail: { type: String, default: '' },
    activeCount: { type: Number, default: 0 },
    updatingIds: { type: Set, default: () => new Set() },
    canCreate: { type: Boolean, default: false },
    canUpdate: { type: Boolean, default: false },
    canDelete: { type: Boolean, default: false },
});

const emit = defineEmits(['create', 'edit', 'delete', 'toggle', 'copy', 'retry']);

const revealed = ref(new Set());
const searchQuery = ref('');
const copiedId = ref(null);
let copiedTimer = null;

const query = computed(() => searchQuery.value.trim().toLocaleLowerCase('ru-RU'));

const filteredClients = computed(() => {
    const normalized = query.value;

    return [...props.clients]
        .filter((client) => (
            !normalized
            || String(client.name || '').toLocaleLowerCase('ru-RU').includes(normalized)
            || String(client.key || '').toLocaleLowerCase('ru-RU').includes(normalized)
        ))
        .sort((left, right) => {
            if (left.isActive !== right.isActive) return left.isActive ? -1 : 1;
            return String(left.name || '').localeCompare(String(right.name || ''), 'ru-RU');
        });
});

const copyKey = (client) => {
    copiedId.value = client.id;

    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
        copiedId.value = null;
    }, 1600);

    emit('copy', client);
};

onUnmounted(() => {
    if (copiedTimer) clearTimeout(copiedTimer);
});

const toggleReveal = (id) => {
    if (revealed.value.has(id)) {
        revealed.value.delete(id);
    } else {
        revealed.value.add(id);
    }

    revealed.value = new Set(revealed.value);
};

const visibleKey = (client) => {
    if (revealed.value.has(client.id)) return client.key || '—';

    const key = client.key || '';
    if (key.length <= 8) return '•'.repeat(Math.max(key.length, 8));

    return `${key.slice(0, 4)}••••${key.slice(-4)}`;
};
</script>
