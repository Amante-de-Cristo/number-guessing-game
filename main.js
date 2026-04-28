import confetti from 'canvas-confetti';

/**
 * The Great Number Quest
 * Refined Game Logic - Professional Light Mode
 */

// --- State Management ---
const gameState = {
    currentScreen: 'home',
    difficulty: null,
    targetNumber: 0,
    lives: 0,
    maxLives: 0,
    isMutedMusic: false,
    isMutedSFX: false,
    isPaused: false
};

const levels = {
    easy: { lives: Infinity, label: 'Easy' },
    intermediate: { lives: 10, label: 'Intermediate' },
    hard: { lives: 7, label: 'Hard' },
    boss: { lives: 5, label: 'Boss' }
};

// --- DOM Elements ---
const screens = {
    home: document.getElementById('home-screen'),
    play: document.getElementById('play-screen'),
    settings: document.getElementById('settings-screen'),
    pause: document.getElementById('pause-menu'),
    result: document.getElementById('result-screen')
};

const elements = {
    heartDisplay: document.getElementById('heart-display'),
    guessInput: document.getElementById('guess-input'),
    guessBtn: document.getElementById('guess-btn'),
    feedback: document.getElementById('feedback'),
    resultTitle: document.getElementById('result-title'),
    resultMessage: document.getElementById('result-message'),
    musicToggle: document.getElementById('music-toggle'),
    sfxToggle: document.getElementById('sfx-toggle'),
    inputContainer: document.querySelector('.glass-input-container'),
    skullContainer: document.getElementById('skull-container'),
    resultCard: document.querySelector('.result-card')
};

// --- Audio Controller ---
const audio = {
    musicHome: new Audio('/music_home.mp3'),
    musicPlay: new Audio('/music_play.mp3'),
    sfxClick: new Audio('/sfx_click.mp3'),
    sfxSuccess: new Audio('/sfx_success.mp3'),
    sfxFail: new Audio('/sfx_fail.mp3')
};

audio.musicHome.loop = true;
audio.musicPlay.loop = true;

// Set default volumes
audio.musicHome.volume = 0.3;
audio.musicPlay.volume = 0.3;
audio.sfxSuccess.volume = 1.0;
audio.sfxFail.volume = 1.0;

function playSound(soundKey) {
    if (gameState.isMutedSFX) return;
    const sound = audio[soundKey];
    if (sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
    }
}

async function fadeOutMusic(sound) {
    if (!sound) return;
    let vol = sound.volume;
    const interval = setInterval(() => {
        if (vol > 0.05) {
            vol -= 0.05;
            sound.volume = vol;
        } else {
            sound.volume = 0;
            sound.pause();
            clearInterval(interval);
        }
    }, 50);
}

function restoreMusicVolume() {
    audio.musicHome.volume = 0.3;
    audio.musicPlay.volume = 0.3;
}

function updateMusic() {
    stopAllMusic();
    restoreMusicVolume();
    if (!gameState.isMutedMusic) {
        if (gameState.currentScreen === 'play' && !gameState.isPaused) {
            audio.musicPlay.play().catch(() => {});
        } else if (gameState.currentScreen === 'home') {
            audio.musicHome.play().catch(() => {});
        }
    }
}

function stopAllMusic() {
    Object.keys(audio).forEach(key => {
        if (key.startsWith('music')) audio[key].pause();
    });
}

// --- Game Logic ---

function initGame(levelKey) {
    gameState.difficulty = levelKey;
    gameState.maxLives = levels[levelKey].lives;
    gameState.lives = levels[levelKey].lives;
    gameState.targetNumber = Math.floor(Math.random() * 100) + 1;
    gameState.isPaused = false;
    
    // UI Reset
    elements.guessInput.value = '';
    elements.feedback.textContent = 'Begin your quest!';
    renderHearts();
    switchScreen('play');
}

function renderHearts() {
    elements.heartDisplay.innerHTML = '';
    if (gameState.lives === Infinity) {
        elements.heartDisplay.innerHTML = '<span class="heart">❤️ ∞</span>';
        return;
    }

    for (let i = 0; i < gameState.maxLives; i++) {
        const heart = document.createElement('span');
        heart.className = i < gameState.lives ? 'heart' : 'heart spent';
        heart.textContent = '❤️';
        elements.heartDisplay.appendChild(heart);
    }
}

function handleGuess() {
    const val = elements.guessInput.value.trim();
    if (val === "") return;
    
    const guess = parseInt(val);
    
    if (isNaN(guess) || guess < 1 || guess > 100) {
        elements.feedback.textContent = 'Enter a number (1-100)!';
        triggerShake();
        playSound('sfxFail');
        return;
    }

    if (guess === gameState.targetNumber) {
        victory();
    } else {
        const isLower = guess > gameState.targetNumber;
        elements.feedback.textContent = isLower ? 'Too high! 📉' : 'Too low! 📈';
        decreaseLives();
        if (gameState.lives <= 0 && gameState.difficulty !== 'easy') {
            gameOver();
        } else {
            triggerShake();
            playSound('sfxFail');
        }
    }
    
    elements.guessInput.value = '';
    elements.guessInput.focus();
}

function triggerShake() {
    elements.inputContainer.classList.add('shake');
    setTimeout(() => elements.inputContainer.classList.remove('shake'), 500);
}

function decreaseLives() {
    if (gameState.lives === Infinity) return;
    gameState.lives--;
    renderHearts();
}

function victory() {
    gameState.currentScreen = 'result';
    elements.resultTitle.textContent = 'Quest Complete! 🏆';
    elements.resultMessage.innerHTML = `Magnificent! The hidden number was indeed <span class="glow-text">${gameState.targetNumber}</span>.`;
    
    // UI Effects
    elements.skullContainer.classList.add('hidden');
    elements.resultCard.classList.remove('result-card-victory');
    void elements.resultCard.offsetWidth; // Reflow
    elements.resultCard.classList.add('result-card-victory');
    screens.result.classList.remove('hidden');
    
    // Audio Ducking
    const currentMusic = !audio.musicPlay.paused ? audio.musicPlay : audio.musicHome;
    fadeOutMusic(currentMusic);
    
    playSound('sfxSuccess');
    
    // Confetti
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#48bb78', '#ecc94b', '#ffffff']
    });
}

function gameOver() {
    gameState.currentScreen = 'result';
    elements.resultTitle.textContent = 'Quest Failed 💀';
    elements.resultTitle.classList.add('wobble');
    elements.resultMessage.textContent = `The number remained hidden: it was ${gameState.targetNumber}. Try once more!`;
    
    // UI Effects
    elements.skullContainer.classList.remove('hidden');
    screens.play.classList.add('desaturated');
    screens.result.classList.remove('hidden');
    
    // Audio Ducking
    const currentMusic = !audio.musicPlay.paused ? audio.musicPlay : audio.musicHome;
    fadeOutMusic(currentMusic);
    
    playSound('sfxFail');
}

// --- UI Management ---

function switchScreen(screenKey) {
    gameState.currentScreen = screenKey;
    
    // Reset effects
    screens.play.classList.remove('desaturated');
    elements.resultTitle.classList.remove('wobble');
    
    Object.keys(screens).forEach(key => {
        if (['settings', 'pause', 'result'].includes(key)) return;
        screens[key].classList.toggle('hidden', key != screenKey);
    });
    
    screens.settings.classList.add('hidden');
    screens.pause.classList.add('hidden');
    screens.result.classList.add('hidden');
    
    updateMusic();
}

// --- Event Listeners ---

document.querySelectorAll('.btn-level').forEach(btn => {
    btn.addEventListener('click', () => {
        playSound('sfxClick');
        initGame(btn.dataset.level);
    });
});

elements.guessBtn.addEventListener('click', () => {
    playSound('sfxClick');
    handleGuess();
});

elements.guessInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        playSound('sfxClick');
        handleGuess();
    }
});

document.getElementById('settings-btn-home').addEventListener('click', () => {
    playSound('sfxClick');
    screens.settings.classList.remove('hidden');
});

document.getElementById('settings-btn-play').addEventListener('click', () => {
    playSound('sfxClick');
    screens.settings.classList.remove('hidden');
});

document.getElementById('close-settings-btn').addEventListener('click', () => {
    playSound('sfxClick');
    screens.settings.classList.add('hidden');
});

document.getElementById('pause-btn').addEventListener('click', () => {
    playSound('sfxClick');
    gameState.isPaused = true;
    screens.pause.classList.remove('hidden');
    updateMusic();
});

document.getElementById('resume-btn').addEventListener('click', () => {
    playSound('sfxClick');
    gameState.isPaused = false;
    screens.pause.classList.add('hidden');
    updateMusic();
});

document.getElementById('quit-btn').addEventListener('click', () => {
    playSound('sfxClick');
    switchScreen('home');
});

document.getElementById('play-again-btn').addEventListener('click', () => {
    playSound('sfxClick');
    initGame(gameState.difficulty);
});

document.getElementById('result-home-btn').addEventListener('click', () => {
    playSound('sfxClick');
    switchScreen('home');
});

elements.musicToggle.addEventListener('change', (e) => {
    gameState.isMutedMusic = !e.target.checked;
    localStorage.setItem('isMutedMusic', gameState.isMutedMusic);
    updateMusic();
});

elements.sfxToggle.addEventListener('change', (e) => {
    gameState.isMutedSFX = !e.target.checked;
    localStorage.setItem('isMutedSFX', gameState.isMutedSFX);
});

window.addEventListener('load', () => {
    gameState.isMutedMusic = localStorage.getItem('isMutedMusic') === 'true';
    gameState.isMutedSFX = localStorage.getItem('isMutedSFX') === 'true';
    
    elements.musicToggle.checked = !gameState.isMutedMusic;
    elements.sfxToggle.checked = !gameState.isMutedSFX;
    
    document.addEventListener('click', () => {
        if (gameState.currentScreen === 'home' && audio.musicHome.paused && !gameState.isMutedMusic) {
            audio.musicHome.play().catch(() => {});
        }
    }, { once: true });
});
