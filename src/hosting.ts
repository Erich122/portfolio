// Static hosting has no private API. Keep all draft data in component state.
export const pages = location.hostname.endsWith(".github.io");
