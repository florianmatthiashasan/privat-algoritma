// The desktop app (desktop/main.js) serves this same build from its own app:// origin.
export const isDesktop = location.protocol === 'app:'
