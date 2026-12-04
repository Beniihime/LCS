<template>
    <div class="qr-code-image" :style="{ width: `${size}px`, height: `${size}px` }">
        <div ref="containerRef" class="qr-code-canvas"></div>
        <span v-if="!value" class="qr-code-placeholder">Нет кода</span>
    </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import QRCodeStyling from 'qr-code-styling';

const props = defineProps({
    value: {
        type: String,
        default: '',
    },
    form: {
        type: String,
        default: 'square',
    },
    color: {
        type: String,
        default: '#111827',
    },
    backgroundColor: {
        type: String,
        default: '#ffffff',
    },
    size: {
        type: Number,
        default: 220,
    },
    margin: {
        type: Number,
        default: 8,
    },
});

const DOTS_TYPES = new Set(['square', 'rounded', 'dots', 'extra-rounded', 'classy', 'classy-rounded']);

const containerRef = ref(null);
let qr = null;

const resolveDotsType = () => (DOTS_TYPES.has(props.form) ? props.form : 'square');

const normalizeColor = (value, fallback) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return fallback;

    return /^[0-9a-f]{3,8}$/i.test(raw) ? `#${raw}` : raw;
};

const buildOptions = () => {
    const color = normalizeColor(props.color, '#111827');
    const backgroundColor = normalizeColor(props.backgroundColor, '#ffffff');

    return {
        width: props.size,
        height: props.size,
        data: props.value || ' ',
        margin: props.margin,
        qrOptions: { errorCorrectionLevel: 'M' },
        dotsOptions: { color, type: resolveDotsType() },
        backgroundOptions: { color: backgroundColor },
        cornersSquareOptions: { color },
        cornersDotOptions: { color },
    };
};

const render = () => {
    if (!containerRef.value) return;

    if (!props.value) {
        qr = null;
        containerRef.value.innerHTML = '';
        return;
    }

    if (!qr) {
        qr = new QRCodeStyling(buildOptions());
        containerRef.value.innerHTML = '';
        qr.append(containerRef.value);
    } else {
        qr.update(buildOptions());
    }
};

onMounted(render);

watch(
    () => [props.value, props.form, props.color, props.backgroundColor, props.size, props.margin],
    render,
);

onBeforeUnmount(() => {
    qr = null;
    if (containerRef.value) containerRef.value.innerHTML = '';
});

const getRawData = (format = 'png') => {
    if (!qr || !props.value) {
        return Promise.reject(new Error('QR is empty'));
    }

    return qr.getRawData(format);
};

defineExpose({ getRawData });
</script>

<style scoped>
.qr-code-image {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 12px;
    background: #ffffff;
}

.qr-code-canvas {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
}

.qr-code-canvas :deep(canvas),
.qr-code-canvas :deep(svg) {
    max-width: 100%;
    max-height: 100%;
}

.qr-code-placeholder {
    color: var(--p-text-muted-color, var(--p-grey-1));
    font-size: 0.85rem;
}
</style>
