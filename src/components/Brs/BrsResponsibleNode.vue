<template>
    <div
        class="brs-node"
        :class="{
            'brs-node--failed': isFailed,
            'brs-node--group': node.data.isGroup,
        }"
    >
        <div class="brs-node-row brs-node-row--responsible" :style="{ '--brs-depth': depth }">
            <button
                v-if="node.data.isGroup"
                type="button"
                class="brs-node-expander"
                :aria-label="expanded ? 'Свернуть' : 'Развернуть'"
                :aria-expanded="expanded"
                :disabled="node.loading"
                @click="$emit('toggle', node)"
            >
                <i :class="node.loading ? 'pi pi-spin pi-spinner' : (expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right')"></i>
            </button>
            <span v-else class="brs-node-expander brs-node-expander--empty"></span>

            <span class="brs-node-icon" :class="{ 'brs-node-icon--group': node.data.isGroup }">
                <i :class="node.data.isGroup ? 'pi pi-folder' : 'pi pi-tag'"></i>
            </span>

            <div class="brs-node-main">
                <span class="brs-node-name">{{ node.data.name || 'Без названия' }}</span>
                <span class="brs-node-meta">
                    {{ node.data.isGroup ? 'Группа' : `${node.data.responsibleIds?.length || 0} назначено` }}
                </span>
            </div>

            <MultiSelect
                :model-value="node.data.responsibleIds || []"
                :options="selectOptions"
                option-label="fullName"
                option-value="id"
                filter
                reset-filter-on-hide
                display="chip"
                placeholder="Ответственные не назначены"
                class="brs-responsibles-select"
                :disabled="!canUpdate"
                :loading="optionsLoading"
                @filter="$emit('filter', $event)"
                @update:model-value="onSelectionChange"
                @hide="$emit('hide')"
            >
                <template #chip="{ value, removeCallback }">
                    <Chip
                        :label="responsibleChipLabel(value)"
                        :removable="isPrimaryResponsible(value)"
                        class="brs-responsible-chip"
                        @remove="removeCallback($event)"
                    />
                </template>
                <template #footer>
                    <div class="brs-responsibles-footer">
                        <span v-if="searchQuery.length < 3" class="brs-responsibles-footer-hint">
                            Введите минимум 3 символа
                        </span>
                        <template v-else>
                            <span class="brs-responsibles-footer-count">
                                Найдено: {{ optionsCount }} · загружено: {{ managerOptions.length }}
                            </span>
                            <Button
                                v-if="optionsPage < optionsTotalPages"
                                label="Загрузить ещё"
                                icon="pi pi-angle-down"
                                severity="secondary"
                                text
                                size="small"
                                :loading="optionsLoading"
                                @click.stop="$emit('load-more')"
                            />
                        </template>
                    </div>
                </template>
            </MultiSelect>
        </div>

        <Transition
            name="brs-expand"
            @before-enter="onBeforeEnter"
            @enter="onEnter"
            @after-enter="onAfterEnter"
            @leave="onLeave"
            @after-leave="onAfterLeave"
        >
            <div v-if="expanded" class="brs-node-children">
                <div v-if="node.loading" class="brs-node-state">
                    <i class="pi pi-spin pi-spinner"></i>
                    <span>Загрузка…</span>
                </div>
                <template v-else-if="node.children?.length">
                    <BrsResponsibleNode
                        v-for="child in node.children"
                        :key="child.key"
                        :node="child"
                        :depth="depth + 1"
                        :expanded-keys="expandedKeys"
                        :failed-keys="failedKeys"
                        :can-update="canUpdate"
                        :manager-options="managerOptions"
                        :search-query="searchQuery"
                        :options-loading="optionsLoading"
                        :options-count="optionsCount"
                        :options-page="optionsPage"
                        :options-total-pages="optionsTotalPages"
                        @toggle="$emit('toggle', $event)"
                        @filter="$emit('filter', $event)"
                        @change="$emit('change', $event)"
                        @hide="$emit('hide')"
                        @load-more="$emit('load-more')"
                    />
                </template>
                <div v-else class="brs-node-state">
                    <i class="pi pi-inbox"></i>
                    <span>Внутри пока пусто</span>
                </div>
            </div>
        </Transition>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import Chip from 'primevue/chip';
import { useHeightTransition } from '@/composables/useHeightTransition.js';

const {
    onBeforeEnter,
    onEnter,
    onAfterEnter,
    onLeave,
    onAfterLeave,
} = useHeightTransition();

const props = defineProps({
    node: { type: Object, required: true },
    depth: { type: Number, default: 0 },
    expandedKeys: { type: Object, default: () => ({}) },
    failedKeys: { type: Set, default: () => new Set() },
    canUpdate: { type: Boolean, default: false },
    managerOptions: { type: Array, default: () => [] },
    searchQuery: { type: String, default: '' },
    optionsLoading: { type: Boolean, default: false },
    optionsCount: { type: Number, default: 0 },
    optionsPage: { type: Number, default: 0 },
    optionsTotalPages: { type: Number, default: 0 },
});

const emit = defineEmits(['toggle', 'filter', 'change', 'hide', 'load-more']);

const expanded = computed(() => Boolean(props.expandedKeys[props.node.key]));
const isFailed = computed(() => props.failedKeys.has(props.node.key));

const managerLabel = (manager) => (
    manager?.fullName
    || [manager?.lastName, manager?.firstName, manager?.middleName].filter(Boolean).join(' ')
    || manager?.email
    || 'Сотрудник'
);

const selectOptions = computed(() => {
    const byId = new Map();

    [...(props.node.data.managers || []), ...props.managerOptions].forEach((manager) => {
        if (manager?.id) byId.set(manager.id, { ...manager, fullName: managerLabel(manager) });
    });

    return [...byId.values()];
});

const managerById = computed(() => new Map(
    selectOptions.value.map((manager) => [manager.id, manager]),
));

const responsibleIds = computed(() => props.node.data.responsibleIds || []);

const isPrimaryResponsible = (id) => responsibleIds.value.indexOf(id) === 0;

const responsibleChipLabel = (id) => {
    const index = responsibleIds.value.indexOf(id);
    return index > 0 ? `+${index}` : shortManagerLabel(id);
};

const shortManagerLabel = (id) => {
    const manager = managerById.value.get(id);

    if (!manager) return 'Сотрудник';

    const lastName = manager.lastName || manager.fullName || 'Сотрудник';
    const initials = [manager.firstName, manager.middleName]
        .filter(Boolean)
        .map((name) => `${name.charAt(0)}.`)
        .join(' ');

    return initials ? `${lastName} ${initials}` : lastName;
};

const onSelectionChange = (ids) => {
    props.node.data.responsibleIds = ids;
    emit('change', props.node);
};
</script>
