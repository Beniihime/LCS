# ЛКС СибАДИ

Frontend личного кабинета СибАДИ: расписание, мероприятия, ИДО, БРС, заявки, новости, опросы, проектный офис, портфолио и административные разделы.

Приложение — SPA на Vue 3 + Vite. Backend и SSO — отдельные сервисы, с которыми фронтенд общается по HTTP и SignalR.

## Содержание

- [Быстрый старт](#быстрый-старт)
- [Скрипты](#скрипты)
- [Переменные окружения](#переменные-окружения)
- [Структура проекта](#структура-проекта)
- [Архитектура](#архитектура)
- [Авторизация и доступы](#авторизация-и-доступы)
- [Публичные страницы и гостевой режим](#публичные-страницы-и-гостевой-режим)
- [Работа с API](#работа-с-api)
- [Моки](#моки)
- [Главная страница и виджеты](#главная-страница-и-виджеты)
- [Темы и оформление](#темы-и-оформление)
- [Функциональные модули](#функциональные-модули)
- [Карта маршрутов](#карта-маршрутов)
- [Соглашения разработки](#соглашения-разработки)
- [Сборка и деплой](#сборка-и-деплой)
- [Диагностика проблем](#диагностика-проблем)
- [Ограничения](#ограничения)

## Быстрый старт

Требования:

- Node.js 20+ (проект проверялся на Node 25);
- npm;
- доступ к backend API и SSO.

```bash
npm ci
# создайте .env.development по шаблону из раздела «Переменные окружения»
npm run dev
```

Dev-сервер поднимается по HTTPS на `https://localhost:5173` (порт можно изменить через `--port`). HTTPS нужен для SSO, secure-cookie и корректной работы части браузерных API. Сертификат создаётся плагином `vite-plugin-mkcert`.

Если `.env.development` ещё нет, создайте его по шаблону из раздела [Переменные окружения](#переменные-окружения).

## Скрипты

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Запускает Vite dev-сервер с HTTPS |
| `npm run build` | Собирает production-бандл в `dist/` |
| `npm run build:analyze` | Собирает бандл и генерирует `stats.html` с анализом чанков |
| `npm run preview` | Локальный предпросмотр собранного `dist/` |

Отдельных скриптов для линтера и автотестов сейчас нет.

## Переменные окружения

Все env-переменные читаются только через `src/config/env.js`. Не используйте `import.meta.env` напрямую в компонентах и API-модулях — иначе настройки снова расползутся по проекту.

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `''` → `window.location.origin` | База для axios и SignalR |
| `VITE_CONTROL_ROOM_CODE` | `''` | Код control room; экспортируется как `CONTROL_ROOM_CODE`, потребителя в коде пока нет |
| `VITE_BYPASS_AUTH` | `false` | Полностью отключает проверку авторизации на фронтенде |
| `VITE_AUTH_BYPASS_HOSTS` | `localhost,127.0.0.1,[::1]` | Хосты, на которых авторизация обходится |
| `VITE_MOCK_HOSTS` | `localhost,127.0.0.1,[::1]` | Хосты, на которых моки включены по умолчанию |
| `VITE_USE_MOCK_DATA` | включены, если хост входит в `VITE_MOCK_HOSTS` | Принудительно включает/выключает моки |
| `VITE_USE_PROJECT_SHOWCASE_MOCK_DATA` | включены, если хост входит в `VITE_MOCK_HOSTS` | Моки проектного офиса |
| `VITE_FAQ_ADMIN_SEGMENT` | `su` | Сегмент админского API FAQ |

Пример `.env.development`:

```env
VITE_CONTROL_ROOM_CODE=your-code
VITE_BYPASS_AUTH=true
VITE_API_BASE_URL=https://development.sibadi.org

VITE_AUTH_BYPASS_HOSTS=localhost,127.0.0.1,[::1]
VITE_MOCK_HOSTS=localhost,127.0.0.1,[::1]
VITE_USE_MOCK_DATA=true
VITE_USE_PROJECT_SHOWCASE_MOCK_DATA=true
VITE_FAQ_ADMIN_SEGMENT=su
```

Важно:

- `.env*` игнорируется git — файл нужно создать локально;
- после изменения `.env` перезапустите dev-сервер, Vite не подхватывает env на лету;
- `VITE_BYPASS_AUTH=true` и хосты из `VITE_AUTH_BYPASS_HOSTS` — только для разработки;
- `VITE_USE_MOCK_DATA=true` включает моки даже при заходе по LAN. Если нужен реальный backend, поставьте `false`;
- в production не должно быть bypass-флагов и моков.

## Структура проекта

```text
src/
├── api/                 # HTTP-клиенты по доменам: events, ido, brs, news, surveys, tickets, umu...
├── assets/              # картинки, шрифты, иконки, фоны, инструкции
├── components/          # переиспользуемые компоненты по доменам
│   ├── Brs/             # дерево категорий, клиенты, ответственные, интеграции
│   ├── DashboardWidgets/# виджеты главной
│   ├── Events/          # карточки, диалоги, QR, роли мероприятий
│   ├── Schedule/        # общая страница детализации расписания
│   └── ...
├── composables/         # переиспользуемая логика: навигация, BRS, события, layout
├── config/              # env, реестр виджетов, фичефлаги, статические справочники
│   └── mocks/           # локальные моки (игнорируются git)
├── presets/             # пресет темы PrimeVue (Noir)
├── router/              # маршруты и guards
├── stores/              # Pinia: permissions, dashboard, notifications, survey...
├── utils/               # auth, axios, темы, права, форматирование, storage
├── views/               # страницы-экраны
├── workers/             # web worker для refresh-токена
├── App.vue              # глобальный splash, toast, confirm
├── main.js              # bootstrap приложения
└── style.css            # глобальные стили и CSS-переменные
```

## Архитектура

```text
Browser
  └── Vue 3 SPA
      ├── main.js
      │   ├── PrimeVue + Noir preset + русская локаль
      │   ├── Pinia
      │   ├── Router + guards
      │   └── тема: accent → PrimeVue → initializeThemeMode()
      ├── views/ + components/
      ├── composables/ + stores/
      └── api/*.js
          └── utils/axios.js
              ├── Bearer-токен
              ├── refresh через web worker
              └── backend /api + SignalR /hubs/notifications
```

Ключевые точки входа:

- `src/main.js` — порядок инициализации приложения. `initializeThemeMode()` вызывается **после** `app.use(PrimeVue)`, чтобы контраст текста считался уже с PrimeVue-переменными.
- `src/App.vue` — глобальные `Toast`, `ConfirmDialog`, splash и `router-view`.
- `src/router/index.js` — маршруты, проверка авторизации, permissions, feature-флагов.
- `src/utils/axios.js` — единый axios-инстанс, токен и refresh.
- `src/stores/permissions.js` — загрузка и проверка полномочий.

## Авторизация и доступы

### SSO

1. На `/auth` пользователь нажимает «Система единого входа».
2. `AuthPage.vue` генерирует PKCE `codeVerifier`, кладёт его в `sessionStorage` и получает URL через `POST /api/auth/sso/redirection`.
3. После возврата на `/login/sso` `SsoCallbackPage.vue` отправляет `code`, `state`, `codeVerifier` в `POST /api/auth/sso/verification`.
4. Токены сохраняются через `saveAuthData()`, запускается `TokenWorker`.
5. Дальше `ensureAuthSession()` при старте восстанавливает сессию по refresh-токену.

### Токены

`src/utils/TokenService.js`:

- хранит access/refresh-токены и сроки;
- access-токен живёт в памяти, refresh — в `localStorage`;
- refresh выполняется в web worker `src/workers/tokenWorker.js`, чтобы не блокировать UI;
- `getAccessToken()` считает токен истёкшим за 60 секунд до формального срока;
- `clearAuthData()` чистит токены и пользовательские ключи (`InfraStatus`, `infraManagerUserId`, `projectShowcaseUserId` и др.).

`src/utils/axios.js`:

- добавляет `Authorization: Bearer ...`;
- при `401` делает один refresh и ставит остальные запросы в очередь;
- если refresh не удался — чистит сессию и ведёт на `/auth`;
- на публичных страницах (`meta.public`) не редиректит на `/auth`, а просто возвращает ошибку.

### Проверка прав

Права загружаются с `GET /api/users/me/permissions` в `usePermissionStore`.

```js
permissionStore.hasPermission('Events_Event_Manage', 'Read')
```

Проверка маршрута:

```js
meta: {
  requiresAuth: true,
  permission: { type: 'User', action: 'Read' },
}
```

Также поддерживаются:

- `meta.anyPermission` — достаточно любого из набора;
- `meta.requiresBrsAccess`;
- `meta.requiresSurveysManagement`;
- `meta.requiresNewsManagement` / `meta.requiresNewsAction`;
- `meta.public` — отменяет `requiresAuth` родительского маршрута.

### Роли

`src/utils/roles.js` — тонкая обёртка над `user.roles`:

- `getUserRoleNames(user)`;
- `hasUserRole(user, roleName)`;
- `isSuperAdmin(user)`;
- `isLecturer(user)`.

Для доступа к разделам используйте permissions, а не названия ролей, кроме случаев, где роль действительно является бизнес-признаком (например, преподаватель в ИДО).

## Публичные страницы и гостевой режим

Публичные маршруты:

- `/auth` — вход;
- `/login-guide` — инструкция по входу;
- `/schedule` и `/schedule/group|room|teacher/:id` — расписание;
- `/ido/consultations` и `/consultation-request` — подача заявки ИДО;
- `/login/sso` — callback SSO.

Гостевой режим:

- включается кнопкой «Войти как гость» на `/auth`;
- флаг хранится в `localStorage` под ключом `lcsGuestMode`;
- гость видит только пункты из `src/config/publicNavigation.js`: «Расписание» и «ИДО»;
- в сайдбаре и mobile speed dial скрываются сервисы, профиль, уведомления и выход;
- при успешном SSO гостевой режим сбрасывается;
- гостевые страницы не должны вызывать auth-only API: на публичных маршрутах axios не уводит на `/auth`, но запрос всё равно вернёт `401`.

`/services/events` намеренно оставлен приватным.

## Работа с API

Все запросы идут через `src/utils/axios.js` и доменные модули в `src/api/`.

```js
import axiosInstance from '@/utils/axios.js';

export function getSomething(params) {
  return axiosInstance.get('/api/something', { params });
}
```

Правила:

- не создавайте новый axios-инстанс;
- base URL берите из `getBaseUrl()` / `VITE_API_BASE_URL`;
- ошибки обрабатывайте на уровне страницы или composable, не глотайте молча;
- для публичных страниц не вызывайте персональные endpoint'ы без проверки авторизации;
- для списков с пагинацией сохраняйте формат `{ items, pagination }`, если его возвращает backend.

Основные API-модули:

| Файл | Назначение |
| --- | --- |
| `src/api/umu.js` | УМУ: группы, оценки, учебный план, сессия |
| `src/api/umuSirius.js` | УМУ ГПХ: исполнители, договоры, услуги, банки |
| `src/api/events.js` | Мероприятия, теги, регистрации, участники, QR |
| `src/api/ido.js` | ИДО: заявки, преподаватели, настройки, документы |
| `src/api/brs.js` | БРС: категории, клиенты, чеки, транзакции |
| `src/api/tickets.js` | Заявки на справки |
| `src/api/news.js` | Новости, комментарии, реакции, медиа, теги |
| `src/api/surveys.js` | Прохождение опросов |
| `src/api/surveysAdmin.js` | Админка опросов: шаблоны, серии, поля, результаты |
| `src/api/projectShowcase.js` | Проектный офис |
| `src/api/portfolio.js` | Портфолио и работы |
| `src/api/notifications.js` | Уведомления |
| `src/api/interfaceSettings.js` | Настройки интерфейса и раскладка главной |
| `src/api/paymentDetails.js` | Платёжные реквизиты |

Расписание использует внешний API `https://umu.sibadi.org/api/...` напрямую, без backend-прокси.

## Моки

Моки лежат в `src/config/mocks/` и **игнорируются git**. Это локальный инструмент разработки, а не часть production-сборки.

- `src/config/mockRuntime.js` собирает модули через `import.meta.glob`;
- `src/config/mocks/config.js` реэкспортирует флаги из `src/config/env.js`;
- API-модули проверяют `USE_MOCK_DATA` и возвращают данные из `tickets.js`, `projectShowcase.js`, `user.js`, `requests.js`, `faq.js`, `schedule.js`, `brs.js`;
- если папки/файлов моков нет, приложение работает с реальным API.

Чтобы добавить мок:

1. создайте/дополните файл в `src/config/mocks/`;
2. экспортируйте данные в ожидаемом формате;
3. добавьте проверку `USE_MOCK_DATA` в соответствующий `src/api/*.js`;
4. не коммитьте папку `mocks` — она в `.gitignore`.

## Главная страница и виджеты

Главная — `/overview`, layout — `src/views/DashboardPage.vue`.

- виджеты описаны в `src/config/dashboardWidgets.js`;
- новый виджет = SFC в `src/components/DashboardWidgets/` + запись в `WIDGET_REGISTRY`;
- `defaultColumn` задаёт колонку по умолчанию (0..2);
- `permissionFilter(permStore)` скрывает виджет, если нет прав;
- раскладка хранится на сервере через `/api/me/interface-settings`;
- на телефоне виджеты идут одной колонкой, на десктопе — три колонки с drag-and-drop;
- при загрузке сохранённая раскладка очищается от неизвестных и недоступных виджетов.

Доступные виджеты: расписание, последние заявки, справки, новости, опросы, электронная зачётка, читательский билет.

## Темы и оформление

- Светлая/тёмная тема: `localStorage['theme']` = `light` | `dark` | `auto`;
- `auto` выбирает тёмную тему с 18:00 до 06:00;
- тёмная тема — класс `.p-dark` на `<html>`;
- акцентный цвет хранится в `localStorage['accentTheme']` и раскладывается в CSS-переменные `--p-primary-*`, `--p-blue-*`;
- контраст текста пересчитывается при смене темы;
- `initializeThemeMode()` должен вызываться после `app.use(PrimeVue)`, иначе возможен тёмный текст на тёмном фоне при первой загрузке.

В компонентах используйте переменные PrimeVue (`--p-text-color`, `--p-surface-*`, `--p-primary-color`) и избегайте жёстко заданных светлых цветов, если элемент должен работать в обеих темах.

## Функциональные модули

| Модуль | Где | Что внутри |
| --- | --- | --- |
| Главная | `/overview` | Виджеты, drag-and-drop, настройка раскладки |
| Расписание | `/schedule` | Выбор группы/аудитории/преподавателя, детализация, поиск, фильтры, публичный доступ |
| Мероприятия | `/services/events` | Лента, карточки, регистрация, теги, роли, QR-check-in, управление |
| ИДО | `/ido/consultations`, `/ido/orders`, `/ido/settings` | Публичная заявка, список консультаций, настройки, документы, QR оплаты |
| БРС | `/brs/settings` | Дерево категорий, ответственные, клиенты/интеграции, массовые действия |
| Справки | `/tickets`, `/tickets/my-requests`, `/tickets/responsibles` | Типы заявок, создание, вложения, ответственные |
| Новости | `/news`, `/news/manage` | Лента, комментарии, реакции, теги, медиа, редактор |
| FAQ | `/faq` | Статьи, создание/редактирование, HTML-контент |
| Опросы | `/surveys`, `/surveys/admin` | Прохождение, шаблоны, серии, поля, аудитория, результаты |
| Проектный офис | `/project-office/projects` | Витрина проектов, карточка, участники, ресурсы, roadmap |
| Портфолио | `/portfolio/works`, `/portfolio/statistics` | Работы, дисциплины, статистика |
| УМУ | `/electronic-record-book`, `/my-curriculum` | Зачётка, учебный план, сессия |
| УМУ ГПХ | `/umu-sirius` | Исполнители, договоры, услуги, банки |
| Пользователи и роли | `/users`, `/rbac`, `/me-permissions`, `/role-permissions` | CRUD пользователей, роли, матрица прав |
| Инфраструктура | `/service-health`, `/services/infraManager`, `/services/rating`, `/services/ml-analytics` | Статусы сервисов, заявки, рейтинг, ML-аналитика |
| Профиль | `/profile` | Личные данные, реквизиты, читательский билет, выход |
| Уведомления | `/notif` | Список, непрочитанные, realtime через SignalR |

### Мероприятия

- публичный список и карточка — `/api/Events/events/...`;
- управление — `/api/Events/su/...` и `/manage`;
- права: `Events_Event_Manage`, `Events_Event_Admin`, `Events_Tag_Manage`, `Events_Participants_Manage`;
- регистрация, отмена, QR-код и ручная отметка посещения.

### ИДО

- роли: `su`, `teacher`, `employer-lks`;
- публичная заявка — `POST /api/ido/acc/for-all/create-order`;
- авторизованная — `POST /api/ido/acc/create-order`;
- права администратора — `Additional_consultation_calculator_SU`;
- QR оплаты формируется на клиенте по строке платежа.

### БРС

- API — `/api/BRS`;
- дерево категорий и клиенты;
- права: `Brs_Category_Manage`, `Brs_Client_Manage`;
- моки — `src/config/mocks/brs.js`;
- настройки доступны по `/brs/settings` при наличии любого из прав.

### Опросы

- пользовательские — `/api/surveys`;
- админские — `/api/surveys/admin`;
- ресурсы: `SurveysAdmin`, `SurveysAudience`, `SurveysTemplates`, `SurveysResults`, `SurveysAccessGrant`;
- поддержаны шаблоны, серии, поля, аудитория, условия и результаты.

## Карта маршрутов

| Маршрут | Доступ |
| --- | --- |
| `/auth`, `/login-guide`, `/login/sso` | Публичный |
| `/schedule`, `/schedule/group/:idGroup`, `/schedule/room/:idAudLine`, `/schedule/teacher/:idTeacher` | Публичный |
| `/ido/consultations`, `/consultation-request` | Публичный |
| `/overview` | Авторизация |
| `/profile` | Авторизация |
| `/services/events` и вложенные | Авторизация + права мероприятий |
| `/ido/orders` | Авторизация |
| `/ido/settings` | `Additional_consultation_calculator_SU:Read` |
| `/brs/settings` | `Brs_Category_Manage` или `Brs_Client_Manage` |
| `/tickets` | `Tickets:Read` |
| `/tickets/my-requests` | Авторизация |
| `/tickets/responsibles` | `ResponsibleTicketStudentGroup:Read` |
| `/news` | Авторизация; пункт меню — `News_editor` |
| `/news/manage` | `requiresNewsManagement` + права на действие |
| `/faq` | Авторизация; пункт меню — `FAQ:Read` |
| `/surveys`, `/surveys/admin` | Авторизация / права админки опросов |
| `/project-office/projects` | Авторизация, `ENABLE_PROJECT_OFFICE` |
| `/users`, `/rbac` | `User:Read`, `Rbac:Read` |
| `/me-permissions` | Авторизация |
| `/role-permissions` | `Rbac:Create` |
| `/service-health`, `/services/*` | `InfraManager:Read` и другие |
| `/notFound`, `/noAccess` | Служебные |

Полный список — в `src/router/index.js`.

## Соглашения разработки

- Vue 3 `<script setup>`, Composition API.
- Страницы — в `src/views/`, доменные компоненты — в `src/components/<Domain>/`.
- HTTP-запросы — только через `src/api/*.js` и `src/utils/axios.js`.
- Env — только через `src/config/env.js`.
- Права — через `permissionStore.hasPermission()` и helper'ы из `src/utils/*Permissions.js`.
- Стили — scoped, с CSS-переменными PrimeVue; не ломайте тёмную тему.
- Публичные страницы помечайте `meta.public` и не вызывайте auth-only API без проверки.
- Новые виджеты главной добавляйте в `src/config/dashboardWidgets.js`.
- Новые env-флаги добавляйте в `src/config/env.js` и в README.
- Не коммитьте `.env*`, `src/config/mocks/`, `dist/`, `stats.html`.

### Как добавить страницу

1. Создайте `src/views/MyPage.vue`.
2. Добавьте маршрут в `src/router/index.js` с `meta.title`, при необходимости `meta.requiresAuth`/`meta.permission`/`meta.public`.
3. Добавьте пункт в `src/composables/useAppNavigation.js` или `src/config/publicNavigation.js`.
4. Создайте `src/api/myDomain.js` для запросов.
5. Проверьте `npm run build` и вручную — светлую/тёмную тему и мобильную ширину.

## Сборка и деплой

```bash
npm ci
npm run build
```

Результат — статические файлы в `dist/`. Раздавайте их с SPA-fallback на `index.html`, иначе прямой заход на `/schedule/group/123` даст 404.

Требования к окружению:

- backend API доступен по `VITE_API_BASE_URL`;
- SignalR hub — `${VITE_API_BASE_URL}/hubs/notifications`;
- сайт открывается по HTTPS, если SSO/secure-cookie настроены соответственно;
- переменные `VITE_*` встраиваются в бандл на этапе сборки, поэтому для разных стендов нужны разные сборки.

`npm run build:analyze` создаёт `stats.html` для анализа размера чанков. Файл в `.gitignore`.

## Диагностика проблем

| Симптом | Что проверить |
| --- | --- |
| Пустая страница после смены `.env` | Перезапустить Vite; env читается при старте |
| `401` на всех запросах | `VITE_API_BASE_URL`, доступность backend, токены |
| SSO возвращает ошибку | HTTPS, `codeVerifier` в `sessionStorage`, настройки SSO на backend |
| Тёмный текст на тёмном фоне | `initializeThemeMode()` после PrimeVue; hardcoded-цвета в компоненте |
| Моки не работают | `VITE_USE_MOCK_DATA`, хост в `VITE_MOCK_HOSTS`, наличие `src/config/mocks/` |
| Публичная страница уводит на `/auth` | У маршрута нет `meta.public`; запрос идёт на auth-only endpoint |
| Прямой URL даёт 404 | Нет SPA-fallback на `index.html` |
| Расписание пустое | Доступность `umu.sibadi.org`, CORS, выбранная дата/группа |

## Ограничения

- Репозиторий содержит только frontend; backend, SSO и UMU API — внешние.
- Автотестов и линтера в проекте нет; минимальная проверка — `npm run build`.
- Расписание ходит напрямую в `umu.sibadi.org`, поэтому зависит от CORS и доступности внешнего сервиса.
- `VITE_CONTROL_ROOM_CODE` централизован, но пока не используется в коде.
- Моки и `.env*` не коммитятся, поэтому у нового разработчика их нужно создать локально.
- `/services/events` сейчас приватный; если его нужно открыть, потребуется публичный backend-endpoint и `meta.public` + проверка гостевого сценария.
