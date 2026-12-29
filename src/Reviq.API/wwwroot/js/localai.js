import { apiFetch } from './api.js';
import { t } from './i18n.js';
import { escapeHtml, jsArg, formatBytes } from './utils.js';
import { loadModelsForProvider, initProviders } from './providers.js';
import { currentProvider, currentModel, setCurrentModel } from './providerState.js';

async function searchHuggingFace() {
    const q = document.getElementById('hfSearchInput').value.trim() || 'coder gguf';
    const results = document.getElementById('hfSearchResults');
    const repoPanel = document.getElementById('hfRepoFiles');

    results.innerHTML = `<div style="color:var(--text3);font-size:12px">🔍 ${escapeHtml(q)}...</div>`;
    repoPanel.style.display = 'none';

    try {
        const r = await apiFetch(`/localai/hf/search?q=${encodeURIComponent(q)}&limit=20`);
        const data = await r.json();

        if (!data.length) {
            results.innerHTML = `<div style="color:var(--text3);font-size:12px">${t('localai.hfNoResults')}</div>`;
            return;
        }

        results.innerHTML = data.map(m => `
            <div class="hf-result-row" onclick="loadHfRepoFiles(${jsArg(m.id)})">
                <div class="hf-result-info">
                    <div class="hf-result-id">${escapeHtml(m.id)}</div>
                    <div class="hf-downloads" data-downloads="${m.downloads || 0}" data-likes="${m.likes || 0}">⬇ ${(m.downloads || 0).toLocaleString()} ${t('localai.hfDownloads')} · ❤ ${m.likes || 0}</div>
                </div>
                <span class="hf-files-link">${t('localai.hfFiles')}</span>
            </div>`).join('');
    } catch {
        results.innerHTML = `<div style="color:var(--red);font-size:12px">${t('localai.hfSearchError')}</div>`;
    }
}

async function loadHfRepoFiles(repo) {
    const panel = document.getElementById('hfRepoFiles');
    const nameEl = document.getElementById('hfRepoName');
    const filesEl = document.getElementById('hfFilesList');

    panel.style.display = 'block';
    nameEl.textContent = repo;
    filesEl.innerHTML = `<div style="color:var(--text3);font-size:12px">${t('localai.hfLoadingFiles')}</div>`;

    try {
        const r = await apiFetch(`/localai/hf/files?repo=${encodeURIComponent(repo)}`);
        const data = await r.json();

        if (!data.files.length) {
            filesEl.innerHTML = `<div style="color:var(--text3);font-size:12px">${t('localai.hfNoFiles')}</div>`;
            return;
        }

        filesEl.innerHTML = data.files.map(f => {
            // The backend stores and tracks downloads by bare file name, without the repo subfolder.
            const baseName = f.fileName.includes('/') ? f.fileName.split('/').pop() : f.fileName;
            const id = baseName.replace(/\./g, '-');
            const isDownloading = !!_localAIDownloadPollers[baseName];
            const sizeStr = f.sizeMb > 0 ? Math.round(f.sizeMb) + ' MB' : '?';
            return `
            <div id="hf-row-${id}" class="hf-file-row">
                <div class="hf-file-row-main">
                    <div class="hf-file-info">
                        <div class="hf-file-name" title="${escapeHtml(f.fileName)}">${escapeHtml(baseName)}</div>
                        <div class="hf-file-size">${sizeStr}</div>
                    </div>
                    <div class="hf-btn-area">
                    ${f.isInstalled
                    ? `<button class="btn-sm btn-accent i18n-btn" data-i18n-key="localai.use" onclick="useLocalAIModel(${jsArg(baseName)})">${t('localai.use')}</button>`
                    : isDownloading
                        ? `<button class="btn-sm btn-danger-outline i18n-btn" data-i18n-key="localai.cancel" onclick="cancelLocalAIDownload(${jsArg(baseName)},${jsArg(repo)},'hf')">${t('localai.cancel')}</button>`
                        : `<button class="btn-sm btn-accent i18n-btn" data-i18n-key="localai.download" onclick="startLocalAIDownload(${jsArg(repo)},${jsArg(f.fileName)},'hf')">${t('localai.download')}</button>`
                }
                    </div>
                </div>
                <div id="hf-prog-${id}" class="dl-progress" style="display:${isDownloading ? 'block' : 'none'}">
                    <div class="dl-progress-track"><div class="dl-bar"></div></div>
                    <div class="dl-text"></div>
                </div>
            </div>`;
        }).join('');
    } catch {
        filesEl.innerHTML = `<div style="color:var(--red);font-size:12px">${t('localai.hfFilesError')}</div>`;
    }
}

function closeHfRepoFiles() {
    document.getElementById('hfRepoFiles').style.display = 'none';
}

let _localAIDownloadPollers = {};

export function openLocalAIModal() {
    document.getElementById('localAIModal').style.display = 'flex';
    refreshLocalAIModal();
}

function closeLocalAIModal() {
    document.getElementById('localAIModal').style.display = 'none';
    Object.values(_localAIDownloadPollers).forEach(clearInterval);
    _localAIDownloadPollers = {};
}

async function refreshLocalAIModal() {
    await Promise.all([loadInstalledModels(), loadRecommendedModels()]);
}

async function loadInstalledModels() {
    const container = document.getElementById('localAIInstalled');
    try {
        const r = await apiFetch(`/localai/models`);
        const data = await r.json();

        const dirEl = document.getElementById('localAIModelsDir');
        if (dirEl && data.modelsDir) dirEl.textContent = `📁 ${data.modelsDir}`;

        if (!data.models.length) {
            container.innerHTML = `<div style="color:var(--text3);font-size:12px">${t('localai.noModels')}</div>`;
            return;
        }

        container.innerHTML = data.models.map(m => {
            const isActive = currentProvider === 'LocalAI' && currentModel === m.fileName;
            return `
            <div class="local-model-row ${isActive ? 'active' : ''}">
                <div class="local-model-info">
                    <div class="local-model-name">${escapeHtml(m.fileName)}</div>
                    <div class="local-model-size">${m.sizeMb} MB</div>
                </div>
                ${isActive
                    ? `<span class="local-model-active-tag">${t('localai.active')}</span>`
                    : `<button class="btn-sm btn-accent" onclick="useLocalAIModel(${jsArg(m.fileName)})">${t('localai.use')}</button>`
                }
                <button class="btn-sm btn-danger-outline" onclick="deleteLocalAIModel(${jsArg(m.fileName)})">🗑</button>
            </div>`;
        }).join('');
    } catch {
        container.innerHTML = `<div style="color:var(--red);font-size:12px">${t('localai.loadingError')}</div>`;
    }
}

async function loadRecommendedModels() {
    const container = document.getElementById('localAIRecommended');
    try {
        const r = await apiFetch(`/localai/recommended`);
        const data = await r.json();

        container.innerHTML = data.map(m => `
            <div id="rec-${m.fileName.replace(/\./g, '-')}" class="local-model-row">
                <div class="local-model-info">
                    <div class="local-model-title">${escapeHtml(m.name)}</div>
                    <div class="local-model-desc">${t(m.description)} — ${m.sizeMb} MB</div>
                    <div id="prog-${m.fileName.replace(/\./g, '-')}" class="dl-progress" style="display:none">
                        <div class="dl-progress-track"><div class="dl-bar"></div></div>
                        <div class="dl-text"></div>
                    </div>
                </div>
                ${m.isInstalled
                ? `<button class="btn-sm btn-accent i18n-btn" data-i18n-key="localai.use" onclick="useLocalAIModel(${jsArg(m.fileName)})">${t('localai.use')}</button>`
                : m.isDownloading
                    ? `<button class="btn-sm btn-danger-outline i18n-btn" data-i18n-key="localai.cancel" onclick="cancelLocalAIDownload(${jsArg(m.fileName)},${jsArg(m.repo)},'recommended')">${t('localai.cancel')}</button>`
                    : `<button class="btn-sm btn-accent i18n-btn" data-i18n-key="localai.download" onclick="startLocalAIDownload(${jsArg(m.repo)},${jsArg(m.fileName)})">${t('localai.download')}</button>`
            }
            </div>`).join('');

        data.filter(m => m.isDownloading).forEach(m => startDownloadPoller(m.fileName));

    } catch {
        container.innerHTML = `<div style="color:var(--red);font-size:12px">${t('localai.listError')}</div>`;
    }
}

async function useLocalAIModel(model) {
    await apiFetch(`/ai/provider`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'LocalAI', model })
    });
    closeLocalAIModal();
    await initProviders();
}

async function startLocalAIDownload(repo, fileName, source = 'recommended') {
    try {
        await apiFetch(`/localai/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ repo, fileName })
        });

        const baseName = fileName.includes('/') ? fileName.split('/').pop() : fileName;
        startDownloadPoller(baseName, source, repo);

        if (source === 'hf') {
            // Reloading the list would make the backend send a HEAD request per file, so only the button is swapped.
            const id = baseName.replace(/\./g, '-');
            const row = document.getElementById(`hf-row-${id}`);
            if (row) {
                row.querySelector('.hf-btn-area').innerHTML =
                    `<button class="btn-sm btn-danger-outline" onclick="cancelLocalAIDownload(${jsArg(baseName)},${jsArg(repo)},'hf')">${t('localai.cancel')}</button>`;
                const progEl = document.getElementById(`hf-prog-${id}`);
                if (progEl) progEl.style.display = 'block';
            }
        } else {
            await loadRecommendedModels();
        }
    } catch { /* ignore */ }
}

async function cancelLocalAIDownload(fileName, repo = null, source = 'recommended') {
    const id = fileName.replace(/\./g, '-');
    const progEl = document.getElementById(`hf-prog-${id}`) || document.getElementById(`prog-${id}`);
    if (progEl) progEl.style.display = 'none';

    const btnArea = document.getElementById(`hf-row-${id}`)?.querySelector('.hf-btn-area');
    if (btnArea) btnArea.innerHTML = `<span style="font-size:10px;color:var(--text3)">${t('localai.cancelled')}</span>`;

    stopDownloadPoller(fileName);
    await apiFetch(`/localai/download/${encodeURIComponent(fileName)}/cancel`, { method: 'POST' });

    await new Promise(r => setTimeout(r, 600));

    if (source === 'hf' && repo) await loadHfRepoFiles(repo);
    else await refreshLocalAIModal();
}

async function deleteLocalAIModel(fileName) {
    if (!confirm(`${t('localai.delete')} ${fileName}?`)) return;
    await apiFetch(`/localai/models/${encodeURIComponent(fileName)}`, { method: 'DELETE' });

    if (currentProvider === 'LocalAI' && currentModel === fileName) {
        setCurrentModel('');
        ['snippetModel', 'modelSelect'].forEach(id => {
            const sel = document.getElementById(id);
            if (sel) sel.innerHTML = `<option value="">${t('localai.noModels')}</option>`;
        });
    }
    await refreshLocalAIModal();
    await loadModelsForProvider('LocalAI', currentModel);
}

async function setLocalAICustomModel() {
    const path = document.getElementById('localAICustomPath').value.trim();
    if (path) await useLocalAIModel(path);
}

function startDownloadPoller(fileName, source = 'recommended', repo = null) {
    if (_localAIDownloadPollers[fileName]) return;
    _localAIDownloadPollers[fileName] = setInterval(
        () => pollDownloadStatus(fileName, source, repo), 1000
    );
}

function stopDownloadPoller(fileName) {
    clearInterval(_localAIDownloadPollers[fileName]);
    delete _localAIDownloadPollers[fileName];
}

async function pollDownloadStatus(fileName, source = 'recommended', repo = null) {
    try {
        const r = await apiFetch(`/localai/download/${encodeURIComponent(fileName)}/status`);
        const data = await r.json();
        const id = fileName.replace(/\./g, '-');

        const progEl = document.getElementById(`prog-${id}`);
        if (progEl) {
            progEl.style.display = 'block';
            progEl.querySelector('.dl-bar').style.width = `${data.progress}%`;
            progEl.querySelector('.dl-text').textContent =
                t('localai.progress', { done: formatBytes(data.downloadedBytes), total: formatBytes(data.totalBytes) });
        }

        const hfProgEl = document.getElementById(`hf-prog-${id}`);
        if (hfProgEl) {
            hfProgEl.style.display = 'block';
            hfProgEl.querySelector('.dl-bar').style.width = `${data.progress}%`;
            hfProgEl.querySelector('.dl-text').textContent =
                `${data.progress}% · ${formatBytes(data.downloadedBytes)} / ${formatBytes(data.totalBytes)}`;
        }

        if (!data.isRunning) {
            stopDownloadPoller(fileName);
            if (data.error) {
                const visibleProgress = hfProgEl || progEl;
                if (visibleProgress) visibleProgress.style.display = 'none';
            }
            if (source === 'hf' && repo) await loadHfRepoFiles(repo);
            else await refreshLocalAIModal();
        }
    } catch { stopDownloadPoller(fileName); }
}

window.searchHuggingFace = searchHuggingFace;
window.loadHfRepoFiles = loadHfRepoFiles;
window.closeHfRepoFiles = closeHfRepoFiles;
window.closeLocalAIModal = closeLocalAIModal;
window.useLocalAIModel = useLocalAIModel;
window.startLocalAIDownload = startLocalAIDownload;
window.cancelLocalAIDownload = cancelLocalAIDownload;
window.deleteLocalAIModel = deleteLocalAIModel;
window.setLocalAICustomModel = setLocalAICustomModel;
