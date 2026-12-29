import { currentProvider } from './providerState.js';
import { _lastLoaderMsg, _renderLoader } from './results.js';
import { _lastRepoInfo, renderRepoInfo } from './review.js';
import { loadHistory } from './history.js';

export let _locale = {};
let _localeFallback = {};
export let _lang = localStorage.getItem('lang') || 'pl';

export async function loadLocale(lang) {
    try {
        const v = '?v=4';
        const fb = await fetch('/locales/pl.json' + v);
        _localeFallback = await fb.json();

        const r = await fetch(`/locales/${lang}.json` + v);
        _locale = await r.json();
        _lang = lang;
        localStorage.setItem('lang', lang);
        applyTranslations();
        const btnText = document.getElementById('providerBtnText');
        if (btnText && !currentProvider) btnText.textContent = t('provider.checking');
    } catch {
        console.warn(`Failed to load locale: ${lang}`);
    }
}

export function t(key, vars = {}) {
    let str = _locale[key] ?? _localeFallback[key] ?? key;
    for (const [k, v] of Object.entries(vars))
        str = str.replace(`{${k}}`, v);
    return str;
}

export function filesWord(count) {
    return t(`files.${new Intl.PluralRules(_lang).select(count)}`);
}

export function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const attr = el.getAttribute('data-i18n-attr');
        if (attr) el.setAttribute(attr, t(key));
        else el.textContent = t(key);
    });
    document.documentElement.lang = _lang;

    const lineCountEl = document.getElementById('lineCount');
    if (lineCountEl) {
        const n = parseInt(lineCountEl.textContent) || 0;
        lineCountEl.textContent = t('lines', { n });
    }

    const btnText = document.getElementById('providerBtnText');
    if (btnText) {
        const cur = btnText.textContent.trim();
        if (cur === 'Sprawdzanie...' || cur === 'Checking...' || cur === t('provider.checking', {}))
            btnText.textContent = t('provider.checking');
    }

    // The message on screen is already translated, so after a switch it would stay in the old language.
    ['errorBox', 'snippetErrorBox'].forEach(id => {
        const b = document.getElementById(id);
        if (b) { b.textContent = ''; b.classList.remove('active'); }
    });

    if (_lastLoaderMsg !== null && document.querySelector('#resultsArea .loader.active'))
        _renderLoader(t('btn.analyzing'));

    const preview = document.getElementById('repoPreview');
    if (_lastRepoInfo && preview && preview.style.display === 'block')
        renderRepoInfo(_lastRepoInfo.d, _lastRepoInfo.diffScope);

    ['snippetModel', 'modelSelect'].forEach(id => {
        const sel = document.getElementById(id);
        if (sel && sel.options.length === 1 && sel.options[0].value === '') {
            const key = currentProvider === 'LocalAI' ? 'localai.noModels' : 'model.none';
            sel.options[0].textContent = t(key);
        }
    });

    document.querySelectorAll('.i18n-btn[data-i18n-key]').forEach(el => {
        el.textContent = t(el.dataset.i18nKey);
    });

    document.querySelectorAll('#hfSearchResults .hf-downloads').forEach(el => {
        const downloads = el.dataset.downloads || '0';
        const likes = el.dataset.likes || '0';
        el.textContent = `⬇ ${parseInt(downloads).toLocaleString()} ${t('localai.hfDownloads')} · ❤ ${likes}`;
    });
    document.querySelectorAll('#hfSearchResults .hf-files-link').forEach(el => {
        el.textContent = t('localai.hfFiles');
    });

    const historyPage = document.getElementById('pageHistory');
    if (historyPage && historyPage.style.display !== 'none')
        loadHistory();
}

export function setLang(lang) {
    loadLocale(lang);
    document.querySelectorAll('.lang-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.lang === lang));
}

window.setLang = setLang;
