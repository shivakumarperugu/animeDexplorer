/**
 * FAZBEAR SYSTEM CONTROL PANEL (app.js)
 * Procedural Audio Synthesizer, Real-Time Blueprints, and Animatronics AI Game Engine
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

    //Procedural low drone ambient hum
    startHum() {
        if (!this.soundEnabled || !this.ctx) return;
        try {
            this.humOsc = this.ctx.createOscillator();
            this.humGain = this.ctx.createGain();
            
            this.humOsc.type = 'sawtooth';
            this.humOsc.frequency.setValueAtTime(45, this.ctx.currentTime); // very low hum
            
            // Filter to make it dark and muffled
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

    //Procedural CCTV glitch camera static noise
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

    //Synthesized security door sliding slam & deep metallic thud
    playDoor() {
        if (!this.soundEnabled || !this.ctx) return;
        
        // Osc 1: door slide high pitched friction
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.3);
        
        // Osc 2: deep metallic sub-thud
        const oscThud = this.ctx.createOscillator();
        const gainThud = this.ctx.createGain();
        oscThud.type = 'sine';
        oscThud.frequency.setValueAtTime(80, this.ctx.currentTime);
        oscThud.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.4);

        gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

        gainThud.gain.setValueAtTime(0.4, this.ctx.currentTime + 0.2);
        gainThud.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.55);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        oscThud.connect(gainThud);
        gainThud.connect(this.masterVolume);

        osc.start();
        oscThud.start();
        osc.stop(this.ctx.currentTime + 0.4);
        oscThud.stop(this.ctx.currentTime + 0.6);
    }

    //Electric light toggle check
    playLight() {
        if (!this.soundEnabled || !this.ctx) return;
        
        // High voltage electric light bulb click
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2500, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, this.ctx.currentTime + 0.05);

        // Subtly buzz hum while light is on
        const hum = this.ctx.createOscillator();
        const humGain = this.ctx.createGain();
        hum.type = 'triangle';
        hum.frequency.setValueAtTime(120, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(this.masterVolume);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    //Phone Guy telephone ringing static hum
    playPhoneStatic() {
        if (!this.soundEnabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, this.ctx.currentTime);
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.03, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterVolume);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.85);
    }

    //High-voltage layered procedural jumpscare scream sound
    playJumpscare() {
        if (!this.soundEnabled || !this.ctx) return;
        try {
            // Layer 1: High frequency square wave screech
            const osc1 = this.ctx.createOscillator();
            const gain1 = this.ctx.createGain();
            osc1.type = 'square';
            osc1.frequency.setValueAtTime(280, this.ctx.currentTime);
            osc1.frequency.linearRampToValueAtTime(650, this.ctx.currentTime + 0.25);
            osc1.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 1.2);
            gain1.gain.setValueAtTime(0.35, this.ctx.currentTime);
            gain1.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.5);

            // Layer 2: Detuned square wave for raspy growl
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(140, this.ctx.currentTime);
            osc2.frequency.linearRampToValueAtTime(300, this.ctx.currentTime + 0.3);
            osc2.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 1.5);
            gain2.gain.setValueAtTime(0.3, this.ctx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.6);

            // Layer 3: High-pass filtered aggressive noise burst
            const bufferSize = this.ctx.sampleRate * 1.8;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for(let i=0; i<bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(400, this.ctx.currentTime);
            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.4);

            osc1.connect(gain1);
            gain1.connect(this.masterVolume);
            
            osc2.connect(gain2);
            gain2.connect(this.masterVolume);

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.masterVolume);

            osc1.start();
            osc2.start();
            noise.start();

            osc1.stop(this.ctx.currentTime + 1.8);
            osc2.stop(this.ctx.currentTime + 1.8);
            noise.stop(this.ctx.currentTime + 1.8);
        } catch(e) {
            console.error("Jumpscare sound synthesis error:", e);
        }
    }

    //Freddy's procedural chime music box (Toreador March)
    playMusicBox(callback) {
        if (!this.soundEnabled || !this.ctx) return;
        const notes = [
            { f: 392, d: 0.3 }, // G4
            { f: 330, d: 0.3 }, // E4
            { f: 392, d: 0.3 }, // G4
            { f: 523, d: 0.6 }, // C5
            { f: 494, d: 0.3 }, // B4
            { f: 440, d: 0.3 }, // A4
            { f: 392, d: 0.6 }, // G4
            { f: 349, d: 0.3 }, // F4
            { f: 392, d: 0.3 }, // G4
            { f: 349, d: 0.3 }, // F4
            { f: 294, d: 0.6 }  // D4
        ];
        
        let time = this.ctx.currentTime;
        notes.forEach((n, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(n.f, time);
            
            gain.gain.setValueAtTime(0.18, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + n.d - 0.02);
            
            osc.connect(gain);
            gain.connect(this.masterVolume);
            osc.start(time);
            osc.stop(time + n.d);
            time += n.d;
        });

        setTimeout(callback, notes.reduce((acc, curr) => acc + curr.d * 1000, 0));
    }

    //6 AM Victory Synthesized tubular bell chimes
    playVictoryChime() {
        if (!this.soundEnabled || !this.ctx) return;
        const playBell = (freq, delay) => {
            const osc = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
            
            // detuned harmonic oscillator
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 1.5, this.ctx.currentTime + delay);
            
            gain.gain.setValueAtTime(0, this.ctx.currentTime + delay);
            gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + delay + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + 2.5);
            
            osc.connect(gain);
            osc2.connect(gain);
            gain.connect(this.masterVolume);
            
            osc.start(this.ctx.currentTime + delay);
            osc2.start(this.ctx.currentTime + delay);
            
            osc.stop(this.ctx.currentTime + delay + 2.8);
            osc2.stop(this.ctx.currentTime + delay + 2.8);
        };

        // play classic clock bell chimes
        playBell(180, 0);      // Low chime 1
        playBell(220, 0.8);    // Mid chime 2
        playBell(150, 1.6);    // Deeper chime 3
        playBell(110, 2.4);    // Deep low final toll
    }
}

const Sound = new SoundManager();

// 2. DETAILED ANIMATRONICS DATABASE LORE CONTROLLER
const AnimatronicData = {
    freddy: {
        name: "FREDDY FAZBEAR",
        serial: "MODEL AX-01 (CLASSIC mascot)",
        danger: 80,
        activity: 70,
        speed: 50,
        night: "Night 3+",
        jumpscare: "Dark Hallway Stalk & Ambush",
        bio: "The chief entertainer of Freddy Fazbear's Pizza, singing lead vocals during daylight hours. At night, he hunts stealthily, lurking in complete darkness. He travels through the shadows, and is only visible in camera feeds as a pair of glowing red eyeballs. In survival environments, he will slip into the security office and trigger a sudden blackout jumpscare if doors are kept open too long.",
        voiceLine: "Welcome to Fazbear Pizza... I see you have chosen to remain... after closing hours. It is time for you to become part of our permanent band..."
    },
    bonnie: {
        name: "BONNIE THE BUNNY",
        serial: "MODEL AX-02 (LEFT STAGE BASSIST)",
        danger: 75,
        activity: 85,
        speed: 70,
        night: "Night 1+",
        jumpscare: "Doorway Lunge & Screen static",
        bio: "The guitar player of the animatronic crew. He is the most active wanderer, typically leaving the stage first. He operates exclusively on the left side of the restaurant (CAM 5, CAM 2A, and the left doorway). If Bonnie arrives in the left office blind spot, you must immediately slide down the left metal door to avoid being jammed and jumpscared.",
        voiceLine: "Do you hear the bass thumping in the corridor? That is the sound of your clock ticking down... The curtains are drawing... let us play a final melody."
    },
    chica: {
        name: "CHICA THE CHICKEN",
        serial: "MODEL AX-03 (BACKUP VOCALIST)",
        danger: 65,
        activity: 80,
        speed: 45,
        night: "Night 1+",
        jumpscare: "Sudden Right Window Strike",
        bio: "The backup singer and food-loving mascot of the diner. She navigates the right hallway corridors, dining areas, and the kitchen. You can often hear her clanking pots and pans in the kitchen (CAM 3). She will wait in the right blind spot outside the office window. If Chica reaches your blindspot and you don't seal the right door, she will trigger a jumpscare.",
        voiceLine: "Let's Eat!... Are you hungry for pizza, or are you ready... to be stuffed inside the furnace? Join me in the kitchen..."
    },
    foxy: {
        name: "FOXY THE PIRATE",
        serial: "MODEL AX-04 (PIRATE COVE OUTCAST)",
        danger: 95,
        activity: 90,
        speed: 100,
        night: "Night 2+",
        jumpscare: "Door Corridor Dash",
        bio: "A damaged, decommissioned pirate fox kept behind the curtains in Pirate Cove. Unlike the others, Foxy dislikes being monitored. If he is left unmonitored on camera, he will quickly emerge from his curtains and sprint down the left corridor at blinding speed. If Foxy runs, the player has less than 2 seconds to close the left door, or else he crashes in!",
        voiceLine: "Yaargh! You didn't check on old Foxy enough, did ye? Now you're walking the plank straight into the jaw of the Pirate Cove! Prepare to meet Davy Jones!"
    },
    golden_freddy: {
        name: "GOLDEN FREDDY",
        serial: "MODEL AX-00 (SECRET SPECIMEN)",
        danger: 100,
        activity: 30,
        speed: 95,
        night: "Night 5 (Classified)",
        jumpscare: "Reality Glitch Hallucination",
        bio: "A mysterious, ghostly yellow version of Freddy Fazbear that exists as a spiritual glitch. He can materialize directly inside the security office, ignoring closed doors completely. To survive a Golden Freddy manifestation, you must quickly pull up the security tablet monitor to break the visual connection, or he will crash the entire game!",
        voiceLine: "IT IS ME. YOU CANNOT HIDE BEHIND THE IRON DOORS. I AM THE ORIGINAL COLD STEEL ENDOSKELETON. IT IS ME..."
    },
    mangle: {
        name: "THE MANGLE",
        serial: "MODEL AX-05 (TOY RE-ASSEMBLY)",
        danger: 85,
        activity: 85,
        speed: 80,
        night: "Night 2+",
        jumpscare: "Ceiling Swoop & Audio Static screech",
        bio: "A toy animatronic fox designed to be a 'take-apart and put-back-together' puzzle, resulting in a terrifying tangled mess of limbs, gears, and endoskeleton heads. Mangle crawls along the walls and ceilings, broadcasting a load, distorted radio static feedback hum wherever she goes. She enters through the right side.",
        voiceLine: "Hear the static? That is my radio dispatch... calling all units to the office. We found a spare endoskeleton without its metal shell..."
    }
};

// 3. RETRO SVG BLUEPRINT SCHEMATIC RENDERER
function renderSVGBlueprint(modelId) {
    const blueprints = {
        freddy: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <!-- Center grid line -->
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5" />
                <line x1="5" y1="50" x2="95" y2="50" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5" />
                
                <!-- Freddy Head Outer Outline -->
                <circle cx="50" cy="40" r="22" fill="none" stroke-width="1.5"/>
                <!-- Bear Ears -->
                <path d="M 32 24 C 28 24, 26 30, 30 32 C 34 34, 34 26, 32 24 Z" fill="none" stroke-width="1"/>
                <path d="M 68 24 C 72 24, 74 30, 70 32 C 66 34, 66 26, 68 24 Z" fill="none" stroke-width="1"/>
                
                <!-- Top Hat -->
                <rect x="42" y="10" width="16" height="10" fill="none" stroke-width="1.5"/>
                <line x1="38" y1="20" x2="62" y2="20" stroke-width="2" />
                
                <!-- Endoskeleton skull inside -->
                <rect x="40" y="32" width="20" height="16" rx="4" fill="none" stroke-width="0.8" stroke-dasharray="1 1" stroke="#00f3ff"/>
                <circle cx="45" cy="38" r="3" fill="none" stroke-width="1"/>
                <circle cx="55" cy="38" r="3" fill="none" stroke-width="1"/>
                <!-- Glowing Cyan Eye Lenses -->
                <circle cx="45" cy="38" r="1.2" fill="#00f3ff" class="eye-glow"/>
                <circle cx="55" cy="38" r="1.2" fill="#00f3ff" class="eye-glow"/>
                
                <!-- Piston Spine -->
                <rect x="47" y="62" width="6" height="18" fill="none" stroke-width="1"/>
                <line x1="44" y1="68" x2="56" y2="68" stroke-width="1.5"/>
                <line x1="44" y1="74" x2="56" y2="74" stroke-width="1.5"/>
                
                <!-- Bear Snout and Bow Tie -->
                <ellipse cx="50" cy="48" rx="10" ry="6" fill="none" stroke-width="1"/>
                <circle cx="50" cy="45" r="2.2" fill="#00f3ff"/>
                <path d="M 42 66 L 50 71 L 58 66 L 58 74 L 50 69 L 42 74 Z" fill="none" stroke-width="1.2"/>
            </svg>`,
        bonnie: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5"/>
                <!-- Bonnie head -->
                <circle cx="50" cy="45" r="20" fill="none" stroke-width="1.5"/>
                <!-- Long Bunny Ears with segment hinges -->
                <path d="M 36 28 L 32 8 C 30 4, 38 4, 38 8 L 38 25" fill="none" stroke-width="1"/>
                <circle cx="35" cy="18" r="1" fill="#00f3ff"/>
                <path d="M 64 28 L 68 8 C 70 4, 62 4, 62 8 L 62 25" fill="none" stroke-width="1"/>
                <circle cx="65" cy="18" r="1" fill="#00f3ff"/>
                
                <!-- Eyes and endoskeleton frame -->
                <circle cx="43" cy="42" r="3.5" fill="none" stroke-width="1"/>
                <circle cx="57" cy="42" r="3.5" fill="none" stroke-width="1"/>
                <circle cx="43" cy="42" r="1.5" fill="#00f3ff"/>
                <circle cx="57" cy="42" r="1.5" fill="#00f3ff"/>
                
                <!-- Mechanical jaw alignment pins -->
                <path d="M 38 52 L 62 52 L 58 60 L 42 60 Z" fill="none" stroke-width="1"/>
                <line x1="50" y1="65" x2="50" y2="85" stroke-width="1.5"/>
                <circle cx="50" cy="72" r="3" fill="none" stroke-width="1"/>
            </svg>`,
        chica: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5"/>
                <!-- Chicken head -->
                <circle cx="50" cy="42" r="21" fill="none" stroke-width="1.5"/>
                <!-- Feather tuft -->
                <path d="M 48 21 L 50 12 L 52 21" fill="none" stroke-width="1"/>
                <path d="M 45 22 L 46 14 L 49 21" fill="none" stroke-width="0.8"/>
                
                <!-- Large round eyes -->
                <circle cx="42" cy="38" r="4.5" fill="none" stroke-width="1.2"/>
                <circle cx="58" cy="38" r="4.5" fill="none" stroke-width="1.2"/>
                <circle cx="42" cy="38" r="1.5" fill="#00f3ff"/>
                <circle cx="58" cy="38" r="1.5" fill="#00f3ff"/>
                
                <!-- Beak with articulation hinges -->
                <path d="M 36 46 Q 50 38 64 46 L 50 58 Z" fill="none" stroke-width="1.5"/>
                <line x1="36" y1="46" x2="64" y2="46" stroke-width="0.8"/>
                <circle cx="36" cy="46" r="1" fill="#00f3ff"/>
                <circle cx="64" cy="46" r="1" fill="#00f3ff"/>
                
                <!-- Neck support -->
                <rect x="46" y="63" width="8" height="15" fill="none" stroke-width="1.2"/>
            </svg>`,
        foxy: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5"/>
                <!-- Fox snout pointed head -->
                <path d="M 50 25 L 70 42 L 64 50 L 58 50 L 50 62 L 42 50 L 36 50 L 30 42 Z" fill="none" stroke-width="1.5"/>
                <!-- Pointy pirate ears -->
                <path d="M 34 30 L 20 18 L 28 35" fill="none" stroke-width="1"/>
                <path d="M 66 30 L 80 18 L 72 35" fill="none" stroke-width="1"/>
                
                <!-- Eye patch detail and right eye -->
                <rect x="36" y="34" width="8" height="6" fill="#00f3ff" opacity="0.3"/>
                <line x1="30" y1="32" x2="46" y2="40" stroke-width="1"/>
                
                <circle cx="60" cy="36" r="3.5" fill="none" stroke-width="1"/>
                <circle cx="60" cy="36" r="1.5" fill="#00f3ff"/>
                
                <!-- Sharp mechanical teeth -->
                <path d="M 44 54 L 46 50 L 48 54 L 50 50 L 52 54 L 54 50 L 56 54" fill="none" stroke-width="0.8"/>
                
                <!-- Piston jaw line -->
                <circle cx="50" cy="75" r="4" fill="none" stroke-width="1"/>
                <line x1="50" y1="62" x2="50" y2="90" stroke-width="1"/>
            </svg>`,
        golden_freddy: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="stroke: #ffd700; filter: drop-shadow(0 0 5px rgba(255, 215, 0, 0.6));">
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(255, 215, 0, 0.2)" stroke-width="0.5"/>
                <!-- Same shape as Freddy, but golden HUD colors -->
                <circle cx="50" cy="40" r="22" fill="none" stroke-dasharray="3 1" stroke-width="1.5"/>
                <path d="M 32 24 C 28 24, 26 30, 30 32 Z" fill="none" stroke-width="1"/>
                <path d="M 68 24 C 72 24, 74 30, 70 32 Z" fill="none" stroke-width="1"/>
                <!-- Missing top hat inside, wire connections showing -->
                <path d="M 40 18 Q 50 24 60 18" fill="none" stroke-width="1" stroke-dasharray="1 1"/>
                
                <!-- Empty sockets with a tiny glowing gold pixel in center -->
                <circle cx="45" cy="38" r="4" fill="none" stroke-width="1"/>
                <circle cx="55" cy="38" r="4" fill="none" stroke-width="1"/>
                <circle cx="45" cy="38" r="0.8" fill="#ffd700"/>
                <circle cx="55" cy="38" r="0.8" fill="#ffd700"/>
                
                <!-- Glitched circuit lines -->
                <path d="M 45 42 Q 35 48 30 52 L 25 70" fill="none" stroke-width="0.6"/>
                <path d="M 55 42 Q 65 48 70 52 L 75 70" fill="none" stroke-width="0.6"/>
            </svg>`,
        mangle: `
            <svg class="blueprint-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <line x1="50" y1="5" x2="50" y2="95" stroke-dasharray="2 2" stroke="rgba(0, 243, 255, 0.4)" stroke-width="0.5"/>
                <!-- Severely broken/deconstructed dual endoskeleton wire framing -->
                <path d="M 28 32 C 22 25, 14 38, 22 45 C 30 52, 38 38, 28 32 Z" fill="none" stroke-width="1"/>
                <circle cx="25" cy="38" r="1.5" fill="#00f3ff"/>
                
                <!-- Main skull exposed wire structure -->
                <path d="M 52 40 L 72 24 L 80 40 L 72 50 L 52 50 Z" fill="none" stroke-width="1.2"/>
                <circle cx="68" cy="34" r="3.5" fill="none" stroke-width="1"/>
                <circle cx="68" cy="34" r="1.5" fill="#00f3ff"/>
                
                <!-- Exposed copper lines and linkages -->
                <path d="M 40 50 Q 50 65 30 75 Q 45 80 60 70 Q 55 88 50 92" fill="none" stroke-width="0.8"/>
                <circle cx="30" cy="75" r="2" fill="none" stroke-width="1"/>
                <circle cx="60" cy="70" r="2" fill="none" stroke-width="1"/>
            </svg>`
    };
    return blueprints[modelId] || "";
}

// 4. MAIN TELEMETRY CONTROLLER
document.addEventListener('DOMContentLoaded', () => {
    // DOM Element handles
    const soundToggle = document.getElementById('sound-toggle');
    const continueBtn = document.getElementById('continue-btn');
    const landingScreen = document.getElementById('landing-screen');
    const staticOverlay = document.getElementById('static-overlay');
    const staticCanvas = document.getElementById('static-canvas');
    const mainTerminal = document.getElementById('main-terminal');
    const toggleCrtBtn = document.getElementById('toggle-crt-btn');
    const viewModeBtn = document.getElementById('view-mode-btn');
    
    // Database views elements
    const explorerView = document.getElementById('explorer-view');
    const gameView = document.getElementById('game-view');
    const listItems = document.querySelectorAll('.list-item');
    const profileContent = document.getElementById('profile-content');
    const profileLoading = document.getElementById('profile-loading');
    const profileName = document.getElementById('profile-name');
    const profileSerial = document.getElementById('profile-serial');
    const profileBio = document.getElementById('profile-bio');
    const statDanger = document.getElementById('stat-danger');
    const statActivity = document.getElementById('stat-activity');
    const statSpeed = document.getElementById('stat-speed');
    const profileNight = document.getElementById('profile-night');
    const profileJumpscare = document.getElementById('profile-jumpscare');
    const blueprintViewer = document.getElementById('blueprint-viewer');
    const triggerJumpscareBtn = document.getElementById('trigger-jumpscare-btn');
    const voiceLogBtn = document.getElementById('voice-log-btn');
    const radarEnemyBlip = document.getElementById('radar-animatronic-blip');

    // Survival Office game elements
    const leftDoorBtn = document.getElementById('left-door-btn');
    const rightDoorBtn = document.getElementById('right-door-btn');
    const leftLightBtn = document.getElementById('left-light-btn');
    const rightLightBtn = document.getElementById('right-light-btn');
    const leftDoor = document.getElementById('left-door');
    const rightDoor = document.getElementById('right-door');
    const leftLightGlow = document.getElementById('left-blindspot-glow');
    const rightLightGlow = document.getElementById('right-blindspot-glow');
    const leftDoorIndicator = document.getElementById('left-door-indicator');
    const rightDoorIndicator = document.getElementById('right-door-indicator');
    const leftLightIndicator = document.getElementById('left-light-indicator');
    const rightLightIndicator = document.getElementById('right-light-indicator');
    const hallwayView = document.getElementById('hallway-view');
    const hallwayEnemyShadow = document.getElementById('hallway-enemy-shadow');
    const gamePowerLabel = document.getElementById('game-power');
    const powerBarsUsage = document.getElementById('power-bars-usage');
    const telemetryBattery = document.getElementById('telemetry-battery');
    const telemetryTime = document.getElementById('telemetry-time');
    const telemetryTimeBox = document.getElementById('telemetry-time-box');
    
    // CCTV screen overlays
    const tabletTriggerBtn = document.getElementById('tablet-trigger-btn');
    const cctvMonitorScreen = document.getElementById('cctv-monitor-screen');
    const tabletCloseBtn = document.getElementById('tablet-close-btn');
    const cctvCamTitle = document.getElementById('cctv-cam-title');
    const cctvClock = document.getElementById('cctv-clock');
    const cctvEntityRender = document.getElementById('cctv-entity-render');
    const viewportMovementAlert = document.getElementById('viewport-movement-alert');
    const cameraMapButtons = document.querySelectorAll('.map-btn');

    // Phone audio elements
    const phoneCallBox = document.getElementById('phone-call-box');
    const muteCallBtn = document.getElementById('mute-call-btn');
    const subtitlesBox = document.getElementById('subtitles-box');
    const subtitlesText = document.getElementById('subtitles-text');

    // Overlay templates
    const jumpscareOverlay = document.getElementById('jumpscare-overlay');
    const jumpscareFace = document.getElementById('jumpscare-face');
    const victoryOverlay = document.getElementById('victory-overlay');
    const victoryHourOld = document.getElementById('victory-hour-old');
    const victoryHourNewBox = document.getElementById('victory-hour-new-box');
    const victoryHourNew = document.getElementById('victory-hour-new');
    const victoryBanner = document.getElementById('victory-banner');
    const victoryRetryBtn = document.getElementById('victory-retry-btn');
    const gameoverOverlay = document.getElementById('gameover-overlay');
    const gameoverRetryBtn = document.getElementById('gameover-retry-btn');

    // 5. INTERNALS AND INITIALIZATIONS
    let soundEnabled = true;
    let selectedAnimatronic = "freddy";
    let isTransitioning = false;
    let activeView = "explorer"; // explorer | game
    
    // TV Static canvas loop
    const staticCtx = staticCanvas.getContext('2d');
    function resizeStaticCanvas() {
        staticCanvas.width = window.innerWidth / 4; // lower resolution for gritty CRT look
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
            data[i] = val;     // R
            data[i+1] = val;   // G
            data[i+2] = val;   // B
            data[i+3] = 255;   // A
        }
        staticCtx.putImageData(imgData, 0, 0);
        staticAnimFrame = requestAnimationFrame(renderStaticNoise);
    }

    // Audio check opt-in slider listener
    soundToggle.addEventListener('change', (e) => {
        soundEnabled = e.target.checked;
        Sound.toggleSound(soundEnabled);
    });

    // 6. CONTINUOUS BOOT & TRANSITION SCREEN
    continueBtn.addEventListener('click', () => {
        if (isTransitioning) return;
        isTransitioning = true;
        
        // Initializing AudioContext on interaction
        Sound.init();
        Sound.toggleSound(soundEnabled);
        
        // Start camera static synthesizer
        Sound.startStatic();
        
        // Slide up static canvas noise
        staticOverlay.classList.remove('hidden');
        renderStaticNoise();

        setTimeout(() => {
            // Un-active landing and slide to main terminal
            landingScreen.classList.remove('active');
            landingScreen.classList.add('hidden');
            staticOverlay.classList.add('hidden');
            cancelAnimationFrame(staticAnimFrame);
            
            mainTerminal.classList.remove('hidden');
            // Force redraw hack for animations
            void mainTerminal.offsetWidth;
            mainTerminal.classList.add('active');
            
            // Switch audio hum background drone on
            Sound.stopStatic();
            Sound.startHum();
            
            isTransitioning = false;
            
            // Load initial blueprint
            loadAnimatronicProfile("freddy");
        }, 1200);
    });

    // Toggle CRT scanline style effects
    toggleCrtBtn.addEventListener('click', () => {
        document.body.classList.toggle('crt-enabled');
        const active = document.body.classList.contains('crt-enabled');
        toggleCrtBtn.textContent = active ? "CRT EFFECT: ON" : "CRT EFFECT: OFF";
        toggleCrtBtn.classList.toggle('active', active);
    });

    // Switch between DATABASE EXPLORER and SURVIVAL OFFICE GAME
    viewModeBtn.addEventListener('click', () => {
        if (isTransitioning) return;
        isTransitioning = true;
        
        // Play static transition
        staticOverlay.classList.remove('hidden');
        renderStaticNoise();
        Sound.startStatic();

        setTimeout(() => {
            staticOverlay.classList.add('hidden');
            cancelAnimationFrame(staticAnimFrame);
            Sound.stopStatic();
            
            if (activeView === "explorer") {
                activeView = "game";
                explorerView.classList.remove('active');
                gameView.classList.add('active');
                viewModeBtn.textContent = "SWITCH TO DATABASE";
                viewModeBtn.classList.remove('accent-orange');
                viewModeBtn.classList.add('active');
                
                // Show game HUD metrics time
                telemetryTimeBox.classList.remove('hidden');
                
                // Boot Survival Game loop!
                startGame();
            } else {
                activeView = "explorer";
                gameView.classList.remove('active');
                explorerView.classList.add('active');
                viewModeBtn.textContent = "SWITCH TO SURVIVAL GAME";
                viewModeBtn.classList.add('accent-orange');
                viewModeBtn.classList.remove('active');
                
                // Keep battery, but hide time box on standard DB view
                telemetryTimeBox.classList.add('hidden');
                
                // Clean up any active survival loop elements
                stopGame();
            }
            
            isTransitioning = false;
        }, 800);
    });

    // 7. DATABASE LORE PROFILE LOADER
    function loadAnimatronicProfile(id) {
        selectedAnimatronic = id;
        profileContent.classList.add('hidden');
        profileLoading.classList.remove('hidden');

        // Pulsating red dot on radar mapping to fake search coordinates
        const blipPositions = {
            freddy: { t: '20%', l: '35%' },
            bonnie: { t: '55%', l: '20%' },
            chica: { t: '48%', l: '78%' },
            foxy: { t: '75%', l: '18%' },
            golden_freddy: { t: '90%', l: '90%' },
            mangle: { t: '25%', l: '65%' }
        };
        const pos = blipPositions[id];
        if (pos) {
            radarEnemyBlip.style.top = pos.t;
            radarEnemyBlip.style.left = pos.l;
        }

        setTimeout(() => {
            const data = AnimatronicData[id];
            profileName.textContent = data.name;
            profileSerial.textContent = data.serial;
            profileBio.textContent = data.bio;
            
            statDanger.style.width = data.danger + "%";
            statActivity.style.width = data.activity + "%";
            statSpeed.style.width = data.speed + "%";
            
            profileNight.textContent = data.night;
            profileJumpscare.textContent = data.jumpscare;
            
            // Draw interactive SVG endoskeleton blueprints
            blueprintViewer.innerHTML = renderSVGBlueprint(id);
            
            profileLoading.classList.add('hidden');
            profileContent.classList.remove('hidden');
        }, 300);
    }

    // Sidebar buttons selector click events
    listItems.forEach(item => {
        item.addEventListener('click', (e) => {
            listItems.forEach(btn => btn.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            loadAnimatronicProfile(target.dataset.id);
        });
    });

    // Voice Diagnostics - Synthetic local Speech API
    voiceLogBtn.addEventListener('click', () => {
        const data = AnimatronicData[selectedAnimatronic];
        if (!data || !('speechSynthesis' in window)) return;
        
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(data.voiceLine);
        // Tweak speeds and tones to synthesize realistic robotic/creepy voice lines
        utterance.pitch = selectedAnimatronic === "foxy" ? 0.6 : (selectedAnimatronic === "mangle" ? 1.8 : 0.35);
        utterance.rate = selectedAnimatronic === "mangle" ? 1.2 : 0.65;
        
        // Find robotic voices if possible
        const voices = window.speechSynthesis.getVoices();
        const googleVoice = voices.find(v => v.name.includes("Google") || v.name.includes("Robotic") || v.name.includes("Microsoft David"));
        if (googleVoice) utterance.voice = googleVoice;

        // Custom filter noise overlays
        Sound.playPhoneStatic();
        window.speechSynthesis.speak(utterance);
    });

    // Quick Database full-screen jumpscare trigger
    triggerJumpscareBtn.addEventListener('click', () => {
        executeJumpscareAnimation(selectedAnimatronic);
    });

    // Perform dramatic camera shake, jumpscare screech, and red flashes
    function executeJumpscareAnimation(modelId) {
        Sound.playJumpscare();
        
        // Center the correct face on jumpscare screen
        const jumpscareFaces = {
            freddy: "linear-gradient(rgba(0,0,0,0.1), rgba(0,0,0,0.2)), url('fnaf_background.png')", // Freddy in center
            bonnie: "radial-gradient(transparent, #000), url('fnaf_background.png')", 
            chica: "url('fnaf_background.png')",
            foxy: "url('fnaf_background.png')",
            golden_freddy: "url('fnaf_background.png')",
            mangle: "url('fnaf_background.png')"
        };
        
        jumpscareFace.style.backgroundImage = jumpscareFaces[modelId] || jumpscareFaces.freddy;
        jumpscareOverlay.classList.remove('hidden');
        
        // Dynamic CRT high flicker on jumpscares
        document.body.classList.add('jumpscare-shake');
        
        setTimeout(() => {
            jumpscareOverlay.classList.add('hidden');
            document.body.classList.remove('jumpscare-shake');
            
            // If in survival game, trigger Game Over panel overlay
            if (activeView === "game" && gameLoopInterval) {
                stopGame();
                showGameOverPanel();
            }
        }, 1600);
    }

    // 8. SURVIVAL MINI-GAME MECHANICS ENGINE
    let gameLoopInterval = null;
    let powerLevel = 100;
    let gameTimeHour = 12;
    let gameActive = false;
    let officeSystems = {
        leftDoor: false,
        rightDoor: false,
        leftLight: false,
        rightLight: false,
        tabletOpen: false
    };
    
    // Animatronics AI Tracking details
    let enemies = {
        bonnie: { pos: "1A", ai: 4, label: "Bonnie" }, // 1A -> 5 -> 2A -> Left Blindspot -> Office
        chica: { pos: "1A", ai: 3, label: "Chica" },   // 1A -> 1B -> 3 -> Right Blindspot -> Office
        freddy: { pos: "1A", ai: 1, label: "Freddy" }  // Moves very slowly to CAM 1B -> CAM 2B -> Office
    };
    
    let selectedCamera = "1A";
    let phoneCallActive = false;
    let subtitleInterval = null;

    function startGame() {
        gameActive = true;
        powerLevel = 100;
        gameTimeHour = 12;
        
        officeSystems = {
            leftDoor: false, rightDoor: false,
            leftLight: false, rightLight: false,
            tabletOpen: false
        };

        // Reset visual doors states
        leftDoor.classList.remove('closed');
        rightDoor.classList.remove('closed');
        leftLightGlow.classList.remove('active');
        rightLightGlow.classList.remove('active');
        leftDoorIndicator.classList.remove('active');
        rightDoorIndicator.classList.remove('active');
        leftLightIndicator.classList.remove('active');
        rightLightIndicator.classList.remove('active');
        hallwayEnemyShadow.style.opacity = 0;
        
        // Reset enemies locations
        enemies.bonnie.pos = "1A";
        enemies.chica.pos = "1A";
        enemies.freddy.pos = "1A";
        
        updatePowerHUD();
        updateTimeHUD();

        // Rings diagnostic static telephone
        phoneCallActive = true;
        phoneCallBox.classList.remove('hidden');
        document.querySelector('.phone-call-icon').classList.add('ringing');
        subtitlesBox.classList.remove('hidden');
        playPhoneCallSequence();

        // Boot system tickers every 100ms
        gameLoopInterval = setInterval(gameTick, 100);
        
        // Camera selectors click event bindings
        updateCCTVView();
    }

    function stopGame() {
        gameActive = false;
        if (gameLoopInterval) {
            clearInterval(gameLoopInterval);
            gameLoopInterval = null;
        }
        if (subtitleInterval) {
            clearInterval(subtitleInterval);
            subtitleInterval = null;
        }
        window.speechSynthesis.cancel();
        subtitlesBox.classList.add('hidden');
        phoneCallBox.classList.add('hidden');
    }

    // Dynamic systems ticks
    let tickCounter = 0;
    function gameTick() {
        if (!gameActive) return;
        tickCounter++;

        // 1. Calculate Power Drain Rates
        let drainAmount = 0.05; // Base drain rate
        let activeSystemsCount = 0;

        if (officeSystems.leftDoor) { drainAmount += 0.22; activeSystemsCount++; }
        if (officeSystems.rightDoor) { drainAmount += 0.22; activeSystemsCount++; }
        if (officeSystems.leftLight) { drainAmount += 0.12; activeSystemsCount++; }
        if (officeSystems.rightLight) { drainAmount += 0.12; activeSystemsCount++; }
        if (officeSystems.tabletOpen) { drainAmount += 0.18; activeSystemsCount++; }

        powerLevel = Math.max(0, powerLevel - drainAmount);
        updatePowerHUD(activeSystemsCount);

        // Blackout system if power drains completely
        if (powerLevel === 0) {
            triggerBlackoutSequence();
            return;
        }

        // 2. Manage Clock Hour ticks (1 Hour passes every 20 seconds = 200 ticks)
        if (tickCounter % 200 === 0) {
            if (gameTimeHour === 12) {
                gameTimeHour = 1;
            } else {
                gameTimeHour++;
            }
            updateTimeHUD();
            
            // 6 AM Victory check!
            if (gameTimeHour === 6) {
                triggerVictorySequence();
            }
        }

        // 3. Animatronics AI Move checks every 5 seconds (50 ticks)
        if (tickCounter % 50 === 0) {
            tickEnemiesAI();
        }

        // 4. Blindspot updates (Check if Bonnie or Chica is visible outside doors when lights are checked)
        updateHallwayVisibility();
    }

    // Survival Door Left toggle event
    leftDoorBtn.addEventListener('click', () => {
        if (!gameActive || powerLevel === 0) return;
        officeSystems.leftDoor = !officeSystems.leftDoor;
        leftDoor.classList.toggle('closed', officeSystems.leftDoor);
        leftDoorIndicator.classList.toggle('active', officeSystems.leftDoor);
        leftDoorBtn.classList.toggle('active', officeSystems.leftDoor);
        Sound.playDoor();
    });

    // Survival Door Right toggle event
    rightDoorBtn.addEventListener('click', () => {
        if (!gameActive || powerLevel === 0) return;
        officeSystems.rightDoor = !officeSystems.rightDoor;
        rightDoor.classList.toggle('closed', officeSystems.rightDoor);
        rightDoorIndicator.classList.toggle('active', officeSystems.rightDoor);
        rightDoorBtn.classList.toggle('active', officeSystems.rightDoor);
        Sound.playDoor();
    });

    // Left Blindspot check light
    leftLightBtn.addEventListener('mousedown', () => {
        if (!gameActive || powerLevel === 0) return;
        officeSystems.leftLight = true;
        leftLightGlow.classList.add('active');
        leftLightIndicator.classList.add('active');
        leftLightBtn.classList.add('active');
        Sound.playLight();
    });
    leftLightBtn.addEventListener('mouseup', () => {
        if (!gameActive) return;
        officeSystems.leftLight = false;
        leftLightGlow.classList.remove('active');
        leftLightIndicator.classList.remove('active');
        leftLightBtn.classList.remove('active');
    });

    // Right Blindspot check light
    rightLightBtn.addEventListener('mousedown', () => {
        if (!gameActive || powerLevel === 0) return;
        officeSystems.rightLight = true;
        rightLightGlow.classList.add('active');
        rightLightIndicator.classList.add('active');
        rightLightBtn.classList.add('active');
        Sound.playLight();
    });
    rightLightBtn.addEventListener('mouseup', () => {
        if (!gameActive) return;
        officeSystems.rightLight = false;
        rightLightGlow.classList.remove('active');
        rightLightIndicator.classList.remove('active');
        rightLightBtn.classList.remove('active');
    });

    // Handle Phone Call phone lines
    function playPhoneCallSequence() {
        const script = [
            "Hello? Hello? Uh, welcome to your new career as a night security guard!",
            "I'm here to record a quick message to help you survive your first night.",
            "Fazbear animatronics are completely harmless... during the day.",
            "But at night, they wander around. They try to find people to stuff in suits...",
            "Just close the metal DOORS if you see Bonnie or Chica in the blind spots!",
            "Keep an eye on the CCTV CAMERAS to track them. Good luck!"
        ];
        
        let lineIdx = 0;
        subtitlesText.textContent = script[lineIdx];
        
        subtitleInterval = setInterval(() => {
            if (!gameActive || !phoneCallActive) return;
            lineIdx++;
            if (lineIdx < script.length) {
                subtitlesText.textContent = script[lineIdx];
                Sound.playPhoneStatic();
            } else {
                clearInterval(subtitleInterval);
                subtitlesBox.classList.add('hidden');
                phoneCallBox.classList.add('hidden');
            }
        }, 5000);

        muteCallBtn.addEventListener('click', () => {
            phoneCallActive = false;
            subtitlesBox.classList.add('hidden');
            phoneCallBox.classList.add('hidden');
            clearInterval(subtitleInterval);
        });
    }

    // 9. ANIMATRONICS AI ENGINE PATH ROUTING
    function tickEnemiesAI() {
        // --- BONNIE AI ROUTING ---
        if (enemies.bonnie.pos !== "Office") {
            const roll = Math.random() * 20;
            if (roll < enemies.bonnie.ai) {
                if (enemies.bonnie.pos === "1A") enemies.bonnie.pos = "5";
                else if (enemies.bonnie.pos === "5") enemies.bonnie.pos = "2A";
                else if (enemies.bonnie.pos === "2A") enemies.bonnie.pos = "Blindspot";
                else if (enemies.bonnie.pos === "Blindspot") {
                    // Bonnie attempts to slide into office if door is open!
                    if (officeSystems.leftDoor) {
                        // Door sealed, Bonnie gets bounced back to CAM 5!
                        enemies.bonnie.pos = "5";
                    } else {
                        // Oh no! Bonnie slips inside!
                        enemies.bonnie.pos = "Office";
                    }
                }
                triggerMovementAlert();
            }
        } else {
            // Bonnie is inside, jumpscare player when they drop the camera monitor!
            if (!officeSystems.tabletOpen) {
                executeJumpscareAnimation("bonnie");
            }
        }

        // --- CHICA AI ROUTING ---
        if (enemies.chica.pos !== "Office") {
            const roll = Math.random() * 20;
            if (roll < enemies.chica.ai) {
                if (enemies.chica.pos === "1A") enemies.chica.pos = "1B";
                else if (enemies.chica.pos === "1B") enemies.chica.pos = "3";
                else if (enemies.chica.pos === "3") enemies.chica.pos = "Blindspot";
                else if (enemies.chica.pos === "Blindspot") {
                    if (officeSystems.rightDoor) {
                        enemies.chica.pos = "1B";
                    } else {
                        enemies.chica.pos = "Office";
                    }
                }
                triggerMovementAlert();
            }
        } else {
            if (!officeSystems.tabletOpen) {
                executeJumpscareAnimation("chica");
            }
        }

        // --- FREDDY AI ROUTING (Saves his moves for later hours!)
        if (gameTimeHour >= 3 && enemies.freddy.pos !== "Office") {
            const roll = Math.random() * 20;
            if (roll < enemies.freddy.ai) {
                if (enemies.freddy.pos === "1A") enemies.freddy.pos = "1B";
                else if (enemies.freddy.pos === "1B") enemies.freddy.pos = "2B";
                else if (enemies.freddy.pos === "2B") {
                    if (officeSystems.rightDoor) {
                        enemies.freddy.pos = "1B";
                    } else {
                        enemies.freddy.pos = "Office";
                    }
                }
                triggerMovementAlert();
            }
        } else if (enemies.freddy.pos === "Office" && !officeSystems.tabletOpen) {
            executeJumpscareAnimation("freddy");
        }

        // Redraw CCTV camera silhouettes
        updateCCTVView();
    }

    function triggerMovementAlert() {
        viewportMovementAlert.classList.remove('hidden');
        setTimeout(() => viewportMovementAlert.classList.add('hidden'), 2000);
    }

    // Toggle CCTV Tablet open/close actions
    tabletTriggerBtn.addEventListener('click', () => {
        if (!gameActive || powerLevel === 0) return;
        officeSystems.tabletOpen = true;
        cctvMonitorScreen.classList.remove('hidden');
        Sound.startStatic();
        updateCCTVView();
    });

    tabletCloseBtn.addEventListener('click', () => {
        officeSystems.tabletOpen = false;
        cctvMonitorScreen.classList.add('hidden');
        Sound.stopStatic();
    });

    // Render silhouettes dynamically based on positions
    function updateCCTVView() {
        cctvCamTitle.textContent = `CAM ${selectedCamera} - ${getCameraTitle(selectedCamera)}`;
        
        let entitiesPresent = [];
        if (enemies.bonnie.pos === selectedCamera) entitiesPresent.push("bonnie");
        if (enemies.chica.pos === selectedCamera) entitiesPresent.push("chica");
        if (enemies.freddy.pos === selectedCamera) entitiesPresent.push("freddy");

        if (entitiesPresent.length > 0) {
            // Draw custom glitch overlay text inside camera feeds
            cctvEntityRender.style.backgroundImage = "url('fnaf_background.png')";
            cctvEntityRender.style.filter = "brightness(0.3) contrast(150%) blur(0.5px) hue-rotate(180deg)";
        } else {
            cctvEntityRender.style.backgroundImage = "none";
            cctvEntityRender.style.filter = "none";
        }
    }

    function getCameraTitle(cam) {
        const titles = {
            "1A": "SHOW STAGE (FREDDY, BONNIE, CHICA CONCERT)",
            "1B": "DINING AREA (CORRIDOR TABLES)",
            "2A": "WEST HALL CORRIDOR",
            "2B": "EAST HALLWAY CORRIDOR",
            "3": "FAZBEAR KITCHEN (POTS FEED)",
            "5": "BACKSTAGE ENDOSKELETON ROOM"
        };
        return titles[cam] || "FACILITY ROOM";
    }

    // Click camera map buttons
    cameraMapButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            cameraMapButtons.forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            selectedCamera = target.dataset.cam;
            Sound.playLight();
            updateCCTVView();
        });
    });

    // Check blindspot shadows when lights are active
    function updateHallwayVisibility() {
        let shadowOpacity = 0;
        if (officeSystems.leftLight && enemies.bonnie.pos === "Blindspot") {
            shadowOpacity = 0.8;
        } else if (officeSystems.rightLight && enemies.chica.pos === "Blindspot") {
            shadowOpacity = 0.8;
        }
        
        hallwayEnemyShadow.style.opacity = shadowOpacity;
    }

    // Power depletion UI updates
    function updatePowerHUD(activeSystems = 0) {
        const powerInt = Math.ceil(powerLevel);
        gamePowerLabel.textContent = `${powerInt}%`;
        telemetryBattery.textContent = `${powerInt}%`;

        // Update green usage rate indicators
        const bars = powerBarsUsage.querySelectorAll('.p-bar');
        bars.forEach((bar, idx) => {
            if (idx < activeSystems) {
                bar.classList.add('active');
                if (activeSystems >= 3) bar.classList.add('danger');
                else bar.classList.remove('danger');
            } else {
                bar.classList.remove('active', 'danger');
            }
        });

        if (powerInt < 30) {
            gamePowerLabel.style.color = "var(--neon-red)";
            telemetryBattery.style.color = "var(--neon-red)";
        } else {
            gamePowerLabel.style.color = "var(--terminal-green)";
            telemetryBattery.style.color = "var(--terminal-green)";
        }
    }

    // Display digital clocks AM hour ticks
    function updateTimeHUD() {
        const hourStr = `${gameTimeHour}:00 AM`;
        telemetryTime.textContent = hourStr;
        cctvClock.textContent = hourStr;
    }

    // POWER OUTAGE CRITICAL SYSTEM BLACKOUT
    function triggerBlackoutSequence() {
        stopGame();
        
        // Shut down lights, screen static, disable all switches
        cctvMonitorScreen.classList.add('hidden');
        leftDoor.classList.remove('closed');
        rightDoor.classList.remove('closed');
        leftLightGlow.classList.remove('active');
        rightLightGlow.classList.remove('active');
        document.body.classList.remove('crt-enabled'); // total power outage
        document.getElementById('main-terminal').classList.add('hidden');
        
        // Ambient silence
        Sound.stopHum();
        
        // Play Toreador March chimes, then execute Freddy jumpscare!
        setTimeout(() => {
            Sound.playMusicBox(() => {
                executeJumpscareAnimation("freddy");
            });
        }, 1200);
    }

    // 10. SUCCESS CHIME AND DEFEAT RETRIES
    function triggerVictorySequence() {
        stopGame();
        Sound.stopHum();
        Sound.playVictoryChime();
        
        victoryOverlay.classList.remove('hidden');
        
        setTimeout(() => {
            victoryHourOld.classList.add('hidden');
            victoryHourNewBox.classList.remove('hidden');
        }, 1500);

        setTimeout(() => {
            victoryBanner.classList.remove('hidden');
        }, 2800);
    }

    function showGameOverPanel() {
        gameoverOverlay.classList.remove('hidden');
    }

    victoryRetryBtn.addEventListener('click', () => {
        victoryOverlay.classList.add('hidden');
        victoryHourOld.classList.remove('hidden');
        victoryHourNewBox.classList.add('hidden');
        victoryBanner.classList.add('hidden');
        viewModeBtn.click(); // Back to terminal
    });

    gameoverRetryBtn.addEventListener('click', () => {
        gameoverOverlay.classList.add('hidden');
        startGame(); // retry contract
    });
});
