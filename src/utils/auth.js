import { isAuthenticated as isSessionAuthenticated, isLocalAuthBypassActive } from "@/utils/TokenService";

const GUEST_MODE_KEY = 'lcsGuestMode';

export const isAuthenticated = () => isLocalAuthBypassActive() || isSessionAuthenticated();

export const isLocalAuthBypass = isLocalAuthBypassActive;

export const isGuestMode = () => {
    try {
        return !isAuthenticated() && localStorage.getItem(GUEST_MODE_KEY) === '1';
    } catch {
        return false;
    }
};

export const enableGuestMode = () => {
    try {
        localStorage.setItem(GUEST_MODE_KEY, '1');
    } catch {
        // Гостевой режим не критичен, если localStorage недоступен.
    }
};

export const disableGuestMode = () => {
    try {
        localStorage.removeItem(GUEST_MODE_KEY);
    } catch {
        // Ничего не делаем: режим и так недоступен.
    }
};
