<template>
    <svg
        ref="svgRef"
        class="barcode-image"
        role="img"
        :aria-label="value || 'Штрихкод'"
    ></svg>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import JsBarcode from 'jsbarcode';

const props = defineProps({
    value: {
        type: String,
        default: '',
    },
    format: {
        type: String,
        default: 'CODE128',
    },
    height: {
        type: Number,
        default: 70,
    },
    width: {
        type: Number,
        default: 2,
    },
    displayValue: {
        type: Boolean,
        default: false,
    },
    margin: {
        type: Number,
        default: 8,
    },
});

const svgRef = ref(null);

const render = () => {
    if (!svgRef.value) return;

    if (!props.value) {
        svgRef.value.innerHTML = '';
        return;
    }

    try {
        JsBarcode(svgRef.value, props.value, {
            format: props.format,
            height: props.height,
            width: props.width,
            displayValue: props.displayValue,
            margin: props.margin,
            background: '#ffffff',
            lineColor: '#111827',
        });
    } catch (error) {
        console.debug('Barcode render failed:', error);
        svgRef.value.innerHTML = '';
    }
};

onMounted(render);

watch(
    () => [props.value, props.format, props.height, props.width, props.displayValue, props.margin],
    render,
);

onBeforeUnmount(() => {
    if (svgRef.value) svgRef.value.innerHTML = '';
});
</script>

<style scoped>
.barcode-image {
    display: block;
    max-width: 100%;
    margin: 0 auto;
}
</style>
