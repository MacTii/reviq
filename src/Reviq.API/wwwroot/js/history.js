import { apiFetch } from './api.js';
import { t, _lang, filesWord } from './i18n.js';
import { escapeHtml, scoreColor } from './utils.js';
import { renderResultsInto } from './results.js';

export async function loadHistory() {
    const container = document.getElementById('historyList');
    container.innerHTML = `<div class="history-loading">${t('history.loading')}</div>`;

    try {
        const res = await apiFetch(`/history`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (!data.length) {
            container.innerHTML = `<div class="history-empty">${t('history.empty')}</div>`;
            return;
        }

        container.innerHTML = data.map(item => {
            const date = new Date(item.createdAt).toLocaleString(_lang === 'pl' ? 'pl-PL' : 'en-GB');
            const score = item.overallScore;
            const srcIcon = item.source === 'repo' ? '📁' : '📄';
            const badges = [
                item.critical > 0 ? `<span class="badge critical">⚠ ${item.critical}</span>` : '',
                item.warnings > 0 ? `<span class="badge warning">! ${item.warnings}</span>` : '',
                item.info > 0 ? `<span class="badge info">i ${item.info}</span>` : '',
            ].join('');
            const filesLabel = `${item.fileCount} ${filesWord(item.fileCount)}`;

            return `
            <div class="history-entry" id="hentry-${item.reviewId}">
                <div class="history-item" onclick="toggleHistoryItem('${item.reviewId}')">
                    <div class="history-item-left">
                        <span class="history-source">${srcIcon}</span>
                        <div class="history-meta">
                            <div class="history-label">${escapeHtml(item.label || item.reviewId)}</div>
                            <div class="history-date">${date} &middot; ${filesLabel}</div>
                        </div>
                    </div>
                    <div class="history-item-right">
                        <div class="history-badges">${badges}</div>
                        <div class="history-score" style="color:${scoreColor(score)}">${score}/100</div>
                        <span class="history-chevron" id="hchev-${item.reviewId}">▶</span>
                    </div>
                </div>
                <div class="history-detail" id="hdetail-${item.reviewId}" style="display:none">
                    <div class="history-detail-loading">${t('history.loadingDetail')}</div>
                </div>
            </div>`;
        }).join('');
    } catch {
        container.innerHTML = `<div class="history-empty" style="color:var(--red)">${t('history.errorLoad')}</div>`;
    }
}

async function toggleHistoryItem(id) {
    const detail = document.getElementById(`hdetail-${id}`);
    const chev = document.getElementById(`hchev-${id}`);
    const open = detail.style.display !== 'none';

    if (open) {
        detail.style.display = 'none';
        chev.textContent = '▶';
        return;
    }

    detail.style.display = '';
    chev.textContent = '▼';

    if (detail.dataset.loaded) return;

    try {
        const res = await apiFetch(`/history/${id}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        detail.innerHTML = '';
        renderResultsInto(data, detail);
        detail.dataset.loaded = '1';
    } catch {
        detail.innerHTML = `<div class="history-empty" style="color:var(--red)">${t('history.errorDetail')}</div>`;
    }
}

window.loadHistory = loadHistory;
window.toggleHistoryItem = toggleHistoryItem;
