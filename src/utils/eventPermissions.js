export const EVENTS_EVENT_ADMIN_RESOURCE = 'Events_Event_Admin';
export const EVENTS_EVENT_MANAGE_RESOURCE = 'Events_Event_Manage';
export const EVENTS_TAG_RESOURCE = 'Events_Tag_Manage';
export const EVENTS_PARTICIPANTS_RESOURCE = 'Events_Participants_Manage';

export const canManageEvents = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_MANAGE_RESOURCE, 'Read')
);

export const canCreateEvent = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_MANAGE_RESOURCE, 'Create')
);

export const canCreateEventAdmin = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_ADMIN_RESOURCE, 'Create')
);

export const canReadEventAdmin = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_ADMIN_RESOURCE, 'Read')
);

export const canUpdateEvent = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_MANAGE_RESOURCE, 'Update')
);

export const canDeleteEvent = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_MANAGE_RESOURCE, 'Delete')
);

export const canChangeEventStatus = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_ADMIN_RESOURCE, 'Update')
);

export const canManageEventStatus = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_EVENT_MANAGE_RESOURCE, 'Update')
);

export const canManageTags = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_TAG_RESOURCE, 'Read')
);

export const canCreateTag = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_TAG_RESOURCE, 'Create')
);

export const canUpdateTag = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_TAG_RESOURCE, 'Update')
);

export const canDeleteTag = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_TAG_RESOURCE, 'Delete')
);

export const canManageParticipants = (permissionStore) => (
    permissionStore.hasPermission(EVENTS_PARTICIPANTS_RESOURCE, 'Read')
);
