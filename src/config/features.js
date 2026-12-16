/**
 * Статус раздела в каталоге сервисов и в навигации.
 *
 * live    — раздел работает: карточка активна, бейдж не добавляется;
 * preview — раздел почти готов: бейдж «Скоро», карточка открывается;
 * locked  — раздел в разработке: бейдж «Скоро», карточка заблокирована;
 * hidden  — раздел скрыт из навигации, для project-office также
 *           не регистрируются маршруты.
 */
export const SERVICE_STATUS = {
    LIVE: 'live',
    PREVIEW: 'preview',
    LOCKED: 'locked',
    HIDDEN: 'hidden',
};

/**
 * Единственное место, где включаются и выключаются разделы «Скоро».
 * Разделы без записи считаются работающими (live).
 */
export const SERVICE_STATUS_BY_ID = {
    publications: SERVICE_STATUS.LOCKED,
    employee: SERVICE_STATUS.PREVIEW,
    science: SERVICE_STATUS.PREVIEW,
    'project-office': SERVICE_STATUS.LOCKED,
    'umu-sirius': SERVICE_STATUS.LOCKED,
};

export const getServiceStatus = (id) => SERVICE_STATUS_BY_ID[id] || SERVICE_STATUS.LIVE;

export const isServiceEnabled = (id) => getServiceStatus(id) !== SERVICE_STATUS.HIDDEN;

export const ENABLE_PROJECT_OFFICE = isServiceEnabled('project-office');

export const ENABLE_VIEW_TRANSITIONS = true;
