import { defineStore } from 'pinia';
import { getAdminElectiveGroups } from '@/api/surveysAdmin.js';

export const useSurveyGroups = defineStore('surveyGroups', {
    state: () => ({
        options: [],
        loaded: false,
        isLoading: false,
        error: null,
        loadingPromise: null,
    }),

    actions: {
        async load(force = false) {
            if (this.loaded && !force) return this.options;
            if (this.loadingPromise) return this.loadingPromise;

            this.isLoading = true;
            this.error = null;

            this.loadingPromise = (async () => {
                try {
                    const response = await getAdminElectiveGroups({ activeOnly: true });
                    const groups = Array.isArray(response.data) ? response.data : [];
                    const byName = new Map();

                    groups.forEach((group) => {
                        const name = String(group?.name || '').trim();
                        if (!name || byName.has(name)) return;

                        byName.set(name, {
                            value: name,
                            label: name,
                            course: group.course,
                            faculty: group.faculty,
                            yearName: group.yearName,
                        });
                    });

                    this.options = [...byName.values()]
                        .sort((left, right) => left.label.localeCompare(right.label, 'ru'));
                    this.loaded = true;

                    return this.options;
                } catch (error) {
                    this.error = error;
                    throw error;
                } finally {
                    this.isLoading = false;
                    this.loadingPromise = null;
                }
            })();

            return this.loadingPromise;
        },

        async refresh() {
            return this.load(true);
        },
    },
});
