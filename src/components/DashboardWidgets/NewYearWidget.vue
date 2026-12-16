<template>
    <div class="panel-card new-year-widget">
        <div class="ny-snow" aria-hidden="true">
            <span class="ny-blob ny-blob--1"></span>
            <span class="ny-blob ny-blob--2"></span>
            <span class="ny-flake ny-flake--1">❄</span>
            <span class="ny-flake ny-flake--2">❄</span>
        </div>

        <div class="panel-header ny-header">
            <h3>До Нового года</h3>
            <span class="ny-date">{{ targetLabel }}</span>
        </div>

        <div v-if="isCelebration" class="ny-celebration">
            <i class="pi pi-sparkles" aria-hidden="true"></i>
            <strong>С Новым годом!</strong>
            <span>Пусть новый год будет добрым</span>
        </div>

        <div v-else class="ny-countdown" role="timer" aria-live="off">
            <div class="ny-timer">
                <span v-for="(unit, unitIndex) in clockUnits" :key="unit.key" class="ny-unit">
                    <span class="ny-unit-digits">
                        <span
                            v-for="(cell, index) in digitCells[unitIndex]"
                            :key="index"
                            class="ny-digit"
                            :style="{ '--ny-dir': cell.dir }"
                        >
                            <Transition name="ny-flow">
                                <strong :key="cell.id">{{ cell.value }}</strong>
                            </Transition>
                        </span>
                    </span>
                    <span class="ny-unit-label">{{ unit.label }}</span>
                </span>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { pluralize } from '@/utils/events.js';

const TICK_MS = 1000;

const now = ref(new Date());
let timer = null;

const isCelebration = computed(() => (
    now.value.getMonth() === 0 && now.value.getDate() === 1
));

const target = computed(() => {
    const year = now.value.getFullYear();
    return new Date(isCelebration.value ? year : year + 1, 0, 1);
});

const targetLabel = computed(() => (
    isCelebration.value ? 'Сегодня' : `1 января ${target.value.getFullYear()}`
));

const units = computed(() => {
    const total = Math.max(0, Math.floor((target.value.getTime() - now.value.getTime()) / TICK_MS));

    return {
        days: Math.floor(total / 86400),
        hours: Math.floor((total % 86400) / 3600),
        minutes: Math.floor((total % 3600) / 60),
        seconds: total % 60,
    };
});

const dayLabel = computed(() => (
    pluralize(units.value.days, ['день', 'дня', 'дней'])
));

const two = (value) => String(value).padStart(2, '0');

const digitsOf = (value) => two(value).split('');

const clockUnits = computed(() => [
    { key: 'days', digits: String(units.value.days).split(''), label: dayLabel.value },
    { key: 'hours', digits: digitsOf(units.value.hours), label: 'ч' },
    { key: 'minutes', digits: digitsOf(units.value.minutes), label: 'мин' },
    { key: 'seconds', digits: digitsOf(units.value.seconds), label: 'сек' },
]);

// Поцифровой «number flow»: меняющиеся цифры выезжают снизу/сверху в зависимости
// от направления счёта, старые — уезжают в противоположную сторону. Неизменные
// цифры остаются на месте: у них не меняется id, значит Transition не запускается.
const digitCells = ref([]);
const prevDigits = new Map();
const lastIds = new Map();
const lastDir = new Map();
let cellSeq = 0;

const buildCells = (list) => list.map((unit) => {
    const prev = prevDigits.get(unit.key) || [];
    const cells = unit.digits.map((digit, index) => {
        const idKey = `${unit.key}-${index}`;
        const before = prev[index];
        const changed = before !== undefined && before !== digit;
        let id = lastIds.get(idKey);
        if (id === undefined || changed) {
            cellSeq += 1;
            id = `${idKey}-${cellSeq}`;
            lastIds.set(idKey, id);
        }
        if (changed) lastDir.set(idKey, Number(digit) > Number(before) ? 1 : -1);
        return { id, value: digit, dir: lastDir.get(idKey) || 1 };
    });
    prevDigits.set(unit.key, [...unit.digits]);
    return cells;
});

digitCells.value = buildCells(clockUnits.value);
watch(clockUnits, (list) => {
    digitCells.value = buildCells(list);
}, { flush: 'post' });

onMounted(() => {
    timer = setInterval(() => {
        now.value = new Date();
    }, TICK_MS);
});

onUnmounted(() => {
    if (timer) clearInterval(timer);
});
</script>

<style scoped src="./dashboardWidget.css"></style>

<style scoped>
.new-year-widget {
    --ny-ink: #0f172a;
    --ny-heading: #1e293b;
    --ny-muted: rgba(71, 85, 105, 0.72);
    --ny-divider: rgba(15, 23, 42, 0.1);
    --ny-chip-bg: rgba(255, 255, 255, 0.72);
    --ny-chip-border: rgba(15, 23, 42, 0.1);
    --ny-chip-ink: #5b6780;
    --ny-flake: #6366f1;
    --ny-glow: rgba(129, 140, 248, 0.18);
    --ny-digit-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
    --ny-blob-1: rgba(167, 139, 250, 0.85);
    --ny-blob-2: rgba(56, 189, 248, 0.75);
    --ny-blob-opacity: 0.5;

    position: relative;
    isolation: isolate;
    overflow: hidden;
    color: var(--ny-ink);
    border-color: rgba(99, 102, 241, 0.22);
    background:
        radial-gradient(1.5px 1.5px at 14% 18%, rgba(99, 102, 241, 0.35), transparent 100%),
        radial-gradient(1.5px 1.5px at 94% 26%, rgba(99, 102, 241, 0.28), transparent 100%),
        radial-gradient(1px 1px at 6% 86%, rgba(99, 102, 241, 0.3), transparent 100%),
        radial-gradient(1px 1px at 62% 22%, rgba(99, 102, 241, 0.25), transparent 100%),
        radial-gradient(120% 105% at 88% 0%, rgba(167, 139, 250, 0.3), transparent 55%),
        radial-gradient(90% 85% at 0% 100%, rgba(56, 189, 248, 0.22), transparent 60%),
        linear-gradient(140deg, #f7f9ff, #edf0ff 55%, #e9e3ff);
}

.new-year-widget:hover {
    border-color: rgba(129, 140, 248, 0.45);
}

.p-dark .new-year-widget {
    --ny-ink: #eef2ff;
    --ny-heading: #f8fafc;
    --ny-muted: rgba(199, 210, 254, 0.55);
    --ny-divider: rgba(226, 232, 255, 0.16);
    --ny-chip-bg: rgba(255, 255, 255, 0.06);
    --ny-chip-border: rgba(226, 232, 255, 0.16);
    --ny-chip-ink: rgba(210, 219, 255, 0.72);
    --ny-flake: #c7d2fe;
    --ny-glow: rgba(129, 140, 248, 0.3);
    --ny-digit-shadow: 0 0 18px rgba(165, 180, 252, 0.32);
    --ny-blob-1: rgba(167, 139, 250, 0.8);
    --ny-blob-2: rgba(56, 189, 248, 0.6);
    --ny-blob-opacity: 0.62;

    border-color: rgba(148, 163, 248, 0.3);
}

.new-year-widget::after {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
        radial-gradient(1.5px 1.5px at 14% 18%, rgba(255, 255, 255, 0.6), transparent 100%),
        radial-gradient(1.5px 1.5px at 94% 26%, rgba(255, 255, 255, 0.45), transparent 100%),
        radial-gradient(1px 1px at 6% 86%, rgba(255, 255, 255, 0.45), transparent 100%),
        radial-gradient(1px 1px at 62% 22%, rgba(255, 255, 255, 0.4), transparent 100%),
        radial-gradient(1px 1px at 52% 8%, rgba(255, 255, 255, 0.35), transparent 100%),
        radial-gradient(1px 1px at 97% 68%, rgba(255, 255, 255, 0.3), transparent 100%),
        radial-gradient(120% 105% at 88% 0%, rgba(167, 139, 250, 0.45), transparent 55%),
        radial-gradient(90% 85% at 0% 100%, rgba(56, 189, 248, 0.24), transparent 60%),
        linear-gradient(140deg, #090f22, #1b1848 55%, #2c2a74);
    opacity: 0;
    transition: opacity 700ms ease;
    content: '';
    pointer-events: none;
}

.p-dark .new-year-widget::after {
    opacity: 1;
}

.p-dark .new-year-widget:hover {
    border-color: rgba(196, 181, 253, 0.55);
}

.ny-snow {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
}

.ny-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(36px);
    opacity: var(--ny-blob-opacity);
    will-change: transform;
    animation: ny-float 26s ease-in-out infinite alternate;
}

.ny-blob--1 {
    top: -55%;
    left: -12%;
    width: 62%;
    height: 150%;
    background: radial-gradient(circle at 40% 40%, var(--ny-blob-1), transparent 68%);
}

.ny-blob--2 {
    right: -14%;
    bottom: -60%;
    width: 58%;
    height: 150%;
    background: radial-gradient(circle at 55% 45%, var(--ny-blob-2), transparent 68%);
    animation-direction: alternate-reverse;
    animation-duration: 34s;
    animation-delay: -9s;
}

.new-year-widget,
.new-year-widget .ny-header h3,
.new-year-widget .ny-date,
.new-year-widget .ny-unit-label,
.new-year-widget .ny-digit strong,
.new-year-widget .ny-flake,
.new-year-widget .ny-timer::before,
.new-year-widget .ny-celebration strong,
.new-year-widget .ny-celebration span {
    transition:
        color 500ms ease,
        border-color 500ms ease,
        background-color 500ms ease,
        text-shadow 500ms ease;
}

.ny-flake {
    position: absolute;
    color: var(--ny-flake);
    font-size: 5.5rem;
    line-height: 1;
    opacity: 0.16;
    animation: ny-spin 42s linear infinite;
}

.ny-flake--1 {
    top: -1.4rem;
    right: -1.2rem;
}

.ny-flake--2 {
    bottom: -1.6rem;
    left: -1rem;
    font-size: 3.8rem;
    opacity: 0.13;
    animation-direction: reverse;
    animation-duration: 56s;
}

.ny-header,
.ny-countdown,
.ny-celebration {
    position: relative;
    z-index: 1;
}

.ny-header {
    align-items: baseline;
    margin-bottom: 0.65rem;
}

.ny-header h3 {
    color: var(--ny-heading);
    font-size: 1rem;
    letter-spacing: 0.01em;
}

.ny-date {
    padding: 0.16rem 0.5rem;
    border: 1px solid var(--ny-chip-border);
    border-radius: 999px;
    background: var(--ny-chip-bg);
    color: var(--ny-chip-ink);
    font-size: 0.56rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    white-space: nowrap;
}

.ny-countdown {
    display: flex;
    justify-content: center;
}

.ny-timer {
    position: relative;
    display: flex;
    width: 100%;
    align-items: stretch;
    justify-content: center;
    padding: 0.15rem 0;
}

.ny-timer::before {
    position: absolute;
    inset: -6% -2%;
    z-index: -1;
    border-radius: 50%;
    background: radial-gradient(50% 65% at 50% 50%, var(--ny-glow), transparent 72%);
    content: '';
    filter: blur(10px);
}

.ny-unit {
    display: flex;
    min-width: 0;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 0.15rem 0.55rem;
}

.ny-unit + .ny-unit {
    border-left: 1px solid var(--ny-divider);
}

.ny-unit-digits {
    display: inline-flex;
    gap: 1px;
}

.ny-unit-label {
    color: var(--ny-muted);
    font-size: 0.56rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
}

.ny-digit {
    position: relative;
    display: inline-grid;
    width: 0.62em;
    height: 1.1em;
    place-items: center;
    overflow: hidden;
    font-size: clamp(1.75rem, 13cqi, 3.25rem);
}

.ny-digit strong {
    grid-area: 1 / 1;
    color: var(--ny-ink);
    font-size: 1em;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    text-shadow: var(--ny-digit-shadow);
}

.new-year-widget .ny-digit .ny-flow-enter-active,
.new-year-widget .ny-digit .ny-flow-leave-active {
    transition:
        transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 320ms ease,
        filter 420ms ease;
    will-change: transform, opacity, filter;
}

.ny-flow-enter-from {
    opacity: 0;
    filter: blur(4px);
    transform: translateY(calc(var(--ny-dir, 1) * 105%));
}

.ny-flow-leave-to {
    opacity: 0;
    filter: blur(4px);
    transform: translateY(calc(var(--ny-dir, 1) * -105%));
}

.ny-unit:first-child .ny-digit strong {
    color: var(--p-primary-color);
}

.ny-unit:first-child .ny-unit-label {
    color: color-mix(in srgb, var(--p-primary-color) 70%, transparent);
}

.ny-celebration {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    padding: 0.5rem 0 0.25rem;
    text-align: center;
}

.ny-celebration .pi {
    color: var(--p-primary-color);
    font-size: 1.5rem;
    animation: ny-twinkle 2.4s ease-in-out infinite;
}

.ny-celebration strong {
    color: var(--ny-heading);
    font-size: 1.25rem;
    letter-spacing: 0.01em;
}

.ny-celebration span {
    color: var(--ny-muted);
    font-size: 0.8rem;
}

@keyframes ny-float {
    0% {
        transform: translate3d(-8%, -5%, 0) rotate(-4deg) scale(1);
    }

    50% {
        transform: translate3d(6%, 4%, 0) rotate(3deg) scale(1.1);
    }

    100% {
        transform: translate3d(-2%, 6%, 0) rotate(-2deg) scale(0.95);
    }
}

@keyframes ny-spin {
    to {
        transform: rotate(360deg);
    }
}

@keyframes ny-twinkle {
    0%,
    100% {
        opacity: 0.6;
        transform: scale(0.94);
    }
    50% {
        opacity: 1;
        transform: scale(1.06);
    }
}

@media (prefers-reduced-motion: reduce) {
    .ny-blob,
    .ny-flake,
    .ny-celebration .pi {
        animation: none;
    }

    .new-year-widget .ny-digit .ny-flow-enter-active,
    .new-year-widget .ny-digit .ny-flow-leave-active {
        transition: none;
    }
}

@container (max-width: 20rem) {
    .ny-date {
        display: none;
    }
}

@container (max-width: 19rem) {
    .ny-unit {
        padding: 0.15rem 0.3rem;
    }

    .ny-unit-label {
        letter-spacing: 0.06em;
    }
}
</style>
