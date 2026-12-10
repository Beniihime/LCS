<template>
    <div
        class="brs-node"
        :class="{
            'brs-node--dirty': isDirty,
            'brs-node--failed': isFailed,
            'brs-node--group': node.data.isGroup,
        }"
    >
        <div class="brs-node-row" :style="{ '--brs-depth': depth }">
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

            <label
                v-if="canUpdate && !node.data.isGroup"
                class="brs-node-select"
                :title="selectedKeys.has(node.key) ? 'Снять выбор' : 'Выбрать категорию'"
                @click.stop
            >
                <input
                    type="checkbox"
                    :checked="selectedKeys.has(node.key)"
                    :aria-label="`Выбрать категорию ${node.data.name}`"
                    @change="$emit('toggle-select', node)"
                />
            </label>
            <span v-else class="brs-node-select brs-node-select--empty"></span>

            <span class="brs-node-icon" :class="{ 'brs-node-icon--group': node.data.isGroup }">
                <i :class="node.data.isGroup ? 'pi pi-folder' : 'pi pi-tag'"></i>
            </span>

            <div class="brs-node-main">
                <template v-if="editing">
                    <Textarea
                        ref="nameInput"
                        v-model="node.data.name"
                        class="brs-node-name-input"
                        placeholder="Название"
                        :maxlength="350"
                        :rows="2"
                        :invalid="Boolean(nameError)"
                        @input="resizeNameInput"
                        @keydown.enter.prevent="$emit('done', node)"
                        @keydown.esc.prevent="$emit('reset', node)"
                    />
                    <small v-if="nameError" class="brs-field-error">{{ nameError }}</small>
                </template>
                <template v-else>
                    <span class="brs-node-name" :title="node.data.name || 'Без названия'">{{ node.data.name || 'Без названия' }}</span>
                    <span class="brs-node-meta">
                        <template v-if="node.data.isGroup">
                            {{ node.loaded ? `${childCount} вложенных` : 'Группа категорий' }}
                        </template>
                        <template v-else>
                            {{ responsibleCount }} ответственных
                        </template>
                        <span class="brs-node-dot">·</span>
                        {{ formatDateRuShort(node.data.createdAt) }}
                    </span>
                </template>
            </div>

            <div class="brs-node-values">
                <template v-if="node.data.isGroup">
                    <span class="brs-node-group-label">Группа</span>
                </template>
                <template v-else-if="editing">
                    <label class="brs-inline-field">
                        <span>Баллы</span>
                        <InputNumber
                            v-model="node.data.score"
                            :min="0"
                            :max="1000"
                            :use-grouping="false"
                            input-class="brs-number-input"
                            @keydown.enter.prevent="$emit('done', node)"
                            @keydown.esc.prevent="$emit('reset', node)"
                        />
                    </label>
                    <label class="brs-inline-field">
                        <span>Срок, мес.</span>
                        <InputNumber
                            v-model="node.data.scoreLifeTime"
                            :min="0"
                            :use-grouping="false"
                            input-class="brs-number-input"
                            @keydown.enter.prevent="$emit('done', node)"
                            @keydown.esc.prevent="$emit('reset', node)"
                        />
                    </label>
                    <ToggleSwitch v-model="node.data.isActive" />
                </template>
                <template v-else>
                    <span class="brs-chip">{{ node.data.score }} б.</span>
                    <span class="brs-chip">{{ node.data.scoreLifeTime ?? '∞' }} мес.</span>
                    <Tag
                        :value="node.data.isActive ? 'Активна' : 'Выключена'"
                        :severity="node.data.isActive ? 'success' : 'danger'"
                        class="brs-status-tag"
                    />
                </template>
            </div>

            <div class="brs-node-actions">
                <template v-if="editing">
                    <Button
                        icon="pi pi-check"
                        severity="success"
                        text
                        rounded
                        aria-label="Готово"
                        title="Готово"
                        @click="$emit('done', node)"
                    />
                    <Button
                        icon="pi pi-times"
                        severity="secondary"
                        text
                        rounded
                        aria-label="Отменить изменения"
                        title="Отменить изменения"
                        @click="$emit('reset', node)"
                    />
                </template>
                <template v-else>
                    <Button
                        v-if="canCreate && node.data.isGroup"
                        icon="pi pi-folder-plus"
                        severity="secondary"
                        text
                        rounded
                        aria-label="Добавить подгруппу"
                        title="Добавить подгруппу"
                        @click="$emit('create', node, true)"
                    />
                    <Button
                        v-if="canCreate && node.data.isGroup"
                        icon="pi pi-plus"
                        severity="secondary"
                        text
                        rounded
                        aria-label="Добавить категорию"
                        title="Добавить категорию"
                        @click="$emit('create', node, false)"
                    />
                    <Button
                        v-if="canUpdate"
                        ref="editButton"
                        icon="pi pi-pencil"
                        severity="secondary"
                        text
                        rounded
                        aria-label="Редактировать"
                        title="Редактировать"
                        @click="$emit('edit', node)"
                    />
                    <Button
                        v-if="canUpdate && isDirty"
                        icon="pi pi-undo"
                        severity="warn"
                        text
                        rounded
                        aria-label="Сбросить изменения"
                        title="Сбросить изменения"
                        @click="$emit('reset', node)"
                    />
                </template>
            </div>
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
                    <BrsCategoryNode
                        v-for="child in node.children"
                        :key="child.key"
                        :node="child"
                        :depth="depth + 1"
                        :expanded-keys="expandedKeys"
                        :editing-keys="editingKeys"
                        :dirty-keys="dirtyKeys"
                        :failed-keys="failedKeys"
                        :selected-keys="selectedKeys"
                        :can-update="canUpdate"
                        :can-create="canCreate"
                        @toggle="$emit('toggle', $event)"
                        @edit="$emit('edit', $event)"
                        @done="$emit('done', $event)"
                        @reset="$emit('reset', $event)"
                        @create="(parent, isGroup) => $emit('create', parent, isGroup)"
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
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { formatDateRuShort } from '@/utils/date.js';
import { useHeightTransition } from '@/composables/useHeightTransition.js';

const props = defineProps({
    node: { type: Object, required: true },
    depth: { type: Number, default: 0 },
    expandedKeys: { type: Object, default: () => ({}) },
    editingKeys: { type: Set, default: () => new Set() },
    dirtyKeys: { type: Set, default: () => new Set() },
    failedKeys: { type: Set, default: () => new Set() },
    selectedKeys: { type: Set, default: () => new Set() },
    canUpdate: { type: Boolean, default: false },
    canCreate: { type: Boolean, default: false },
});

defineEmits(['toggle', 'edit', 'done', 'reset', 'create']);

const {
    onBeforeEnter,
    onEnter,
    onAfterEnter,
    onLeave,
    onAfterLeave,
} = useHeightTransition();

const expanded = computed(() => Boolean(props.expandedKeys[props.node.key]));
const editing = computed(() => props.editingKeys.has(props.node.key));
const isDirty = computed(() => props.dirtyKeys.has(props.node.key));
const isFailed = computed(() => props.failedKeys.has(props.node.key));
const childCount = computed(() => props.node.children?.length || 0);
const responsibleCount = computed(() => props.node.data.responsibleIds?.length || 0);
const nameError = computed(() => (
    editing.value && !String(props.node.data.name || '').trim()
        ? 'Название не может быть пустым.'
        : ''
));

const nameInput = ref(null);
const editButton = ref(null);
let nameInputObserver = null;
let nameInputWidth = 0;

const resizeNameInput = () => {
    const input = nameInput.value?.$el;
    if (!input) return;

    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`;
};

const observeNameInput = () => {
    const input = nameInput.value?.$el;
    if (!input || typeof ResizeObserver === 'undefined') return;

    nameInputObserver?.disconnect();
    nameInputWidth = Math.round(input.getBoundingClientRect().width);
    nameInputObserver = new ResizeObserver(([entry]) => {
        const width = Math.round(entry.contentRect.width);
        if (width === nameInputWidth) return;

        nameInputWidth = width;
        resizeNameInput();
    });
    nameInputObserver.observe(input);
};

watch(editing, async (value) => {
    await nextTick();

    if (value) {
        const input = nameInput.value?.$el;
        input?.focus();
        input?.select?.();
        observeNameInput();
        resizeNameInput();
        return;
    }

    nameInputObserver?.disconnect();
    nameInputObserver = null;
    editButton.value?.$el?.focus();
});

onBeforeUnmount(() => nameInputObserver?.disconnect());
</script>
