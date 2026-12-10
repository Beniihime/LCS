import { computed, onMounted, ref, watch } from 'vue';
import {
    getCurrentSeason,
    getSeasonName,
    getSeasonIcon,
} from '@/utils/seasons.js';
import { syncPrimaryTheme } from '@/utils/accentTheme.js';

const SEASONS = ['winter', 'spring', 'summer', 'autumn'];

const seasonOptions = [
    { name: 'Авто (по месяцу)', value: null },
    { name: 'Зима', value: 'winter' },
    { name: 'Весна', value: 'spring' },
    { name: 'Лето', value: 'summer' },
    { name: 'Осень', value: 'autumn' },
];

export function useSidebarSeason() {
    const debugMode = ref(false);
    const allowSeasonSelection = ref(false);
    const currentSeason = ref(getCurrentSeason());
    const selectedSeason = ref(null);

    const seasonName = computed(() => getSeasonName(currentSeason.value));
    const seasonIcon = computed(() => getSeasonIcon(currentSeason.value));

    const getSeasonSeverity = (season) => {
        const severityMap = {
            winter: 'info',
            spring: 'success',
            summer: 'warning',
            autumn: 'danger',
        };

        return severityMap[season] || 'secondary';
    };

    const saveSeasonPreference = () => {
        if (selectedSeason.value) {
            localStorage.setItem('seasonOverride', selectedSeason.value);
        } else {
            localStorage.removeItem('seasonOverride');
        }
    };

    const cycleSeason = () => {
        const currentIndex = SEASONS.indexOf(currentSeason.value);
        const nextIndex = (currentIndex + 1) % SEASONS.length;
        currentSeason.value = SEASONS[nextIndex];
        saveSeasonPreference();
    };

    const onSeasonChange = (value) => {
        currentSeason.value = value || getCurrentSeason();
        saveSeasonPreference();
    };

    const loadSeasonPreference = () => {
        const savedSeason = localStorage.getItem('seasonOverride');

        if (savedSeason && SEASONS.includes(savedSeason)) {
            selectedSeason.value = savedSeason;
            currentSeason.value = savedSeason;
        } else {
            selectedSeason.value = null;
            currentSeason.value = getCurrentSeason();
        }
    };

    watch(currentSeason, () => {
        syncPrimaryTheme();
    });

    onMounted(() => {
        loadSeasonPreference();
        syncPrimaryTheme();
    });

    return {
        debugMode,
        allowSeasonSelection,
        currentSeason,
        selectedSeason,
        seasonOptions,
        seasonName,
        seasonIcon,
        getSeasonSeverity,
        cycleSeason,
        onSeasonChange,
    };
}
