import { createMemoryHistory, createRouter, createWebHistory } from "vue-router";
import { isAuthenticated, isGuestMode } from "@/utils/auth";
import { usePermissionStore } from '@/stores/permissions.js';
import { ensureAuthSession, isSessionExpiredFlag, isLocalAuthBypassActive } from "@/utils/TokenService";
import { ENABLE_PROJECT_OFFICE } from '@/config/features.js';
import { withViewTransition } from '@/composables/useViewTransition.js';
import { useLogoutTransitionState } from '@/composables/logoutTransition.js';
import { canAccessNewsManagement, hasNewsPermission } from '@/api/news.js';
import { canManageSurveys } from '@/utils/surveyPermissions.js';
import { canAccessBrs } from '@/utils/brsPermissions.js';
import { canAccessPublications } from '@/utils/publicationsPermissions.js';

const routes = [
    { 
        path: "/auth", 
        component: () => import('@/views/AuthPage.vue'),
        name: 'Auth',
        meta: { 
            requiresAuth: false,
            title: 'Вход'
        }
    },
    {
        path: '/noAccess',
        component: () => import('@/components/Utils/PermissionDenied.vue'),
        name: 'NoAccess',
        meta: {
            title: '403',
        }
    },
    {
        path: '/notFound',
        component: () => import('@/components/Utils/NotFound.vue'),
        name: 'NotFound',
        meta: {
            title: '404',
        }
    },
    {
        path: "/login/sso",
        component: () => import('@/views/SsoCallbackPage.vue'),
        meta: {
            title: 'Ожидание авторизации'
        }
    },
    {
        path: "/login-guide",
        component: () => import('@/views/LoginGuidePage.vue'),
        name: 'LoginGuide',
        meta: {
            requiresAuth: false,
            title: 'Как войти в систему?'
        }
    },
    {
        path: "/consultation-request",
        component: () => import('@/views/IdoConsultationCreatePage.vue'),
        name: 'PublicIdoConsultationCreate',
        meta: {
            requiresAuth: false,
            title: 'Подать заявку'
        }
    },
    { 
        path: "/",
        component: () => import('@/views/HomePage.vue'),
        name: 'HomePage',
        redirect: { path: '/overview' },
        meta: { 
            requiresAuth: true,
            title: 'Главная'
        },
        children: [
            // Dashboard
            {
                path: "/overview",
                component: () => import('@/views/DashboardPage.vue'),
                name: 'Dashboard'
            },
            // Users section
            {
                path: "/users",
                component: () => import('@/views/UsersPage.vue'),
                name: 'Users',
                meta: { 
                    permission: { 
                        type: 'User', 
                        action: 'Read' 
                    }, 
                    requiresAuth: true, 
                    title: 'Пользователи' 
                }
            },
            {
                path: "/profile",
                props: (route) => ({ id: route.query.id }),
                component: () => import('@/views/ProfilePage.vue'),
                name: 'Profile',
                meta: { 
                    requiresAuth: true,
                    title: 'Личный кабинет'
                }
            },
            // RBAC section
            {
                path: "/rbac",
                component: () => import('@/views/RbacPage.vue'),
                name: 'Rbac',
                meta: { 
                    permission: { 
                        type: 'Rbac', 
                        action: 'Read' 
                    }, 
                    requiresAuth: true,
                    title: 'Роли'
                }
            },
            {
                path: "/brs/settings",
                component: () => import('@/views/BrsSettingsPage.vue'),
                name: 'BrsSettings',
                meta: {
                    requiresAuth: true,
                    requiresBrsAccess: true,
                    title: 'Настройки БРС'
                }
            },
            {
                path: "/me-permissions",
                component: () => import('@/views/MePermissionsPage.vue'),
                name: 'MePermissions',
                meta: {
                    title: 'Мои полномочия'
                }
            },
            {
                path: "/role-permissions",
                component: () => import('@/views/RolePermissionsPage.vue'),
                name: 'RolePermissions',
                meta: { 
                    permission: { 
                        type: 'Rbac', 
                        action: 'Create' 
                    }, 
                    requiresAuth: true,
                    title: 'Полномочия роли'
                }
            },
            // Services section
            {
                path: "/service-health",
                component: () => import('@/views/ServicesPage.vue'),
                name: 'ServiceHealth',
                meta: { 
                    permission: { 
                        type: 'InfraManager', 
                        action: 'Read' 
                    }, 
                    requiresAuth: true,
                    title: 'Проверка сервисов'
                },
            },
            {
                path: "/services",
                redirect: "/service-health",
            },
            {
                path: "/services/infraManager",
                component: () => import('@/components/Microservice/InfraManager/InfraManagerTable.vue'),
                name: 'InfraTable',
                meta: {
                    permission: {
                        type: 'InfraManager',
                        action: 'Read'
                    },
                    title: 'Все Заявки'
                }
            },
            {
                path: "/services/rating",
                component: () => import('@/components/Microservice/Rating/RatingSeasons.vue'),
                name: 'Seasons',
                meta: {
                    permission: {
                        type: 'InfraManager',
                        action: 'Read'
                    },
                    title: 'Сезон'
                }
            },
            {
                path: "/services/rating/season/:idSeason",
                component: () => import('@/components/Microservice/Rating/CertainSeason.vue'),
                name: 'Indicators',
                meta: {
                    permission: {
                        type: 'InfraManager',
                        action: 'Read'
                    },
                    title: 'Показатели'
                },
            },
            {
                path: "/services/ml-analytics",
                component: () => import('@/views/MlAnalyticsPage.vue'),
                name: 'MlAnalytics',
                meta: {
                    permission: {
                        type: 'InfraManager',
                        action: 'Read'
                    },
                    title: 'ML Analytics'
                }
            },
            {
                path: "/services/events",
                component: () => import('@/views/EventsPage.vue'),
                name: 'Events',
                meta: {
                    requiresAuth: true,
                    title: 'Мероприятия'
                }
            },
            {
                path: "/services/events/create",
                redirect: { name: 'Events' }
            },
            {
                path: "/services/events/:eventId/edit",
                component: () => import('@/views/events/EventEditorPage.vue'),
                name: 'EventEdit',
                meta: {
                    requiresAuth: true,
                    anyPermission: [
                        { type: 'Events_Event_Manage', action: 'Update' },
                        { type: 'Events_Event_Admin', action: 'Update' }
                    ],
                    title: 'Редактирование мероприятия'
                }
            },
            {
                path: "/services/events/:eventId/check-in-qr/:code",
                component: () => import('@/views/events/EventCheckInQrPage.vue'),
                name: 'EventCheckInQr',
                meta: {
                    requiresAuth: true,
                    title: 'Отметка посещения'
                }
            },
            {
                path: "/services/events/list/:scope",
                component: () => import('@/views/events/EventsManageListPage.vue'),
                name: 'EventList',
                meta: {
                    requiresAuth: true,
                    title: 'Список мероприятий'
                },
                beforeEnter: (to) => {
                    const permissionStore = usePermissionStore();
                    const scope = to.params.scope;

                    if (scope === 'manual-checkin') {
                        return permissionStore.hasPermission('Events_Participants_Manage', 'Read')
                            ? true
                            : { path: '/noAccess' };
                    }

                    if (['all', 'suggested', 'accepted', 'rejected'].includes(scope)) {
                        return permissionStore.hasPermission('Events_Event_Admin', 'Read')
                            ? true
                            : { path: '/noAccess' };
                    }

                    return { path: '/noAccess' };
                }
            },
            {
                path: "/ido/consultations",
                component: () => import('@/views/IdoConsultationCreatePage.vue'),
                name: 'IdoConsultations',
                meta: {
                    public: true,
                    title: 'Подать заявку'
                }
            },
            {
                path: "/ido/orders",
                component: () => import('@/views/IdoOrdersPage.vue'),
                name: 'IdoOrders',
                meta: {
                    requiresAuth: true,
                    title: 'Список консультаций'
                }
            },
            {
                path: "/ido/settings",
                component: () => import('@/views/IdoSettingsPage.vue'),
                name: 'IdoSettings',
                meta: {
                    permission: {
                        type: 'Additional_consultation_calculator_SU',
                        action: 'Read'
                    },
                    requiresAuth: true,
                    title: 'Настройки ИДО'
                }
            },
            {
                path: "/umu-sirius",
                component: () => import('@/views/UmuSiriusPage.vue'),
                name: 'UmuSirius',
                meta: {
                    requiresAuth: true,
                    title: 'УМУ ГПХ'
                }
            },
            ...(ENABLE_PROJECT_OFFICE ? [
                {
                    path: "/project-office/projects",
                    component: () => import('@/views/ProjectShowcasePage.vue'),
                    name: 'ProjectShowcaseList',
                    meta: {
                        requiresAuth: true,
                        title: 'Витрина проектов'
                    }
                },
                {
                    path: "/project-office/projects/:id",
                    component: () => import('@/views/ProjectShowcaseDetailsPage.vue'),
                    name: 'ProjectShowcaseDetails',
                    meta: {
                        requiresAuth: true,
                        title: 'Карточка проекта'
                    }
                },
            ] : []),
            // Publications section
            {
                path: "/publications",
                component: () => import('@/views/PublicationsLayout.vue'),
                meta: {
                    requiresAuth: true,
                    requiresPublicationsAccess: true,
                    publicationsSection: true,
                },
                children: [
                    {
                        path: "",
                        component: () => import('@/views/PublicationsPage.vue'),
                        name: 'Publications',
                        meta: {
                            title: 'Публикации'
                        }
                    },
                    {
                        path: "packages",
                        component: () => import('@/views/PublicationsPackagesPage.vue'),
                        name: 'PublicationsPackages',
                        meta: {
                            title: 'Пакеты изданий'
                        }
                    },
                    {
                        path: "institutes",
                        component: () => import('@/views/PublicationsInstitutesPage.vue'),
                        name: 'PublicationsInstitutes',
                        meta: {
                            title: 'Институты'
                        }
                    },
                    {
                        path: "academic-departments",
                        component: () => import('@/views/PublicationsAcademicDepartmentsPage.vue'),
                        name: 'PublicationsAcademicDepartments',
                        meta: {
                            title: 'Кафедры'
                        }
                    },
                    {
                        path: "review-departments",
                        component: () => import('@/views/PublicationsReviewDepartmentsPage.vue'),
                        name: 'PublicationsReviewDepartments',
                        meta: {
                            title: 'Проверяющие кафедры'
                        }
                    },
                ]
            },
            {
                path: "/publications/:id",
                component: () => import('@/views/PublicationDetailsPage.vue'),
                name: 'PublicationDetails',
                meta: {
                    requiresAuth: true,
                    requiresPublicationsAccess: true,
                    title: 'Публикация'
                }
            },
            // Requests section
            {
                path: "/requests",
                component: () => import('@/views/RequestsPage.vue'),
                name: 'Requests',
                meta: {
                    title: 'Заявки'
                }
            },
            // Schedule section
            {
                path: "/schedule",
                component: () => import('@/views/SchedulePage.vue'),
                name: 'Schedule',
                meta: {
                    public: true,
                    title: 'Расписание'
                }
            },
            // Electronic record book (Портфолио)
            {
                path: "/electronic-record-book",
                component: () => import('@/views/ElectronicRecordBookPage.vue'),
                name: 'ElectronicRecordBook',
                meta: {
                    requiresAuth: true,
                    title: 'Электронная зачётка'
                }
            },
            {
                path: "/my-curriculum",
                component: () => import('@/views/MyCurriculumPage.vue'),
                name: 'MyCurriculum',
                meta: {
                    requiresAuth: true,
                    title: 'Учебный план'
                }
            },
            {
                path: "/portfolio/works",
                component: () => import('@/views/PortfolioWorksPage.vue'),
                name: 'PortfolioWorks',
                meta: {
                    permission: {
                        type: 'Portfolio',
                        action: 'Read'
                    },
                    requiresAuth: true,
                    title: 'Учебные работы'
                }
            },
            {
                path: "/portfolio/statistics",
                component: () => import('@/views/PortfolioStatisticsPage.vue'),
                name: 'PortfolioStatistics',
                meta: {
                    requiresAuth: true,
                    title: 'Статистика'
                }
            },
            {
                path: "/surveys",
                component: () => import('@/views/SurveysPage.vue'),
                name: 'Surveys',
                meta: {
                    requiresAuth: true,
                    title: 'Опросы'
                }
            },
            {
                path: "/surveys/admin",
                component: () => import('@/views/surveysAdmin/SurveysAdminLayout.vue'),
                meta: {
                    requiresAuth: true,
                    requiresSurveysManagement: true,
                    title: 'Управление опросами'
                },
                children: [
                    {
                        path: '',
                        redirect: { name: 'SurveysAdminList' }
                    },
                    {
                        path: 'surveys',
                        name: 'SurveysAdminList',
                        component: () => import('@/views/surveysAdmin/SurveysAdminListPage.vue'),
                        meta: {
                            permission: { type: 'SurveysAdmin', action: 'Read' },
                            title: 'Опросы'
                        }
                    },
                    {
                        path: 'surveys/:id',
                        name: 'SurveysAdminDetails',
                        component: () => import('@/views/surveysAdmin/SurveyAdminDetailsPage.vue'),
                        meta: {
                            permission: { type: 'SurveysAdmin', action: 'Read' },
                            title: 'Опрос'
                        }
                    },
                    {
                        path: 'templates',
                        name: 'SurveysAdminTemplates',
                        component: () => import('@/views/surveysAdmin/SurveysAdminTemplatesPage.vue'),
                        meta: {
                            permission: { type: 'SurveysTemplates', action: 'Read' },
                            title: 'Шаблоны опросов'
                        }
                    },
                    {
                        path: 'series',
                        name: 'SurveysAdminSeries',
                        component: () => import('@/views/surveysAdmin/SurveysAdminSeriesPage.vue'),
                        meta: {
                            permission: { type: 'SurveysTemplates', action: 'Read' },
                            title: 'Серии опросов'
                        }
                    },
                    {
                        path: 'fields',
                        name: 'SurveysAdminFields',
                        component: () => import('@/views/surveysAdmin/SurveysAdminFieldsPage.vue'),
                        meta: {
                            permission: { type: 'SurveysAudience', action: 'Read' },
                            title: 'Реестр полей'
                        }
                    },
                    {
                        path: 'presets',
                        name: 'SurveysAdminPresets',
                        component: () => import('@/views/surveysAdmin/SurveysAdminPresetsPage.vue'),
                        meta: {
                            permission: { type: 'SurveysAudience', action: 'Read' },
                            title: 'Пресеты аудитории'
                        }
                    },
                    {
                        path: 'results',
                        name: 'SurveysAdminResults',
                        component: () => import('@/views/surveysAdmin/SurveysAdminResultsPage.vue'),
                        meta: {
                            permission: { type: 'SurveysResults', action: 'Read' },
                            title: 'Результаты опросов'
                        }
                    }
                ]
            },
            {
                path: "/surveys/:surveyId",
                component: () => import('@/views/SurveysPage.vue'),
                name: 'SurveyPassingModal',
                meta: {
                    requiresAuth: true,
                    title: 'Прохождение опроса'
                }
            },
            {
                path: "/faq",
                component: () => import('@/views/FaqPage.vue'),
                name: 'Faq',
                meta: {
                    title: 'Вопросы и ответы'
                }
            },
            {
                path: "/faq/articles/create",
                component: () => import('@/views/FaqArticleCreatePage.vue'),
                name: 'FaqArticleCreate',
                meta: {
                    title: 'Новая статья'
                }
            },
            {
                path: "/faq/articles/:id",
                component: () => import('@/views/FaqArticlePage.vue'),
                name: 'FaqArticle',
                meta: {
                    title: 'Статья'
                }
            },
            {
                path: "/news",
                component: () => import('@/views/news/NewsPage.vue'),
                name: 'News',
                meta: {
                    requiresAuth: true,
                    title: 'Новости'
                }
            },
            {
                path: "/news/manage",
                component: () => import('@/views/news/NewsManagePage.vue'),
                name: 'NewsManage',
                meta: {
                    requiresAuth: true,
                    requiresNewsManagement: true,
                    title: 'Управление новостями'
                }
            },
            {
                path: "/news/manage/create",
                component: () => import('@/views/news/NewsEditorPage.vue'),
                name: 'NewsCreate',
                meta: {
                    requiresAuth: true,
                    requiresNewsManagement: true,
                    requiresNewsAction: 'Create',
                    title: 'Новый пост'
                }
            },
            {
                path: "/news/manage/:postId/edit",
                component: () => import('@/views/news/NewsEditorPage.vue'),
                name: 'NewsEdit',
                meta: {
                    requiresAuth: true,
                    requiresNewsManagement: true,
                    requiresNewsAction: 'Update',
                    title: 'Редактирование поста'
                }
            },
            {
                path: "/schedule/group/:idGroup",
                component: () => import('@/components/Schedule/ScheduleDetailsPage.vue'),
                name: 'ScheduleGroup',
                props: { entityType: 'group' },
                meta: {
                    public: true,
                }
            },
            {
                path: "/schedule/room/:idAudLine",
                component: () => import('@/components/Schedule/ScheduleDetailsPage.vue'),
                name: 'ScheduleAud',
                props: { entityType: 'room' },
                meta: {
                    public: true,
                }
            },
            {
                path: "/schedule/teacher/:idTeacher",
                component: () => import('@/components/Schedule/ScheduleDetailsPage.vue'),
                name: 'ScheduleTeach',
                props: { entityType: 'teacher' },
                meta: {
                    public: true,
                }
            },
            // Notifications
            {
                path: "/notif",
                component: () => import('@/views/NotifPage.vue'),
                meta: { 
                    requiresAuth: true,
                    title: 'Уведомления'
                }
            },
            // ResponsibleTicketStudentGroup
            {
                path: "/tickets/responsibles",
                component: () => import('@/views/ResponsibleTicketsStudentGroup.vue'),
                meta: {
                    permission: {
                        type: 'ResponsibleTicketStudentGroup',
                        action: 'Read'
                    },
                    requiresAuth: true,
                    title: 'Ответственные(справки)'
                }
            },
            // Tickets
            {
                path: "/tickets",
                component: () => import('@/views/TicketsPage.vue'),
                meta: {
                    permission: {
                        type: 'Tickets',
                        action: 'Read'
                    },
                    requiresAuth: true,
                    title: 'Список справок'
                }
            },
            {
                path: "/tickets/my-requests",
                component: () => import('@/views/TicketsStudentPage.vue'),
                meta: {
                    requiresAuth: true,
                    title: 'Заявки на справки'
                }
            },
        ]
    }, 
    {
        path: '/:pathMatch(.*)*',
        redirect: '/notFound'
    }
];

const router = createRouter({
    history: typeof window !== "undefined" ? createWebHistory() : createMemoryHistory(),
    routes
});

const rawPush = router.push.bind(router);
const rawReplace = router.replace.bind(router);
const logoutState = useLogoutTransitionState();

function navigate(method, to, args) {
    const current = router.currentRoute.value;
    const target = router.resolve(to);

    // Logout уже играет свой clip-path; VT поверх него нельзя.
    if (logoutState.phase !== 'idle') return method(to, ...args);

    // Только query/hash — не анимируем.
    if (target.path === current.path) return method(to, ...args);

    // Переключение вкладок раздела «Издания»: общий layout остаётся на месте,
    // нижняя часть заменяется скелетоном без page-перехода.
    const currentInPublications = current.matched.some(record => record.meta.publicationsSection);
    const targetInPublications = target.matched.some(record => record.meta.publicationsSection);
    if (currentInPublications && targetInPublications) return method(to, ...args);

    // Auth/public страницы: у них нет .content-body, нужен fade всего root.
    const rootFade = !target.matched.some(record => record.name === 'HomePage');

    return withViewTransition(() => method(to, ...args), { rootFade });
}

router.push = (to, ...args) => navigate(rawPush, to, args);
router.replace = (to, ...args) => navigate(rawReplace, to, args);

router.beforeEach(async (to, from) => {
    let title = typeof to.meta.title === 'string' ? to.meta.title : 'none';

    if (to.name === 'ScheduleGroup') {
        title = 'Загрузка...';
    }

    document.title = `${title} - ЛКС`;

    const permissionStore = usePermissionStore();
    const isPublicRoute = to.matched.some(record => record.meta.public);
    const requiresAuthRoute = !isPublicRoute && to.matched.some(record => record.meta.requiresAuth);

    if (isLocalAuthBypassActive() && !isGuestMode()) {
        return true;
    }

    if ((requiresAuthRoute || to.path === "/auth") && !isAuthenticated() && !isSessionExpiredFlag()) {
        await ensureAuthSession();
    }

     // Если пользователь авторизован, загружаем полномочия
    if (isAuthenticated() && !permissionStore.isLoaded && !isSessionExpiredFlag()) {
        try {
            await permissionStore.fetchPermissions();  // Дожидаемся загрузки полномочий
        } catch (error) {
            console.debug('Ошибка при загрузке полномочий:', error);

            // Если ошибка сервера, перенаправляем на страницу "Нет доступы"
            if (error.response?.status === 502) {
                return { path: '/noAccess' };
            }

            return { path: '/auth' };
        }
    }

    if (to.path === '/auth' && isAuthenticated() && !isSessionExpiredFlag()) {
        return { path: '/overview' };  // Перенаправляем на главную страницу
    }
    
    // Проверка авторизации
    if (requiresAuthRoute) {
        if (!isAuthenticated() || isSessionExpiredFlag()) {
            return {
                path: '/auth',
                replace: true
            };
        }
    }

    if (to.meta.requiresSurveysManagement && !canManageSurveys(permissionStore)) {
        return { path: '/noAccess' };
    }

    if (to.meta.requiresBrsAccess && !canAccessBrs(permissionStore)) {
        return { path: '/noAccess' };
    }

    if (to.meta.requiresPublicationsAccess && !canAccessPublications(permissionStore)) {
        return { path: '/noAccess' };
    }

    // Проверка полномочий, если маршрут требует их
    if (to.meta.permission) {
        const { type, action } = to.meta.permission;
        if (permissionStore.hasPermission(type, action)) {
            return true;  // Проходим дальше
        } else {
            return { path: '/noAccess' };  // Если доступа нет, перенаправляем на страницу "Нет доступа"
        }
    }

    if (Array.isArray(to.meta.anyPermission)) {
        const allowed = to.meta.anyPermission.some(({ type, action }) => (
            permissionStore.hasPermission(type, action)
        ));
        if (!allowed) {
            return { path: '/noAccess' };
        }
    }

    if (typeof to.meta.requiresNewsAction === 'string') {
        if (!hasNewsPermission(permissionStore, to.meta.requiresNewsAction)) {
            return { path: '/noAccess' };
        }
    } else if (to.matched.some((record) => record.meta.requiresNewsManagement)) {
        if (!canAccessNewsManagement(permissionStore)) {
            return { path: '/noAccess' };
        }
    }

    return true; // Разрешаем навигацию
});

router.afterEach((to) => {
    if (to.meta.requiresAuth && !to.meta.public) {
        if (!isAuthenticated()) {
            if (window) {
                window.history.replaceState(null, '', window.location.href);
                window.onpopstate = () => {
                    window.history.forward();
                }
            }
        }
    }
})


export default router;
