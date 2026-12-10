<template>
    <div
        class="qr-code-image"
        :class="{ 'qr-code-image--transparent': transparent }"
        :style="{ width: `${size}px`, maxWidth: '100%', aspectRatio: '1' }"
    >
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
    transparent: {
        type: Boolean,
        default: false,
    },
    gradientFrom: {
        type: String,
        default: '',
    },
    gradientTo: {
        type: String,
        default: '',
    },
    gradientRotation: {
        type: Number,
        default: Math.PI / 4,
    },
    size: {
        type: Number,
        default: 220,
    },
    margin: {
        type: Number,
        default: 8,
    },
    type: {
        type: String,
        default: 'svg',
    },
    cornersSquareType: {
        type: String,
        default: '',
    },
    cornersDotType: {
        type: String,
        default: '',
    },
});

const DOTS_TYPES = new Set(['square', 'rounded', 'dots', 'extra-rounded', 'classy', 'classy-rounded']);
const CORNERS_SQUARE_TYPES = new Set(['square', 'dot', 'extra-rounded']);
const CORNERS_DOT_TYPES = new Set(['square', 'dot']);

const containerRef = ref(null);
let qr = null;
let themeObserver = null;
let themeFrame = 0;

const resolveDotsType = () => (DOTS_TYPES.has(props.form) ? props.form : 'square');
const resolveCornersSquareType = () =>
    CORNERS_SQUARE_TYPES.has(props.cornersSquareType) ? props.cornersSquareType : undefined;
const resolveCornersDotType = () =>
    CORNERS_DOT_TYPES.has(props.cornersDotType) ? props.cornersDotType : undefined;

const resolveCssColor = (value) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return '';

    const match = raw.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
    if (!match) return raw;

    const resolved = containerRef.value
        ? getComputedStyle(containerRef.value).getPropertyValue(match[1]).trim()
        : '';

    return resolved || (match[2] ? resolveCssColor(match[2]) : raw);
};

const normalizeColor = (value, fallback) => {
    const raw = resolveCssColor(value);
    if (!raw) return fallback;

    return /^[0-9a-f]{3,8}$/i.test(raw) ? `#${raw}` : raw;
};

// qr-code-styling uses qrcode-generator's default byte encoder, which truncates
// each char code to one byte. Pass UTF-8 bytes as a binary string so Cyrillic
// payloads (payment QR) survive the encoding.
const toQrData = (value) => {
    if (!value || !/[^\x00-\x7F]/.test(value)) return value;

    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);

    return binary;
};

const buildGradient = (from, to) => {
    if (!from || !to) return null;

    return {
        type: 'linear',
        rotation: props.gradientRotation,
        colorStops: [
            { offset: 0, color: from },
            { offset: 1, color: to },
        ],
    };
};

const buildOptions = () => {
    const color = normalizeColor(props.color, '#111827');
    const backgroundColor = normalizeColor(props.backgroundColor, '#ffffff');
    const gradient = buildGradient(
        normalizeColor(props.gradientFrom, ''),
        normalizeColor(props.gradientTo, ''),
    );
    const fill = gradient ? { gradient } : { color };

    return {
        type: props.type,
        width: props.size,
        height: props.size,
        data: toQrData(props.value) || ' ',
        margin: props.margin,
        qrOptions: { errorCorrectionLevel: 'M' },
        dotsOptions: { ...fill, type: resolveDotsType() },
        backgroundOptions: props.transparent ? { color: 'transparent' } : { color: backgroundColor },
        cornersSquareOptions: {
            ...fill,
            ...(resolveCornersSquareType() ? { type: resolveCornersSquareType() } : {}),
        },
        cornersDotOptions: {
            ...fill,
            ...(resolveCornersDotType() ? { type: resolveCornersDotType() } : {}),
        },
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

const hasCssVariableColor = () =>
    [props.color, props.backgroundColor, props.gradientFrom, props.gradientTo].some(
        (value) => typeof value === 'string' && value.includes('var('),
    );

const scheduleThemeRender = () => {
    if (!hasCssVariableColor()) return;

    cancelAnimationFrame(themeFrame);
    themeFrame = requestAnimationFrame(() => {
        themeFrame = 0;
        render();
    });
};

onMounted(() => {
    render();

    if (typeof MutationObserver === 'undefined') return;

    themeObserver = new MutationObserver(scheduleThemeRender);
    themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'style'],
    });
});

watch(
    () => [
        props.value,
        props.form,
        props.color,
        props.backgroundColor,
        props.transparent,
        props.gradientFrom,
        props.gradientTo,
        props.gradientRotation,
        props.size,
        props.margin,
        props.type,
        props.cornersSquareType,
        props.cornersDotType,
    ],
    render,
);

onBeforeUnmount(() => {
    themeObserver?.disconnect();
    themeObserver = null;
    cancelAnimationFrame(themeFrame);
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

.qr-code-image--transparent {
    border-radius: 0;
    background: transparent;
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
