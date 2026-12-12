function AudioEngine() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.5;
    this.backgroundMusic = new Audio("/audio/relax.mp3");
    this.backgroundMusic.loop = true;
    this.backgroundMusic.volume = 0;
    this.backgroundFadeTimer = null;
}

AudioEngine.prototype.init = function () {
    if (!this.ctx) {
        var AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            this.ctx = new AudioContextClass();
        }
    }
    if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
    }
};

AudioEngine.prototype.setMuted = function (isMuted) {
    this.muted = Boolean(isMuted);
};

AudioEngine.prototype.setVolume = function (vol) {
    var clamped = Math.max(0, Math.min(1, vol));
    this.volume = clamped;
};

AudioEngine.prototype.fadeBackgroundMusic = function (targetVolume, duration, pauseWhenDone) {
    var track = this.backgroundMusic;
    if (this.backgroundFadeTimer !== null) {
        window.clearInterval(this.backgroundFadeTimer);
    }

    var startVolume = track.volume;
    var startedAt = Date.now();
    this.backgroundFadeTimer = window.setInterval(function () {
        var progress = Math.min(1, (Date.now() - startedAt) / duration);
        track.volume = startVolume + (targetVolume - startVolume) * progress;

        if (progress === 1) {
            window.clearInterval(this.backgroundFadeTimer);
            this.backgroundFadeTimer = null;
            if (pauseWhenDone) {
                track.pause();
            }
        }
    }.bind(this), 50);
};

AudioEngine.prototype.playBackgroundMusic = function () {
    var playPromise = this.backgroundMusic.play();
    if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(function (error) {
            console.warn("Unable to play background music:", error);
        });
    }
    this.fadeBackgroundMusic(0.35, 2200, false);
};

AudioEngine.prototype.fadeOutBackgroundMusic = function () {
    this.fadeBackgroundMusic(0, 1600, true);
};

AudioEngine.prototype.playTone = function (freq, duration, type, gainScale, endFreq) {
    if (this.muted || this.volume <= 0) {
        return;
    }
    this.init();
    if (!this.ctx) {
        return;
    }

    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    var peakGain = this.volume * (gainScale || 0.25);
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
};

AudioEngine.prototype.playPlace = function () {
    this.playTone(220, 0.08, "triangle", 0.35, 130);
};

AudioEngine.prototype.playReplace = function () {
    this.playTone(150, 0.12, "sawtooth", 0.22, 80);
};

AudioEngine.prototype.playTick = function () {
    this.playTone(660, 0.05, "square", 0.12, 660);
};

AudioEngine.prototype.playFlowStep = function () {
    this.playTone(340, 0.07, "sine", 0.15, 420);
};

AudioEngine.prototype.playCrossBonus = function () {
    this.playTone(523.25, 0.12, "triangle", 0.25, 783.99);
};

AudioEngine.prototype.playWin = function () {
    var self = this;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
        (function (noteFreq, delayMs) {
            setTimeout(function () {
                self.playTone(noteFreq, 0.18, "triangle", 0.28, noteFreq);
            }, delayMs);
        })(notes[i], i * 110);
    }
};

AudioEngine.prototype.playLose = function () {
    this.playTone(200, 0.35, "sawtooth", 0.25, 75);
};