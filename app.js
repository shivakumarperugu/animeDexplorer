/**
 * FAZBEAR ACCESS CONTROL ENGINE v2.0 (app.js)
 * Procedural Audio Synthesizer, Persistent Local Database Backend, and Shift Log Registers
 */

// 1. PROCEDURAL SOUND SYNTHESIS ENGINE (Web Audio API)
class SoundManager {
    constructor() {
        this.ctx = null;
        this.masterVolume = null;
        this.humOsc = null;
        this.humGain = null;
        this.staticNoiseNode = null;
        this.staticGainNode = null;
        this.soundEnabled = true;
    }

    init() {
        if (this.ctx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
        this.masterVolume = this.ctx.createGain();
        this.masterVolume.gain.setValueAtTime(0.4, this.ctx.currentTime);
        this.masterVolume.connect(this.ctx.destination);
    }

    toggleSound(enabled) {
        this.soundEnabled = enabled;
        if (this.masterVolume) {
            this.masterVolume.gain.setValueAtTime(enabled ? 0.4 : 0, this.ctx.currentTime);
        }
    }

    // Procedural low drone ambient hum
    startHum() {
        if (!this.soundEnabled || !this.ctx) return;
        try {
            this.humOsc = this.ctx.createOscillator();
            this.humGain = this.ctx.createGain();
            
            this.humOsc.type = 'sawtooth';
            this.humOsc.frequency.setValueAtTime(45, this.ctx.currentTime); // very low hum
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(90, this.ctx.currentTime);

            // Modulator oscillator to make it pulsate
            const modOsc = this.ctx.createOscillator();
            const modGain = this.ctx.createGain();
            modOsc.frequency.setValueAtTime(0.5, this.ctx.currentTime); // slow pulse
            modGain.gain.setValueAtTime(15, this.ctx.currentTime);
            
            modOsc.connect(modGain);
            modGain.connect(this.humOsc.frequency); // modulate main hum pitch
            
            this.humGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
            
            this.humOsc.connect(filter);
            filter.connect(this.humGain);
            this.humGain.connect(this.masterVolume);
            
            modOsc.start();
            this.humOsc.start();
        } catch (e) {
            console.error("Hum start error:", e);
        }
    }

    stopHum() {
        if (this.humOsc) {
            try { this.humOsc.stop(); } catch(e){}
            this.humOsc = null;
        }
    }

    // Procedural static transition noise
    startStatic() {
        if (!this.soundEnabled || !this.ctx) return;
        try {
            const bufferSize = 2 * this.ctx.sampleRate;
            const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            
            this.staticNoiseNode = this.ctx.createBufferSource();
            this.staticNoiseNode.buffer = noiseBuffer;
            this.staticNoiseNode.loop = true;
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(800, this.ctx.currentTime);
            filter.Q.setValueAtTime(1.5, this.ctx.currentTime);
            
            this.staticGainNode = this.ctx.createGain();
            this.staticGainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
            
            this.staticNoiseNode.connect(filter);
            filter.connect(this.staticGainNode);
            this.staticGainNode.connect(this.masterVolume);
            this.staticNoiseNode.start();
        } catch(e) {
            console.error("Static error:", e);
        }
    }

    stopStatic() {
        if (this.staticNoiseNode) {
            try { this.staticNoiseNode.stop(); } catch(e){}
            this.staticNoiseNode = null;
        }
    }

    // High voltage UI click
    playClick() {
        if (!this.soundEnabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2500, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, this.ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(this.masterVolume);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    // Error alert warning buzzer synthesizer for Access Denied!
    playErrorBuzzer() {
        if (!this.soundEnabled || !this.ctx) return;
        
        const playBuzz = (delay) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(120, this.ctx.currentTime + delay);
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(280, this.ctx.currentTime + delay);
            
            gain.gain.setValueAtTime(0.25, this.ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + 0.35);
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterVolume);
            
            osc.start(this.ctx.currentTime + delay);
            osc.stop(this.ctx.currentTime + delay + 0.4);
        };

        playBuzz(0);
        playBuzz(0.2); // double buzz threat
    }
}

const Sound = new SoundManager();

// 2. LOCAL STORAGE PERSISTENT DATABASE BACKEND
class BackendManager {
    constructor() {
        this.dbKey = 'fazbear_employee_accounts';
        this.sessionKey = 'fazbear_active_session';
        this.accounts = this.loadAccounts();
    }

    loadAccounts() {
        const stored = localStorage.getItem(this.dbKey);
        return stored ? JSON.parse(stored) : [];
    }

    saveAccounts() {
        localStorage.setItem(this.dbKey, JSON.stringify(this.accounts));
    }

    // Secure local mock encryption (Base64 encoding)
    encryptPassword(password) {
        return btoa(password); // Simple client-side encoding
    }

    // Create a new employee profile
    registerUser(email, password) {
        const normalizedEmail = email.toLowerCase().trim();
        
        // Validation checks
        if (normalizedEmail.length < 5 || !normalizedEmail.includes('@')) {
            throw new Error("INVALID USER ID FORMAT");
        }
        if (password.length < 4) {
            throw new Error("PASSCODE MUST BE >= 4 CHARACTERS");
        }

        // Email duplicates check
        const exists = this.accounts.some(acc => acc.email === normalizedEmail);
        if (exists) {
            throw new Error("USER ID ALREADY REGISTERED");
        }

        // Generate customized employee data
        const staffId = `AX-1987-${Math.floor(1000 + Math.random() * 9000)}`;
        const clearanceLevel = "LEVEL 4 - NIGHT WATCHMAN";
        const department = "SECURITY & ASSET CONTROL";
        const contractDate = new Date().toISOString().split('T')[0];

        const newAccount = {
            email: normalizedEmail,
            password: this.encryptPassword(password),
            staffId: staffId,
            clearance: clearanceLevel,
            dept: department,
            contractDate: contractDate,
            notes: [
                {
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    text: `CONTRACT SIGNED. SECURITY CREDENTIALS ASSIGNED UNDER ID ${staffId}.`
                }
            ]
        };

        this.accounts.push(newAccount);
        this.saveAccounts();
        this.setSession(normalizedEmail);
        return newAccount;
    }

    // Sign in an existing employee
    loginUser(email, password) {
        const normalizedEmail = email.toLowerCase().trim();
        
        const account = this.accounts.find(acc => acc.email === normalizedEmail);
        if (!account) {
            throw new Error("USER ID NOT RECOGNIZED");
        }

        const encrypted = this.encryptPassword(password);
        if (account.password !== encrypted) {
            throw new Error("INVALID AUTHORIZATION PASSCODE");
        }

        this.setSession(normalizedEmail);
        return account;
    }

    // Get currently logged-in account details
    getActiveSessionAccount() {
        const activeEmail = localStorage.getItem(this.sessionKey);
        if (!activeEmail) return null;
        return this.accounts.find(acc => acc.email === activeEmail) || null;
    }

    setSession(email) {
        localStorage.setItem(this.sessionKey, email);
    }

    clearSession() {
        localStorage.removeItem(this.sessionKey);
    }

    // Save a custom shift note persistently
    saveEmployeeNote(email, noteText) {
        const account = this.accounts.find(acc => acc.email === email);
        if (!account) return;

        const newNote = {
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            text: noteText.toUpperCase().trim()
        };

        account.notes.push(newNote);
        this.saveAccounts();
        return newNote;
    }
}

const Backend = new BackendManager();

// 3. TELEMETRY DISPLAY & MAIN INTERFACE CONTROLLER
document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements handles
    const soundToggle = document.getElementById('sound-toggle');
    const continueBtn = document.getElementById('continue-btn');
    const landingScreen = document.getElementById('landing-screen');
    const staticOverlay = document.getElementById('static-overlay');
    const staticCanvas = document.getElementById('static-canvas');
    
    // Auth elements
    const loginScreen = document.getElementById('login-screen');
    const authForm = document.getElementById('auth-form');
    const authEmail = document.getElementById('auth-email');
    const authPassword = document.getElementById('auth-password');
    const authSubmitBtn = document.getElementById('auth-submit-btn');
    const btnSubmitText = document.getElementById('btn-submit-text');
    const authModeToggleBtn = document.getElementById('auth-mode-toggle-btn');
    const authModeToggleText = document.getElementById('auth-mode-toggle-text');
    const loginTitleText = document.getElementById('login-title-text');
    const loginSubText = document.getElementById('login-sub-text');
    const accessAlert = document.getElementById('access-alert');
    const alertMessage = document.getElementById('alert-message');

    // Dashboard elements
    const dashboardScreen = document.getElementById('dashboard-screen');
    const logoutBtn = document.getElementById('logout-btn');
    const telemetryTime = document.getElementById('telemetry-time');
    
    // Badge elements
    const badgeEmail = document.getElementById('badge-email');
    const badgeStaffId = document.getElementById('badge-staff-id');
    const badgeClearance = document.getElementById('badge-clearance');
    const badgeDept = document.getElementById('badge-dept');
    const badgeContractDate = document.getElementById('badge-contract-date');

    // Logs Console elements
    const notesLogHistory = document.getElementById('notes-log-history');
    const noteForm = document.getElementById('note-form');
    const noteInput = document.getElementById('note-input');

    // Application State
    let soundEnabled = true;
    let authMode = "login"; // login | register
    let isTransitioning = false;

    // Resizing TV Static noise canvas
    const staticCtx = staticCanvas.getContext('2d');
    function resizeStaticCanvas() {
        staticCanvas.width = window.innerWidth / 4;
        staticCanvas.height = window.innerHeight / 4;
    }
    window.addEventListener('resize', resizeStaticCanvas);
    resizeStaticCanvas();

    let staticAnimFrame = null;
    function renderStaticNoise() {
        const width = staticCanvas.width;
        const height = staticCanvas.height;
        const imgData = staticCtx.createImageData(width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const val = Math.random() * 255;
            data[i] = val;
            data[i+1] = val;
            data[i+2] = val;
            data[i+3] = 255;
        }
        staticCtx.putImageData(imgData, 0, 0);
        staticAnimFrame = requestAnimationFrame(renderStaticNoise);
    }

    // Audio setup Opt-in slider change listener
    soundToggle.addEventListener('change', (e) => {
        soundEnabled = e.target.checked;
        Sound.toggleSound(soundEnabled);
    });

    // 4. AUTO-LOGIN INITIALIZATION CHECK
    // "everytime the user comes the created account ha to open"
    const activeAccount = Backend.getActiveSessionAccount();
    if (activeAccount) {
        // Auto-login detected! Bypass splash & login screen immediately!
        dashboardScreen.classList.remove('hidden');
        dashboardScreen.classList.add('active');
        landingScreen.classList.remove('active');
        landingScreen.classList.add('hidden');
        
        // Boot Sound hum directly
        Sound.init();
        Sound.toggleSound(soundEnabled);
        Sound.startHum();
        
        // Render their badge and historic log lists
        loadEmployeeDashboard(activeAccount);
    }

    // 5. SPLASH SCREEN TO LOGIN TRANSITION
    continueBtn.addEventListener('click', () => {
        if (isTransitioning) return;
        isTransitioning = true;

        Sound.init();
        Sound.toggleSound(soundEnabled);
        Sound.playClick();
        
        // Start transition canvas
        staticOverlay.classList.remove('hidden');
        renderStaticNoise();
        Sound.startStatic();

        setTimeout(() => {
            staticOverlay.classList.add('hidden');
            cancelAnimationFrame(staticAnimFrame);
            Sound.stopStatic();

            landingScreen.classList.remove('active');
            landingScreen.classList.add('hidden');
            
            loginScreen.classList.remove('hidden');
            
            isTransitioning = false;
        }, 1000);
    });

    // 6. TOGGLE BETWEEN LOGIN & CREATE NEW ACCOUNT MODE
    authModeToggleBtn.addEventListener('click', () => {
        Sound.playClick();
        accessAlert.classList.add('hidden');
        authForm.reset();

        if (authMode === "login") {
            authMode = "register";
            loginTitleText.textContent = "REGISTER NEW CONTRACT";
            loginSubText.textContent = "ESTABLISH SECURITY EMPLOYEE ACCOUNT";
            btnSubmitText.textContent = "CREATE ACCOUNT";
            authModeToggleText.textContent = "Already have a secure employee account?";
            authModeToggleBtn.textContent = "SIGN IN TO PORTAL";
        } else {
            authMode = "login";
            loginTitleText.textContent = "SECURE TERMINAL GATEWAY";
            loginSubText.textContent = "IDENTIFICATION CREDENTIALS REQUIRED";
            btnSubmitText.textContent = "AUTHORIZE ACCESS";
            authModeToggleText.textContent = "Don't have a secure employee account?";
            authModeToggleBtn.textContent = "CREATE NEW ACCOUNT";
        }
    });

    // 7. SUBMIT LOGIN / REGISTRATION DETAILS
    authForm.addEventListener('submit', () => {
        const email = authEmail.value;
        const password = authPassword.value;
        
        accessAlert.classList.add('hidden');
        
        try {
            let account;
            if (authMode === "register") {
                // Register user in persistent localStorage database
                account = Backend.registerUser(email, password);
            } else {
                // Validate credentials in database
                account = Backend.loginUser(email, password);
            }

            // SUCCESS! Transition to clearance dashboard
            isTransitioning = true;
            Sound.playClick();
            staticOverlay.classList.remove('hidden');
            renderStaticNoise();
            Sound.startStatic();

            setTimeout(() => {
                staticOverlay.classList.add('hidden');
                cancelAnimationFrame(staticAnimFrame);
                Sound.stopStatic();
                Sound.startHum();

                loginScreen.classList.add('hidden');
                
                dashboardScreen.classList.remove('hidden');
                void dashboardScreen.offsetWidth;
                dashboardScreen.classList.add('active');

                loadEmployeeDashboard(account);
                isTransitioning = false;
            }, 1200);

        } catch (error) {
            // AUTH FAILURE! Trigger warning sounds and alert box
            Sound.playErrorBuzzer();
            alertMessage.textContent = `ALERT: ${error.message}`;
            accessAlert.classList.remove('hidden');
        }
    });

    // 8. RENDER EMPLOYEE DATA & NOTES LOG LISTS
    function loadEmployeeDashboard(account) {
        // Render Profile Badge details
        badgeEmail.textContent = account.email.toUpperCase();
        badgeStaffId.textContent = account.staffId;
        badgeClearance.textContent = account.clearance;
        badgeDept.textContent = account.dept;
        badgeContractDate.textContent = account.contractDate;

        // Reset and Render Shift incident reports history
        notesLogHistory.innerHTML = "";
        
        // Add default system entry
        const sysEntry = document.createElement('div');
        sysEntry.className = "log-entry static-log";
        sysEntry.innerHTML = `
            <span class="log-timestamp">[12:00 AM]</span>
            <p class="log-text">SYSTEM INITIALIZED. WELCOME BACK TO YOUR CONTRACT PORTAL.</p>
        `;
        notesLogHistory.appendChild(sysEntry);

        // Render user saved logs
        if (account.notes && account.notes.length > 0) {
            account.notes.forEach(note => {
                const entry = document.createElement('div');
                entry.className = "log-entry";
                entry.innerHTML = `
                    <span class="log-timestamp">[${note.timestamp}]</span>
                    <p class="log-text">${note.text}</p>
                `;
                notesLogHistory.appendChild(entry);
            });
        }
        
        scrollNotesConsoleToBottom();
    }

    function scrollNotesConsoleToBottom() {
        notesLogHistory.scrollTop = notesLogHistory.scrollHeight;
    }

    // 9. SAVE PERSISTENT INCIDENT SHIFT NOTE
    noteForm.addEventListener('submit', () => {
        const noteText = noteInput.value;
        if (!noteText.trim()) return;

        const email = Backend.getActiveSessionAccount().email;
        const newNote = Backend.saveEmployeeNote(email, noteText);

        if (newNote) {
            Sound.playClick();
            
            // Append note to list with clean slide-up animation
            const entry = document.createElement('div');
            entry.className = "log-entry";
            entry.innerHTML = `
                <span class="log-timestamp">[${newNote.timestamp}]</span>
                <p class="log-text">${newNote.text}</p>
            `;
            notesLogHistory.appendChild(entry);
            
            noteForm.reset();
            scrollNotesConsoleToBottom();
        }
    });

    // 10. SECURE SIGN OUT PROCESS
    logoutBtn.addEventListener('click', () => {
        if (isTransitioning) return;
        isTransitioning = true;

        Sound.playClick();
        staticOverlay.classList.remove('hidden');
        renderStaticNoise();
        Sound.startStatic();

        setTimeout(() => {
            staticOverlay.classList.add('hidden');
            cancelAnimationFrame(staticAnimFrame);
            Sound.stopStatic();
            Sound.stopHum();

            // Clear session cookies/tokens
            Backend.clearSession();
            authForm.reset();

            // Swap view
            dashboardScreen.classList.remove('active');
            dashboardScreen.classList.add('hidden');
            
            landingScreen.classList.remove('hidden');
            void landingScreen.offsetWidth;
            landingScreen.classList.add('active');

            isTransitioning = false;
        }, 1000);
    });

    // Continuous clock telemetry time loop (pure retro clock aesthetic)
    setInterval(() => {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        telemetryTime.textContent = timeStr;
    }, 1000);
});
