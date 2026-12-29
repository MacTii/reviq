// Imported ES bindings are read-only, so other modules change this state through the setters.
export let currentProvider = 'LocalAI';
export let currentModel = '';

export function setCurrentProvider(p) { currentProvider = p; }
export function setCurrentModel(m) { currentModel = m; }
