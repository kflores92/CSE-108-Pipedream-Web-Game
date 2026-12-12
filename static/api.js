var BackendAPI = {
    enabled: true,
    SETTINGS_KEY: "pipe_dream_settings_v1",

    sendRequest: function (method, url, payload, onSuccess, onError) {
        if (!this.enabled) {
            if (typeof onSuccess === "function") {
                onSuccess({ status: "offline_stub" });
            }
            return;
        }

        var xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.setRequestHeader("Content-Type", "application/json");

        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
                if (xhr.status >= 200 && xhr.status < 300) {
                    var parsed = null;
                    try {
                        parsed = JSON.parse(xhr.responseText);
                    } catch (e) {
                        parsed = { raw: xhr.responseText };
                    }
                    if (typeof onSuccess === "function") {
                        onSuccess(parsed);
                    }
                } else {
                    if (typeof onError === "function") {
                        onError(xhr.status, xhr.responseText);
                    }
                }
            }
        };

        if (payload !== null && payload !== undefined) {
            xhr.send(JSON.stringify(payload));
        } else {
            xhr.send();
        }
    },

    logLevelResult: function (resultObj, callback) {
        this.sendRequest("POST", "/api/log_result", resultObj, callback, function (status) {
            console.warn("Log result failed with HTTP status:", status);
        });
    },

    saveSettings: function (settings) {
        try {
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
        } catch (e) {
            console.warn("Unable to persist settings to localStorage.");
        }
    },

    loadSettings: function () {
        var defaults = {
            muted: false,
            musicEnabled: true,
            showPreview: true
        };
        try {
            var raw = localStorage.getItem(this.SETTINGS_KEY);
            if (!raw) {
                return defaults;
            }
            var saved = JSON.parse(raw);
            return {
                muted: typeof saved.muted === "boolean" ? saved.muted : defaults.muted,
                musicEnabled: typeof saved.musicEnabled === "boolean" ? saved.musicEnabled : defaults.musicEnabled,
                showPreview: typeof saved.showPreview === "boolean" ? saved.showPreview : defaults.showPreview
            };
        } catch (e) {
            return defaults;
        }
    }
};