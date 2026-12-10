const normalizeName = (name) => String(name || '').trim().split(/\s+/).filter(Boolean);

export const getInitials = (name) => normalizeName(name)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();

export const getShortName = (name) => {
    const parts = normalizeName(name);
    if (parts.length < 3) return parts.join(' ');

    const [lastName, ...rest] = parts;
    return `${lastName} ${rest.map((word) => `${word.charAt(0).toUpperCase()}.`).join(' ')}`;
};
