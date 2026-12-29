import { t } from './i18n.js';

const API_KEY_STORAGE = 'apiKey';
let promptDeclined = false;

function send(path, options, apiKey) {
    const headers = { ...options.headers };
    if (apiKey) headers['X-Api-Key'] = apiKey;
    return fetch(`/api${path}`, { ...options, headers });
}

export async function apiFetch(path, options = {}) {
    const usedKey = localStorage.getItem(API_KEY_STORAGE);
    const response = await send(path, options, usedKey);
    if (response.status !== 401 || promptDeclined) return response;

    // Several requests can fail at once; only the first one asks, the rest reuse its answer.
    let apiKey = localStorage.getItem(API_KEY_STORAGE);
    if (apiKey === usedKey) {
        apiKey = window.prompt(t('apiKey.prompt'));
        if (!apiKey) {
            promptDeclined = true;
            return response;
        }
        localStorage.setItem(API_KEY_STORAGE, apiKey);
    }
    return send(path, options, apiKey);
}
