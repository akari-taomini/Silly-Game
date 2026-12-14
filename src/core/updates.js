function notify(message, title = '') {
    try {
        if (typeof window.toastr !== 'undefined') {
            if (title) window.toastr.info(message, title);
            else window.toastr.info(message);
            return;
        }
    } catch {
        /* ignore */
    }
    console.info('[Silly Game]', title ? `${title}: ${message}` : message);
}

function updateButtonText(text, spinning = false) {
    const settings = getExtensionSettings();
    document.querySelectorAll('[data-stgc-update-button]').forEach((button) => {
        button.disabled = spinning;
        button.classList.toggle('has-update', !spinning && settings?.updateAvailable === true);
        button.title =
            !spinning && settings?.updateAvailable === true
                ? '发现新版本，点击更新 Silly Game'
                : '检查 Silly Game 更新';
        button.innerHTML = spinning
            ? '<i class=\"fa-solid fa-spinner fa-spin\" aria-hidden=\"true\"></i><span>检查中…</span>'
            : settings?.updateAvailable === true
              ? '<i class=\"fa-solid fa-cloud-arrow-down\" aria-hidden=\"true\"></i><span>更新 Silly Game</span>'
              : `<i class=\"fa-solid fa-cloud-arrow-down\" aria-hidden=\"true\"></i><span>${text}</span>`;
    });
}

async function updateSillyGame() {
    if (updateCheckPromise) return updateCheckPromise;

    updateCheckPromise = (async () => {
        const settings = getExtensionSettings();
        if (!settings) return { updated: false, available: false };

        try {
            const scope = await discoverInstallScope();
            if (!scope) {
                notify('当前安装方式没有可用的 Git 更新源，请通过 Git 仓库安装 Silly Game。', 'Silly Game');
                return { updated: false, available: false, unmanaged: true };
            }

            updateButtonText('更新中…', true);
            const headers = await getSTRequestHeaders();
            const response = await window.fetch('/api/extensions/update', {
                method: 'POST',
                headers,
                body: JSON.stringify({ extensionName: scope.extensionName, global: !!scope.global }),
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || `${response.status} ${response.statusText}`);
            }

            const result = await response.json().catch(() => ({}));
            settings.updateAvailable = false;
            saveExtensionSettings();
            updateButtonText('检查更新');
            notify('Silly Game 已更新完成，正在重新加载酒馆。', 'Silly Game');

            window.setTimeout(() => window.location.reload(), 700);
            return { updated: true, available: false, result };
        } catch (error) {
            console.error('[Silly Game] update failed:', error);
            settings.updateAvailable = true;
            saveExtensionSettings();
            updateButtonText('有新版本');
            notify(`更新失败：${error?.message || error}`, 'Silly Game');
            return { updated: false, available: true, error };
        } finally {
            updateCheckPromise = null;
        }
    })();

    return updateCheckPromise;
}

function handleUpdateButtonClick() {
    const settings = getExtensionSettings();
    if (settings?.updateAvailable) {
        const confirmed = window.confirm('检测到 Silly Game 新版本。现在更新并重新加载酒馆吗？');
        if (!confirmed) return;
        void updateSillyGame();
        return;
    }
    void checkForSillyGameUpdate({ startup: false });
}

function getLoadedExtensionFolder() {
    // SillyTavern loads third-party extensions from /third-party/<folder>/index.js.
    // Use the real loaded folder when possible instead of assuming the GitHub
    // repository is named st-game-center.
    const match = LOADED_SCRIPT_URL.match(/\/third-party\/([^/]+)\/index\.js(?:[?#].*)?$/i);
    return match ? decodeURIComponent(match[1]) : null;
}

async function discoverInstallScope() {
    await waitForNativeHost();
    const headers = await getSTRequestHeaders();
    const response = await window.fetch('/api/extensions/discover', {
        method: 'GET',
        headers,
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `${response.status} ${response.statusText}`);
    }

    const extensions = await response.json();
    if (!Array.isArray(extensions)) return null;

    const loadedFolder = getLoadedExtensionFolder();
    const candidates = [loadedFolder, DEFAULT_EXTENSION_FOLDER, 'Silly-Game', 'Silly Game'].filter(Boolean).map(String);

    let found = null;
    for (const folder of candidates) {
        found = extensions.find((extension) => extension?.name === `third-party/${folder}`);
        if (found) break;
    }

    if (!found) {
        // Fallback for a GitHub repo whose folder name differs from the usual one.
        found = extensions.find((extension) => {
            const name = String(extension?.name || '').toLowerCase();
            return name.startsWith('third-party/') && /silly[-_ ]?game/.test(name);
        });
    }

    if (!found) return null;

    const folder = String(found.name).replace(/^third-party\//, '');
    if (!folder) return null;
    if (found.type === 'local') return { global: false, type: 'local', extensionName: folder };
    if (found.type === 'global') return { global: true, type: 'global', extensionName: folder };
    return null;
}

async function getRemoteExtensionVersion(scope) {
    const headers = await getSTRequestHeaders();
    const response = await window.fetch('/api/extensions/version', {
        method: 'POST',
        headers,
        body: JSON.stringify({ extensionName: scope.extensionName, global: !!scope.global }),
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `${response.status} ${response.statusText}`);
    }
    return response.json();
}

async function checkForSillyGameUpdate({ startup = false } = {}) {
    if (updateCheckPromise) return updateCheckPromise;

    updateCheckPromise = (async () => {
        const settings = getExtensionSettings();
        if (!settings) return { skipped: true, updated: false, available: false };
        if (startup && settings.checkOnStartup === false) {
            return { skipped: true, updated: false, available: !!settings.updateAvailable };
        }

        settings.lastUpdateCheck = Date.now();
        saveExtensionSettings();
        updateButtonText('检查更新', true);

        try {
            const scope = await discoverInstallScope();
            if (!scope) {
                updateButtonText('检查更新');
                if (!startup) notify('未找到可管理的安装目录，请覆盖安装更新包。', 'Silly Game');
                return { skipped: false, updated: false, available: false, unmanaged: true };
            }

            const version = await getRemoteExtensionVersion(scope);
            const available = version?.isUpToDate === false;
            settings.updateAvailable = available;
            saveExtensionSettings();
            updateButtonText(available ? '有新版本' : '已是最新');

            if (available) {
                const remoteCommit = version?.currentCommitHash
                    ? String(version.currentCommitHash).slice(0, 7)
                    : '新版本';
                notify(`发现 Silly Game 新版本（${remoteCommit}），请到酒馆扩展列表更新。`, 'Silly Game');
            }
            return { skipped: false, updated: false, available, version };
        } catch (error) {
            console.error('[Silly Game] update check failed:', error);
            updateButtonText(settings.updateAvailable ? '有新版本' : '检查更新');
            console.warn('[Silly Game] 更新检查失败：', error?.message || error);
            if (!startup)
                notify('无法检查更新。若为 ZIP 安装，请覆盖更新；Git 安装可到酒馆扩展管理中更新。', 'Silly Game');
            return { skipped: false, updated: false, available: !!settings.updateAvailable, error };
        }
    })().finally(() => {
        updateCheckPromise = null;
    });

    return updateCheckPromise;
}

function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'html') node.innerHTML = value;
        else node.setAttribute(key, value);
    }
    for (const child of children) node.append(child);
    return node;
}
