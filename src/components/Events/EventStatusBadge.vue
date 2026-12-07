<template>
    <Tag
        v-if="meta"
        :value="meta.label"
        :severity="meta.severity"
        class="event-status-badge"
    />
</template>

<script setup>
import { computed } from 'vue';

import Tag from 'primevue/tag';

import { getEventStatusMeta } from '@/utils/eventStatus.js';

const props = defineProps({
    statement: {
        type: [String, Number],
        default: '',
    },
});

const meta = computed(() => getEventStatusMeta(props.statement));
</script>

<style scoped>
.event-status-badge {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.03em;
    text-transform: uppercase;
}
</style>
