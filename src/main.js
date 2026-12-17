import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import ToastService from 'primevue/toastservice';
import "bootstrap/dist/css/bootstrap-reboot.min.css";
import "bootstrap/dist/css/bootstrap-grid.min.css";
import "bootstrap/dist/css/bootstrap-utilities.min.css";
import 'primeicons/primeicons.css';
import './styles/fluent-dialogs.css';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import router from './router';
import Noir from './presets/Noir.js';
// import { Form } from '@primevue/forms';

import AppState from './plugins/appState.js';
import { createPinia } from 'pinia';

import Tooltip from 'primevue/tooltip';
import { syncPrimaryTheme } from '@/utils/accentTheme.js';
import { initializeThemeMode } from '@/utils/themeMode.js';

const app = createApp(App);
const pinia = createPinia();

syncPrimaryTheme();

app.use(PrimeVue, {
    theme: {
        preset: Noir,
        options: {
            prefix: 'p',
            darkModeSelector: '.p-dark',
            cssLayer: false,
        },
        ripple: true,
    },
    locale: {
        firstDayOfWeek: 1,
        dayNames: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
        dayNamesShort: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
        dayNamesMin: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
        monthNames: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
        monthNamesShort: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
        today: "Сегодня",
        clear: "Очистить",
        dateFormat: "dd.mm.yy",
        weekHeader: "Нед"
    }
});
initializeThemeMode();

app.use(AppState);
app.use(ToastService);
app.use(ConfirmationService);
app.directive('tooltip', Tooltip);

app.use(pinia)
app.use(router);

app.mount('#app');
