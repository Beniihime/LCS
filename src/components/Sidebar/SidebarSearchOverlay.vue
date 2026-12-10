<template>
        <Teleport to="body">
            <div
                v-if="searchOverlayOpen"
                class="global-search"
                role="dialog"
                aria-modal="true"
                aria-label="Поиск по разделам и сервисам"
                :class="{
                    'is-open': !searchOverlayClosing,
                    'is-closing': searchOverlayClosing,
                    'is-morphing': searchOverlayMorphing,
                    'is-genie-closing': searchOverlayClosing && searchOverlayMode === 'morph'
                }"
            >
                <div class="global-search-backdrop" @click="closeSearchOverlay()"></div>

                <div
                    ref="searchOverlayPanel"
                    class="global-search-panel"
                    :style="searchOverlayPanelStyle"
                >
                    <div class="global-search-field">
                        <span class="global-search-icon">
                            <i class="pi pi-search"></i>
                        </span>

                        <div class="global-search-input-wrap">
                            <input
                                ref="searchOverlayInput"
                                v-model="searchQuery"
                                type="text"
                                class="global-search-input"
                                aria-label="Поиск по разделам и сервисам"
                                :aria-controls="searchQuery.trim() ? 'global-search-results' : undefined"
                                :aria-activedescendant="activeSearchIndex >= 0
                                    && displayedNavigationSearchResults.length
                                    ? `global-search-result-${activeSearchIndex}`
                                    : undefined"
                                autocomplete="off"
                                spellcheck="false"
                                @keydown.esc.prevent="closeSearchOverlay()"
                                @keydown.down.prevent="moveSearchSelection(1)"
                                @keydown.up.prevent="moveSearchSelection(-1)"
                                @keydown.enter.prevent="selectSearchResult"
                            />

                            <span
                                v-if="!searchQuery"
                                class="global-search-placeholder"
                                aria-hidden="true"
                            >
                                Поиск по разделам и сервисам
                            </span>
                        </div>

                        <div class="global-search-hint">
                            <span class="global-search-key">Esc</span>
                        </div>
                    </div>

                    <div
                        v-if="searchQuery.trim() && !searchOverlayMorphing"
                        id="global-search-results"
                        ref="searchOverlayResults"
                        class="global-search-results"
                        role="listbox"
                        aria-label="Результаты поиска"
                    >
                        <div v-if="isNavigationSearchLoading" class="global-search-loading">
                            <span v-for="index in 2" :key="index"></span>
                        </div>

                        <template v-else-if="displayedNavigationSearchResults.length">
                            <div class="global-search-results-meta">
                                <span>Найдено</span>
                                <span class="global-search-results-count">
                                    {{ displayedNavigationSearchResults.length }}
                                </span>
                            </div>

                            <button
                                v-for="(item, index) in displayedNavigationSearchResults"
                                :id="`global-search-result-${index}`"
                                :key="item.path"
                                type="button"
                                role="option"
                                class="global-search-result"
                                :class="{ 'is-active': index === activeSearchIndex }"
                                :aria-selected="index === activeSearchIndex"
                                @mouseenter="activeSearchIndex = index"
                                @click="navigateFromSearch(item.path)"
                            >
                                <span class="global-search-result-icon">
                                    <i :class="item.icon"></i>
                                </span>
                                <span class="global-search-result-copy">
                                    <strong>
                                        <template
                                            v-for="(part, partIndex) in highlightParts(item.name)"
                                            :key="partIndex"
                                        >
                                            <mark v-if="part.match">{{ part.text }}</mark>
                                            <template v-else>{{ part.text }}</template>
                                        </template>
                                    </strong>
                                    <small v-if="getResultDescription(item)">
                                        {{ getResultDescription(item) }}
                                    </small>
                                </span>
                                <span class="global-search-result-trailing">
                                    <span v-if="item.section" class="global-search-result-section">
                                        {{ item.section }}
                                    </span>
                                    <i class="pi pi-arrow-up-right global-search-result-arrow"></i>
                                </span>
                            </button>
                        </template>

                        <div v-else class="global-search-empty">
                            <span class="global-search-empty-icon">
                                <i class="pi pi-search"></i>
                            </span>
                            <strong>Ничего не найдено</strong>
                            <span>Попробуйте изменить запрос</span>
                        </div>
                    </div>

                    <div v-if="showSearchFooter" class="global-search-footer">
                        <span class="global-search-footer-hint">
                            <kbd class="global-search-kbd">↑</kbd>
                            <kbd class="global-search-kbd">↓</kbd>
                            навигация
                        </span>
                        <span class="global-search-footer-hint">
                            <kbd class="global-search-kbd">↵</kbd>
                            открыть
                        </span>
                        <span class="global-search-footer-hint global-search-footer-close">
                            <kbd class="global-search-kbd">Esc</kbd>
                            закрыть
                        </span>
                    </div>
                </div>
            </div>
        </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createGenie } from 'genie-web';
import {
    capturePanelSnapshot,
    getPanelShadowState,
    preloadPanelSnapshot,
} from '@/utils/panelSnapshot';

const props = defineProps({
    items: { type: Array, default: () => [] },
});

const router = useRouter();
const route = useRoute();

const searchQuery = ref('');
const displayedNavigationSearchResults = ref([]);
const isNavigationSearchLoading = ref(false);
const searchOverlayOpen = ref(false);
const searchOverlayMode = ref('morph');
const searchOverlayMorphing = ref(false);
const searchOverlayClosing = ref(false);
const searchOverlayPanel = ref(null);
const searchOverlayInput = ref(null);
const searchOverlayResults = ref(null);
const searchOverlayPanelRect = ref({ left: 0, top: 0, width: 0, height: 0 });
const activeSearchIndex = ref(0);
let navigationSearchTimer = null;
let searchOriginRect = null;
let previousBodyOverflow = '';
let searchOpenToken = 0;
let searchGenie = null;
let searchGenieReady = false;
let searchHandoffOverlay = null;
let searchShadowRestoreTimer = null;
let searchSnapshotCache = null;
let cancelSearchSnapshotWarmup = null;

const SEARCH_RESULT_ROW_HEIGHT = 62;
const SEARCH_RESULTS_META_HEIGHT = 30;
const SEARCH_FOOTER_HEIGHT = 38;
const SEARCH_EMPTY_HEIGHT = 140;
const SEARCH_LOADING_HEIGHT = 154;

const showSearchFooter = computed(() => Boolean(
    !searchOverlayMorphing.value
    && searchQuery.value.trim()
    && !isNavigationSearchLoading.value
    && displayedNavigationSearchResults.value.length
));

const searchResultsHeight = computed(() => {
    if (isNavigationSearchLoading.value) return SEARCH_LOADING_HEIGHT;
    if (!displayedNavigationSearchResults.value.length) return SEARCH_EMPTY_HEIGHT;

    const rows = Math.min(displayedNavigationSearchResults.value.length, 5);

    return SEARCH_RESULTS_META_HEIGHT
        + rows * SEARCH_RESULT_ROW_HEIGHT
        + (showSearchFooter.value ? SEARCH_FOOTER_HEIGHT : 0);
});

const searchOverlayPanelStyle = computed(() => {
    const query = !searchOverlayMorphing.value && searchQuery.value.trim();
    const availableHeight = Math.max(
        76,
        window.innerHeight - searchOverlayPanelRect.value.top - 24
    );
    const height = query
        ? Math.min(460, availableHeight, 94 + searchResultsHeight.value)
        : searchOverlayPanelRect.value.height;

    return {
        left: `${searchOverlayPanelRect.value.left}px`,
        top: `${searchOverlayPanelRect.value.top}px`,
        width: `${searchOverlayPanelRect.value.width}px`,
        height: `${height}px`,
    };
});

const navigationSearchResults = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    if (!query) return [];

    return [...new Map(props.items.map((item) => [item.path, item])).values()]
        .map((item) => {
            const name = (item.name || '').toLowerCase();
            const description = (item.description || '').toLowerCase();
            const section = (item.section || '').toLowerCase();
            const nameMatch = name.includes(query);
            const descriptionMatch = description.includes(query);
            const sectionMatch = section.includes(query);

            if (!nameMatch && !descriptionMatch && !sectionMatch) return null;

            return {
                item,
                rank: nameMatch ? 0 : descriptionMatch ? 1 : 2,
            };
        })
        .filter(Boolean)
        .sort((left, right) => left.rank - right.rank)
        .slice(0, 8)
        .map(({ item }) => item);
});

const highlightParts = (text) => {
    const value = String(text ?? '');
    const query = searchQuery.value.trim();

    if (!query) return [{ text: value, match: false }];

    const index = value.toLowerCase().indexOf(query.toLowerCase());
    if (index < 0) return [{ text: value, match: false }];

    return [
        { text: value.slice(0, index), match: false },
        { text: value.slice(index, index + query.length), match: true },
        { text: value.slice(index + query.length), match: false },
    ].filter((part) => part.text);
};

const getResultDescription = (item) => {
    const description = item.description?.trim();
    if (!description) return '';

    const section = item.section?.trim();
    if (section && description.toLowerCase() === section.toLowerCase()) return '';

    return description;
};

watch(searchQuery, (query) => {
    window.clearTimeout(navigationSearchTimer);

    if (!query.trim()) {
        isNavigationSearchLoading.value = false;
        displayedNavigationSearchResults.value = [];
        return;
    }

    isNavigationSearchLoading.value = true;
    navigationSearchTimer = window.setTimeout(() => {
        displayedNavigationSearchResults.value = navigationSearchResults.value;
        isNavigationSearchLoading.value = false;
    }, 240);
});

watch(displayedNavigationSearchResults, (results) => {
    activeSearchIndex.value = results.length ? 0 : -1;
});

watch(activeSearchIndex, async (index) => {
    if (index < 0) return;

    await nextTick();
    const items = searchOverlayResults.value?.querySelectorAll('.global-search-result');
    items?.[index]?.scrollIntoView({ block: 'nearest' });
});

watch(() => route.fullPath, () => {
    if (searchOverlayOpen.value) {
        closeSearchOverlay(true);
    }
});

const searchHotkeyEvents = ['keydown', 'keypress', 'keyup'];

const scheduleSearchSnapshotWarmup = () => {
    const warmup = () => {
        cancelSearchSnapshotWarmup = null;
        preloadPanelSnapshot();
    };

    if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(warmup, { timeout: 1500 });
        cancelSearchSnapshotWarmup = () => window.cancelIdleCallback(handle);
    } else {
        const handle = window.setTimeout(warmup, 800);
        cancelSearchSnapshotWarmup = () => window.clearTimeout(handle);
    }
};

onMounted(() => {
    searchHotkeyEvents.forEach((eventName) => {
        window.addEventListener(eventName, handleSearchHotkey, true);
    });
    window.addEventListener('resize', handleSearchOverlayResize);
    scheduleSearchSnapshotWarmup();
});

onBeforeUnmount(() => {
    window.clearTimeout(navigationSearchTimer);
    cancelSearchSnapshotWarmup?.();
    clearSearchShadowRestore();
    destroySearchGenie();
    searchHotkeyEvents.forEach((eventName) => {
        window.removeEventListener(eventName, handleSearchHotkey, true);
    });
    window.removeEventListener('resize', handleSearchOverlayResize);
    if (searchOverlayOpen.value) {
        restoreSearchBodyScroll();
    }
});


const getSearchOverlayRect = () => {
    const width = Math.min(760, Math.max(280, window.innerWidth - 32));
    const height = 76;

    return {
        width,
        height,
        left: Math.round((window.innerWidth - width) / 2),
        top: Math.round((window.innerHeight - height) / 2),
    };
};

const restoreSearchBodyScroll = () => {
    document.body.style.overflow = previousBodyOverflow;
};

const removeSearchHandoffOverlay = () => {
    if (!searchHandoffOverlay) return;

    searchHandoffOverlay.remove();
    searchHandoffOverlay = null;
};

const createSearchHandoffOverlay = (panel, snapshot) => {
    removeSearchHandoffOverlay();

    if (!snapshot) return null;

    const rect = panel.getBoundingClientRect();
    const overlay = document.createElement('canvas');

    overlay.setAttribute('aria-hidden', 'true');
    overlay.width = snapshot.width;
    overlay.height = snapshot.height;
    overlay.getContext('2d')?.drawImage(snapshot, 0, 0);

    Object.assign(overlay.style, {
        position: 'fixed',
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: window.getComputedStyle(panel).borderRadius,
        pointerEvents: 'none',
        zIndex: '1301',
        opacity: '0',
        transition: 'none',
    });

    document.body.appendChild(overlay);
    searchHandoffOverlay = overlay;

    return overlay;
};

const destroySearchGenie = () => {
    searchGenie?.destroy();
    searchGenie = null;
    searchGenieReady = false;
    removeSearchHandoffOverlay();
};

// Панель открывается пустой, поэтому её снимок одинаков при каждой анимации.
// Кэшируем его, чтобы после первого открытия genie вылетал без задержки на захват.
const getSearchSnapshotSignature = (panel) => {
    const { width, height } = panel.getBoundingClientRect();
    const rootStyle = window.getComputedStyle(document.documentElement);
    const readVar = (name) => rootStyle.getPropertyValue(name).trim();

    return [
        document.documentElement.classList.contains('p-dark') ? 'dark' : 'light',
        `${Math.round(width)}x${Math.round(height)}@${window.devicePixelRatio || 1}`,
        readVar('--p-primary-color'),
        readVar('--p-text-muted-color') || readVar('--p-text-color-secondary'),
    ].join('|');
};

const getSearchPanelSnapshot = async (panel) => {
    const signature = getSearchSnapshotSignature(panel);

    if (searchSnapshotCache?.signature === signature) {
        return searchSnapshotCache.canvas;
    }

    const canvas = await capturePanelSnapshot(panel);
    searchSnapshotCache = { signature, canvas };

    return canvas;
};

const clearSearchShadowRestore = () => {
    if (searchShadowRestoreTimer === null) return;

    window.clearTimeout(searchShadowRestoreTimer);
    searchShadowRestoreTimer = null;
};

const resetSearchPanelStyles = (panel) => {
    removeSearchHandoffOverlay();

    if (!panel) return;

    panel.style.transition = '';
    panel.style.boxShadow = '';
    panel.style.opacity = '';
};



const openSearchOverlay = async (mode = 'morph', originElement = null) => {
    clearSearchShadowRestore();

    if (searchOverlayOpen.value) {
        if (searchOverlayClosing.value) {
            ++searchOpenToken;
            searchOverlayClosing.value = false;
            searchOverlayMorphing.value = false;
            destroySearchGenie();

            const panel = searchOverlayPanel.value;
            if (panel) {
                resetSearchPanelStyles(panel);
                panel.getAnimations().forEach((animation) => animation.cancel());
            }
        }

        searchOverlayInput.value?.focus();
        return;
    }

    const token = ++searchOpenToken;
    const finalRect = getSearchOverlayRect();

    searchOverlayMode.value = mode;
    searchOverlayClosing.value = false;
    searchOriginRect = mode === 'morph'
        ? (originElement || document.querySelector('.sidebar-search'))?.getBoundingClientRect()
        : null;
    searchOverlayMorphing.value = mode === 'morph' && !!searchOriginRect;
    searchOverlayPanelRect.value = finalRect;
    searchOverlayOpen.value = true;
    searchQuery.value = '';
    activeSearchIndex.value = 0;
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    await nextTick();
    if (token !== searchOpenToken || !searchOverlayOpen.value) return;

    const panel = searchOverlayPanel.value;
    if (!panel) {
        searchOverlayMorphing.value = false;
        return;
    }

    panel.getAnimations().forEach((animation) => animation.cancel());

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
        searchOverlayPanelRect.value = finalRect;
        searchOverlayMorphing.value = false;
        searchOverlayInput.value?.focus();
        return;
    }

    if (mode === 'morph' && searchOriginRect) {
        destroySearchGenie();

        try {
            const origin = searchOriginRect;
            const originSize = Math.min(origin.height, 56);
            const genieOrigin = {
                left: origin.left,
                top: origin.top + (origin.height - originSize) / 2,
                width: originSize,
                height: originSize,
            };

            const { shadow, transparent } = getPanelShadowState(panel);
            panel.style.boxShadow = transparent;
            panel.style.opacity = '0';

            const snapshot = await getSearchPanelSnapshot(panel);

            if (token !== searchOpenToken || !searchOverlayOpen.value) {
                destroySearchGenie();
                return;
            }

            const handoffOverlay = createSearchHandoffOverlay(panel, snapshot);
            let preparedSnapshot = snapshot;

            const genie = createGenie({
                target: panel,
                origin: genieOrigin,
                open: false,
                direction: 'left',
                duration: 520,
                easing: 'easeInOut',
                curve: 'inOut',
                zIndex: 1300,
                snapshot: 'fresh',
                capture: async (element) => {
                    if (preparedSnapshot) {
                        const canvas = preparedSnapshot;
                        preparedSnapshot = null;
                        return canvas;
                    }

                    return capturePanelSnapshot(element);
                },
                fadeStart: 0.72,
            });

            searchGenie = genie;
            panel.style.setProperty('visibility', 'visible', 'important');

            await genie.show();

            // Пока шёл захват снимка, панель могли закрыть или открыть заново.
            // В этом случае не возвращаем тень и не запускаем новый таймер.
            if (token !== searchOpenToken || !searchOverlayOpen.value) {
                destroySearchGenie();
                return;
            }

            searchGenieReady = true;
            panel.style.transition = 'box-shadow 220ms ease';
            panel.style.boxShadow = shadow;

            if (handoffOverlay) {
                panel.style.opacity = '0';
                handoffOverlay.style.opacity = '1';

                const handoffDuration = 180;
                const panelAnimation = panel.animate(
                    [{ opacity: 0 }, { opacity: 1 }],
                    { duration: handoffDuration, easing: 'ease' }
                );
                const overlayAnimation = handoffOverlay.animate(
                    [{ opacity: 1 }, { opacity: 0 }],
                    { duration: handoffDuration, easing: 'ease' }
                );

                await Promise.allSettled([
                    panelAnimation.finished,
                    overlayAnimation.finished,
                ]);

                if (
                    token === searchOpenToken
                    && searchOverlayOpen.value
                    && panel.isConnected
                ) {
                    panel.style.opacity = '';
                }

                if (searchHandoffOverlay === handoffOverlay) {
                    removeSearchHandoffOverlay();
                }
            } else {
                panel.style.opacity = '';
            }

            clearSearchShadowRestore();
            searchShadowRestoreTimer = window.setTimeout(() => {
                searchShadowRestoreTimer = null;

                if (
                    token !== searchOpenToken
                    || !searchOverlayOpen.value
                    || !panel.isConnected
                ) {
                    return;
                }

                panel.style.transition = '';
                panel.style.boxShadow = '';
            }, 240);

            searchOverlayMorphing.value = false;
            searchOverlayInput.value?.focus();
            return;
        } catch (error) {
            console.warn(
                error?.code === 'PANEL_SNAPSHOT_FAILED'
                    ? 'search snapshot failed'
                    : 'search genie failed',
                error
            );
            clearSearchShadowRestore();
            resetSearchPanelStyles(panel);
            destroySearchGenie();
            searchOverlayMorphing.value = false;
        }
    }

    searchOverlayInput.value?.focus();

    const animation = panel.animate([
        { opacity: 0, transform: 'translateY(18px) scale(0.96)', filter: 'blur(10px)' },
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)' },
    ], {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });

    await animation.finished.catch(() => {});

    if (token !== searchOpenToken || !searchOverlayOpen.value) return;
    searchOverlayMorphing.value = false;
};

const closeSearchOverlay = async (immediate = false) => {
    if (!searchOverlayOpen.value || searchOverlayClosing.value) return;

    const token = ++searchOpenToken;

    clearSearchShadowRestore();
    removeSearchHandoffOverlay();

    const currentPanel = searchOverlayPanel.value;
    if (currentPanel) {
        currentPanel.getAnimations().forEach((animation) => animation.cancel());
        currentPanel.style.opacity = '';
    }

    const finish = () => {
        if (token !== searchOpenToken) return;

        if (document.activeElement === searchOverlayInput.value) {
            searchOverlayInput.value.blur();
        }

        resetSearchPanelStyles(searchOverlayPanel.value);
        searchOverlayOpen.value = false;
        searchOverlayClosing.value = false;
        searchOverlayMorphing.value = false;
        searchQuery.value = '';
        searchOriginRect = null;
        destroySearchGenie();
        restoreSearchBodyScroll();
    };

    if (immediate) {
        finish();
        return;
    }

    searchOverlayClosing.value = true;
    const panel = searchOverlayPanel.value;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!panel || reduceMotion) {
        finish();
        return;
    }

    if (searchOverlayMode.value === 'morph' && searchOriginRect) {
        if (searchGenie && searchGenieReady) {
            const { transparent } = getPanelShadowState(panel);
            panel.style.transition = 'box-shadow 100ms ease';
            panel.style.boxShadow = transparent;

            try {
                searchGenie.set({ fadeStart: 0.5 });
                await searchGenie.hide({ snapshot: 'fresh' });
            } catch (error) {
                console.warn('search genie close failed', error);
            }
        }

        finish();
        return;
    }

    panel.getAnimations().forEach((animation) => animation.cancel());

    const animation = panel.animate([
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)' },
        { opacity: 0, transform: 'translateY(10px) scale(0.97)', filter: 'blur(8px)' },
    ], {
        duration: 240,
        easing: 'cubic-bezier(0.4, 0, 1, 1)',
    });

    await animation.finished.catch(() => {});
    finish();
};

const moveSearchSelection = (delta) => {
    const count = displayedNavigationSearchResults.value.length;
    if (!count) return;

    activeSearchIndex.value = (activeSearchIndex.value + delta + count) % count;
};

const selectSearchResult = () => {
    const item = displayedNavigationSearchResults.value[activeSearchIndex.value];
    if (item) {
        navigateFromSearch(item.path);
    }
};

const isSearchHotkey = (event) => (
    (event.metaKey || event.ctrlKey)
    && !event.altKey
    && (event.code === 'KeyK' || event.key?.toLowerCase() === 'k')
);

const blockSearchHotkey = (event) => {
    if (!isSearchHotkey(event)) return false;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    return true;
};

const handleSearchHotkey = (event) => {
    if (event.type === 'keydown' && event.key === 'Escape' && searchOverlayOpen.value) {
        event.preventDefault();
        closeSearchOverlay();
        return;
    }

    if (!blockSearchHotkey(event) || event.type !== 'keydown') return;

    if (searchOverlayOpen.value) {
        searchOverlayInput.value?.focus();
    } else {
        openSearchOverlay('hotkey');
    }
};

const handleSearchOverlayResize = () => {
    if (searchOverlayOpen.value) {
        searchOverlayPanelRect.value = getSearchOverlayRect();
    }
};

const navigateFromSearch = async (path) => {
    closeSearchOverlay(true);
    searchQuery.value = '';
    await router.push(path);
};

defineExpose({
    open: openSearchOverlay,
    close: closeSearchOverlay,
});
</script>

<style scoped>
/* ============ GLOBAL SEARCH ============ */
.global-search {
    position: fixed;
    inset: 0;
    z-index: 1200;
    pointer-events: none;
}

.global-search-backdrop {
    position: fixed;
    inset: 0;
    pointer-events: auto;
    background: rgba(10, 22, 40, 0.3);
    backdrop-filter: blur(2px) saturate(0.95);
    -webkit-backdrop-filter: blur(2px) saturate(0.95);
    opacity: 1;
    animation: global-search-backdrop-in 240ms ease both;
}

.global-search.is-closing .global-search-backdrop {
    animation: global-search-backdrop-out 180ms ease both;
}

@keyframes global-search-backdrop-in {
    from { opacity: 0; }
    to { opacity: 1; }
}

@keyframes global-search-backdrop-out {
    from { opacity: 1; }
    to { opacity: 0; }
}

.global-search-panel {
    position: fixed;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    background:
        radial-gradient(
            120% 90% at 50% 0%,
            rgba(255, 255, 255, 0.98) 0%,
            rgba(248, 251, 255, 0.94) 58%,
            rgba(241, 247, 255, 0.92) 100%
        );
    box-shadow:
        0 32px 90px rgba(28, 58, 110, 0.24),
        0 12px 32px rgba(28, 58, 110, 0.13),
        inset 0 1px 0 rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(18px) saturate(1.25);
    -webkit-backdrop-filter: blur(18px) saturate(1.25);
    pointer-events: auto;
    will-change: left, top, width, height, opacity;
    transition:
        left 460ms cubic-bezier(0.22, 1, 0.36, 1),
        top 460ms cubic-bezier(0.22, 1, 0.36, 1),
        width 460ms cubic-bezier(0.22, 1, 0.36, 1),
        height 460ms cubic-bezier(0.22, 1, 0.36, 1),
        border-radius 460ms cubic-bezier(0.22, 1, 0.36, 1),
        box-shadow 220ms ease;
}

.global-search.is-morphing .global-search-panel,
.global-search.is-closing .global-search-panel {
    pointer-events: none;
}

.global-search.is-genie-closing .global-search-backdrop {
    animation-duration: 560ms;
}

.global-search-field {
    display: flex;
    align-items: center;
    gap: 13px;
    height: 76px;
    padding: 0 18px 0 20px;
    flex-shrink: 0;
}

.global-search-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    flex-shrink: 0;
    border-radius: 12px;
    background: linear-gradient(145deg, rgba(59, 130, 246, 0.16), rgba(56, 189, 248, 0.08));
    box-shadow: inset 0 0 0 1px rgba(59, 130, 246, 0.1);
    color: var(--p-primary-color);
    font-size: 1rem;
}

.global-search-input {
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--p-text-color);
    font-size: 1.12rem;
    font-weight: 500;
    letter-spacing: -0.012em;
}

.global-search-input-wrap {
    position: relative;
    flex: 1;
    min-width: 0;
    height: 100%;
}

.global-search-input-wrap .global-search-input {
    width: 100%;
}

.global-search-placeholder {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 1.12rem;
    font-weight: 400;
    letter-spacing: -0.012em;
    white-space: nowrap;
    overflow: hidden;
    pointer-events: none;
}

.global-search-hint {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}

.global-search-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 28px;
    height: 22px;
    padding: 0 7px;
    border: 1px solid rgba(120, 145, 180, 0.22);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.72);
    box-shadow:
        0 1px 0 rgba(28, 58, 110, 0.05),
        inset 0 1px 0 rgba(255, 255, 255, 0.9);
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.03em;
}

.global-search-results {
    min-height: 0;
    flex: 1;
    padding: 8px 8px 6px;
    overflow-y: auto;
    border-top: 1px solid rgba(120, 145, 180, 0.14);
    scrollbar-width: thin;
}

.global-search-results-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 24px;
    padding: 0 10px;
    margin-bottom: 6px;
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.global-search-results-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 999px;
    background: rgba(59, 130, 246, 0.1);
    color: var(--p-primary-color);
    font-size: 0.64rem;
    letter-spacing: 0;
}

.global-search-result {
    position: relative;
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 62px;
    padding: 9px 12px;
    border: 0;
    border-radius: 14px;
    background: transparent;
    color: var(--p-text-color);
    text-align: left;
    cursor: pointer;
    transition:
        background-color 160ms ease,
        box-shadow 160ms ease,
        color 160ms ease;
}

.global-search-result:hover {
    background: rgba(59, 130, 246, 0.06);
}

.global-search-result.is-active {
    background: linear-gradient(90deg, rgba(59, 130, 246, 0.14), rgba(59, 130, 246, 0.055));
    box-shadow:
        inset 3px 0 0 var(--p-primary-color),
        inset 0 0 0 1px rgba(59, 130, 246, 0.1);
}

.global-search-result-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    flex-shrink: 0;
    border-radius: 12px;
    background: rgba(59, 130, 246, 0.09);
    color: var(--p-primary-color);
    font-size: 0.96rem;
    transition:
        background-color 160ms ease,
        color 160ms ease,
        box-shadow 160ms ease;
}

.global-search-result.is-active .global-search-result-icon {
    background: var(--p-primary-color);
    box-shadow: 0 6px 14px rgba(59, 130, 246, 0.28);
    color: #fff;
}

.global-search-result-copy {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 3px;
}

.global-search-result-copy strong {
    overflow: hidden;
    font-size: 0.94rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.global-search-result-copy small {
    overflow: hidden;
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.73rem;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.global-search-result-copy mark {
    padding: 0;
    background: transparent;
    color: var(--p-primary-color);
    font-weight: 700;
}

.global-search-result-trailing {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-shrink: 0;
}

.global-search-result-section {
    flex-shrink: 0;
    padding: 4px 8px;
    border-radius: 999px;
    background: rgba(120, 145, 180, 0.08);
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.66rem;
    font-weight: 600;
    white-space: nowrap;
}

.global-search-result-arrow {
    color: var(--p-primary-color);
    font-size: 0.7rem;
    opacity: 0;
    transform: translate(-2px, 2px);
    transition:
        opacity 160ms ease,
        transform 160ms ease;
}

.global-search-result:hover .global-search-result-arrow,
.global-search-result.is-active .global-search-result-arrow {
    opacity: 1;
    transform: translate(0, 0);
}

.global-search-loading {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 2px 6px;
}

.global-search-loading span {
    height: 56px;
    border-radius: 12px;
    background: linear-gradient(
        100deg,
        rgba(120, 145, 180, 0.07) 20%,
        rgba(120, 145, 180, 0.15) 40%,
        rgba(120, 145, 180, 0.07) 60%
    );
    background-size: 200% 100%;
    animation: global-search-shimmer 1.2s linear infinite;
}

@keyframes global-search-shimmer {
    from { background-position: 120% 0; }
    to { background-position: -120% 0; }
}

.global-search-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 100px;
    padding: 14px 16px 16px;
    text-align: center;
}

.global-search-empty-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    margin-bottom: 2px;
    border-radius: 13px;
    background: rgba(59, 130, 246, 0.09);
    color: var(--p-primary-color);
    font-size: 0.95rem;
}

.global-search-empty strong {
    color: var(--p-text-color);
    font-size: 0.9rem;
    font-weight: 600;
}

.global-search-empty > span:last-child {
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.75rem;
}

.global-search-footer {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 38px;
    padding: 0 16px;
    flex-shrink: 0;
    border-top: 1px solid rgba(120, 145, 180, 0.14);
    background: rgba(255, 255, 255, 0.34);
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-size: 0.66rem;
    font-weight: 500;
}

.global-search-footer-hint {
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
}

.global-search-footer-close {
    margin-left: auto;
}

.global-search-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    border: 1px solid rgba(120, 145, 180, 0.2);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.68);
    box-shadow: 0 1px 0 rgba(28, 58, 110, 0.04);
    color: var(--p-text-muted-color, var(--p-text-color-secondary));
    font-family: inherit;
    font-size: 0.6rem;
    font-weight: 700;
}

.p-dark .global-search-backdrop {
    background: rgba(0, 0, 0, 0.58);
}

.p-dark .global-search-panel {
    border-color: rgba(255, 255, 255, 0.1);
    background:
        radial-gradient(
            120% 90% at 50% 0%,
            rgba(28, 44, 66, 0.97) 0%,
            rgba(19, 31, 48, 0.95) 58%,
            rgba(14, 24, 39, 0.94) 100%
        );
    box-shadow:
        0 32px 90px rgba(0, 0, 0, 0.52),
        0 12px 32px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.p-dark .global-search-icon {
    background: linear-gradient(145deg, rgba(96, 165, 250, 0.18), rgba(56, 189, 248, 0.08));
    box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.14);
}

.p-dark .global-search-key,
.p-dark .global-search-kbd {
    border-color: rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.18);
}

.p-dark .global-search-results,
.p-dark .global-search-footer {
    border-top-color: rgba(255, 255, 255, 0.08);
}

.p-dark .global-search-footer {
    background: rgba(255, 255, 255, 0.025);
}

.p-dark .global-search-results-count {
    background: rgba(96, 165, 250, 0.16);
    color: #93c5fd;
}

.p-dark .global-search-result:hover {
    background: rgba(96, 165, 250, 0.08);
}

.p-dark .global-search-result.is-active {
    background: linear-gradient(90deg, rgba(96, 165, 250, 0.2), rgba(96, 165, 250, 0.07));
    box-shadow:
        inset 3px 0 0 #60a5fa,
        inset 0 0 0 1px rgba(96, 165, 250, 0.16);
}

.p-dark .global-search-result-icon {
    background: rgba(96, 165, 250, 0.12);
}

.p-dark .global-search-result.is-active .global-search-result-icon {
    background: #60a5fa;
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.28);
    color: #0b1220;
}

.p-dark .global-search-result-copy mark {
    color: #93c5fd;
}

.p-dark .global-search-result-section {
    background: rgba(255, 255, 255, 0.06);
}

.p-dark .global-search-empty-icon {
    background: rgba(96, 165, 250, 0.12);
}

@media (max-width: 600px) {
    .global-search-hint {
        display: none;
    }

    .global-search-field {
        padding: 0 16px;
    }

    .global-search-result-section {
        display: none;
    }

    .global-search-footer {
        gap: 10px;
        padding: 0 12px;
    }
}
</style>
