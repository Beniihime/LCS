import { computed, ref, watch } from 'vue';

import { usePermissionStore } from '@/stores/permissions.js';
import {
    getEventCalendar,
    getMyEvents,
    getOpenEvents,
    getPopularEvents,
    getRecommendedEvents,
    getRegisteredEvents,
    getTags,
} from '@/api/events.js';
import { normalizeEvents } from '@/utils/eventModel.js';
import {
    canManageEvents,
    canManageTags,
} from '@/utils/eventPermissions.js';
import {
    getTodayKey,
    toDateKey,
} from '@/utils/events.js';

const FEED_SIZE = 9;
const MONTHS_RANGE = 2;
const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const sortByDate = (left, right) => {
    if (left.date === right.date) {
        return left.time.localeCompare(right.time);
    }

    return left.date.localeCompare(right.date);
};

const buildMonthGroups = () => {
    const today = startOfDay(new Date());
    const firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    return Array.from({ length: MONTHS_RANGE }, (_, index) => {
        const month = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index, 1);
        const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        const firstDay = index === 0 ? today.getDate() : 1;

        return {
            key: `${month.getFullYear()}-${month.getMonth()}`,
            label: month.toLocaleDateString('ru-RU', { month: 'long' }),
            days: Array.from({ length: daysInMonth - firstDay + 1 }, (_, dayIndex) => {
                const day = firstDay + dayIndex;
                const date = new Date(month.getFullYear(), month.getMonth(), day);

                return {
                    key: toDateKey(date),
                    number: day,
                    weekday: WEEKDAYS[date.getDay()],
                    isToday: date.getTime() === today.getTime(),
                    isWeekend: date.getDay() === 0 || date.getDay() === 6,
                };
            }),
        };
    });
};

export const useEventsPage = () => {
    const permissionStore = usePermissionStore();

    const openEvents = ref([]);
    const registeredSource = ref([]);
    const recommendedSource = ref([]);
    const popularSource = ref([]);
    const mySource = ref([]);
    const tags = ref([]);
    const knownTags = new Map();
    const calendarDateKeys = ref(new Set());
    const loading = ref(false);
    const error = ref(null);

    const query = ref('');
    const tagQuery = ref('');
    const selectedTags = ref([]);
    const selectedDateKey = ref(null);

    const canManage = computed(() => canManageEvents(permissionStore));
    const canManageTagsList = computed(() => canManageTags(permissionStore));

    const todayKey = computed(() => getTodayKey());
    const minDate = computed(() => buildMonthGroups()[0]?.days?.[0]?.key ?? null);

    const daysWithEvents = computed(() => calendarDateKeys.value);
    const eventsByDate = computed(() => {
        const map = new Map();
        openEvents.value.forEach((event) => {
            if (!event.date) return;
            const bucket = map.get(event.date) ?? [];
            bucket.push(event);
            map.set(event.date, bucket);
        });
        return map;
    });

    const daysByMonth = computed(() => buildMonthGroups().map((group) => ({
        ...group,
        days: group.days.map((day) => ({
            ...day,
            hasEvents: daysWithEvents.value.has(day.key),
            eventCount: eventsByDate.value.get(day.key)?.length ?? 0,
        })),
    })));

    const visibleTags = computed(() => {
        const selected = selectedTags.value
            .map((id) => knownTags.get(id))
            .filter((tag) => tag && !tags.value.some((item) => item.id === tag.id));

        return [...tags.value, ...selected];
    });

    const matchesTags = (event) => (
        selectedTags.value.length === 0
        || selectedTags.value.every((tagId) => event.tagIds.includes(tagId))
    );

    const matchesQuery = (event) => {
        const search = query.value.trim().toLowerCase();
        if (!search) return true;

        const haystack = [
            event.title,
            event.description,
            event.location,
            event.city,
            ...event.tags.map((tag) => tag.title),
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

        return haystack.includes(search);
    };

    const matchingEvents = computed(() => openEvents.value.filter((event) => (
        matchesTags(event)
        && matchesQuery(event)
        && (!selectedDateKey.value || event.date === selectedDateKey.value)
    )));

    const hasActiveFilters = computed(() => (
        Boolean(query.value.trim())
        || selectedTags.value.length > 0
        || Boolean(selectedDateKey.value)
    ));

    const gridEvents = computed(() => matchingEvents.value.slice().sort(sortByDate));

    const registeredEvents = computed(() => (
        registeredSource.value.length
            ? registeredSource.value
            : openEvents.value.filter((event) => event.isParticipant)
    ));

    const recommendedEvents = computed(() => (
        recommendedSource.value.length ? recommendedSource.value : openEvents.value
    ));

    const popularEvents = computed(() => (
        popularSource.value.length
            ? popularSource.value
            : openEvents.value.slice().sort((left, right) => (
                (right.participants ?? 0) - (left.participants ?? 0)
            ))
    ));

    const soonEvents = computed(() => {
        const excluded = new Set([
            ...recommendedEvents.value.map((event) => event.id),
            ...popularEvents.value.map((event) => event.id),
        ]);

        return openEvents.value
            .filter((event) => !excluded.has(event.id))
            .slice()
            .sort(sortByDate)
            .slice(0, FEED_SIZE);
    });

    const myEvents = computed(() => mySource.value);

    const registeredFeedEvents = computed(() => registeredEvents.value.slice(0, FEED_SIZE));
    const myFeedEvents = computed(() => myEvents.value.slice(0, FEED_SIZE));
    const hasMoreRegistered = computed(() => registeredEvents.value.length > FEED_SIZE);
    const hasMoreMy = computed(() => myEvents.value.length > FEED_SIZE);

    const toggleTag = (tagId) => {
        selectedTags.value = selectedTags.value.includes(tagId)
            ? selectedTags.value.filter((id) => id !== tagId)
            : [...selectedTags.value, tagId];
    };

    const resetTags = () => {
        selectedTags.value = [];
    };

    const selectDate = (key) => {
        selectedDateKey.value = key || null;
    };

    const resetFilters = () => {
        query.value = '';
        tagQuery.value = '';
        selectedTags.value = [];
        selectedDateKey.value = null;
    };

    const hasEvent = (dateMeta) => {
        if (!dateMeta || dateMeta.otherMonth) return false;

        const key = toDateKey(new Date(
            dateMeta.year,
            dateMeta.month,
            dateMeta.day,
        ));

        return daysWithEvents.value.has(key);
    };

    const loadTags = async (title = '') => {
        try {
            const response = await getTags(title);
            tags.value = response.entities;
            tags.value.forEach((tag) => knownTags.set(tag.id, tag));
        } catch {
            if (title) return;

            const map = new Map();
            openEvents.value.forEach((event) => {
                event.tags.forEach((tag) => map.set(tag.id, tag));
            });
            tags.value = [...map.values()];
            tags.value.forEach((tag) => knownTags.set(tag.id, tag));
        }
    };

    let tagSearchTimer = null;

    watch(tagQuery, (value) => {
        window.clearTimeout(tagSearchTimer);
        tagSearchTimer = window.setTimeout(() => {
            loadTags(value.trim());
        }, 300);
    });

    const loadCalendar = async () => {
        try {
            const dates = await getEventCalendar({
                Statement: ['Open'],
            });

            calendarDateKeys.value = new Set(
                dates
                    .map((value) => new Date(value))
                    .filter((value) => !Number.isNaN(value.getTime()))
                    .map((value) => toDateKey(value)),
            );
        } catch {
            calendarDateKeys.value = new Set(
                openEvents.value
                    .map((event) => event.date)
                    .filter(Boolean),
            );
        }
    };

    const loadAll = async () => {
        loading.value = true;
        error.value = null;

        try {
            const requests = [
                getOpenEvents(),
                getRegisteredEvents(),
                getRecommendedEvents(),
                getPopularEvents(),
            ];

            if (canManage.value) {
                requests.push(getMyEvents());
            }

            const results = await Promise.allSettled(requests);

            const [openResult, registeredResult, recommendedResult, popularResult, myResult] = results;
            const open = openResult.status === 'fulfilled' ? openResult.value : null;
            const registered = registeredResult.status === 'fulfilled' ? registeredResult.value : null;
            const recommended = recommendedResult.status === 'fulfilled' ? recommendedResult.value : null;
            const popular = popularResult.status === 'fulfilled' ? popularResult.value : null;
            const mine = myResult?.status === 'fulfilled' ? myResult.value : null;

            openEvents.value = normalizeEvents(open?.entities ?? []);
            registeredSource.value = normalizeEvents(registered?.entities ?? []);
            recommendedSource.value = normalizeEvents(recommended?.entities ?? []);
            popularSource.value = normalizeEvents(popular?.entities ?? []);
            mySource.value = normalizeEvents(mine?.entities ?? []);

            if (results.every((result) => result.status === 'rejected')) {
                error.value = 'Не удалось загрузить мероприятия';
            }

            await Promise.all([loadTags(tagQuery.value.trim()), loadCalendar()]);
        } finally {
            loading.value = false;
        }
    };

    return {
        events: openEvents,
        tags,
        visibleTags,
        query,
        tagQuery,
        selectedTags,
        selectedDateKey,
        todayKey,
        minDate,
        daysByMonth,
        daysWithEvents,
        hasActiveFilters,
        registeredEvents,
        registeredFeedEvents,
        hasMoreRegistered,
        recommendedEvents,
        popularEvents,
        soonEvents,
        gridEvents,
        myEvents,
        myFeedEvents,
        hasMoreMy,
        canManage,
        canManageTags: canManageTagsList,
        loading,
        error,
        toggleTag,
        resetTags,
        resetFilters,
        selectDate,
        hasEvent,
        loadAll,
        loadTags,
        loadCalendar,
    };
};
