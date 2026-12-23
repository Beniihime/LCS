const mockModules = import.meta.glob('./mocks/*.js', { eager: true });

const configModule = mockModules['./mocks/config.js'] ?? {};

export const USE_MOCK_DATA = Boolean(configModule.USE_MOCK_DATA);
export const USE_PROJECT_SHOWCASE_MOCK_DATA = Boolean(configModule.USE_PROJECT_SHOWCASE_MOCK_DATA);
export const FAQ_ADMIN_SEGMENT = String(configModule.FAQ_ADMIN_SEGMENT || 'su');

export const ticketMocks = mockModules['./mocks/tickets.js'] ?? {};
export const projectShowcaseMocks = mockModules['./mocks/projectShowcase.js'] ?? {};
export const userMocks = mockModules['./mocks/user.js'] ?? {};
export const requestMocks = mockModules['./mocks/requests.js']?.requestMocks ?? [];
export const getRequestMockById = mockModules['./mocks/requests.js']?.getRequestMockById ?? null;
export const infraManagerCallsMock = mockModules['./mocks/infraManager.js']?.infraManagerCallsMock ?? null;
export const getInfraManagerCallsMock = mockModules['./mocks/infraManager.js']?.getInfraManagerCallsMock ?? null;
export const getInfraManagerCallById = mockModules['./mocks/infraManager.js']?.getInfraManagerCallById ?? null;
export const infraManagerFilterMocks = mockModules['./mocks/infraManager.js']?.infraManagerFilterMocks ?? null;
export const searchInfraManagerUsers = mockModules['./mocks/infraManager.js']?.searchInfraManagerUsers ?? null;
export const faqMocks = mockModules['./mocks/faq.js']?.faqMocks ?? {};
export const scheduleMocks = mockModules['./mocks/schedule.js']?.scheduleMocks ?? {};
export const brsMocks = mockModules['./mocks/brs.js']?.brsMocks ?? { categories: [], clients: [], users: [] };
export const publicationsMocks = mockModules['./mocks/publications.js']?.publicationsMocks ?? null;
export const eventMocks = mockModules['./mocks/events.js']?.eventMocks ?? { events: [], tags: [] };
