/**
 * ANIMEDEXPLORER — Core Application Engine
 * Jikan API integration, localStorage auth backend, rich character database
 */

// ============================================================
// 1. AUTH BACKEND (localStorage)
// ============================================================
const Auth = {
    DB_KEY: 'animedex_accounts',
    SESSION_KEY: 'animedex_session',

    getAccounts() {
        return JSON.parse(localStorage.getItem(this.DB_KEY) || '[]');
    },
    saveAccounts(accounts) {
        localStorage.setItem(this.DB_KEY, JSON.stringify(accounts));
    },
    register(email, password) {
        email = email.toLowerCase().trim();
        if (!email.includes('@') || email.length < 5) throw new Error('Invalid email address');
        if (password.length < 4) throw new Error('Password must be at least 4 characters');
        const accounts = this.getAccounts();
        if (accounts.some(a => a.email === email)) throw new Error('Account already exists');
        accounts.push({ email, password: btoa(password), created: new Date().toISOString() });
        this.saveAccounts(accounts);
        localStorage.setItem(this.SESSION_KEY, email);
        // Sync accounts to server
        this.syncToServer();
        return email;
    },
    login(email, password) {
        email = email.toLowerCase().trim();
        const accounts = this.getAccounts();
        const acc = accounts.find(a => a.email === email);
        if (!acc) throw new Error('Account not found');
        if (acc.password !== btoa(password)) throw new Error('Incorrect password');
        localStorage.setItem(this.SESSION_KEY, email);
        return email;
    },
    getSession() { return localStorage.getItem(this.SESSION_KEY); },
    logout() { localStorage.removeItem(this.SESSION_KEY); },
    findAccount(email) {
        email = email.toLowerCase().trim();
        return this.getAccounts().find(a => a.email === email) || null;
    },
    updatePassword(email, newPassword) {
        email = email.toLowerCase().trim();
        if (newPassword.length < 4) throw new Error('Password must be at least 4 characters');
        const accounts = this.getAccounts();
        const idx = accounts.findIndex(a => a.email === email);
        if (idx === -1) throw new Error('Account not found');
        accounts[idx].password = btoa(newPassword);
        this.saveAccounts(accounts);
    },
    syncToServer() {
        try {
            const accounts = this.getAccounts();
            fetch('/api/sync-accounts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accounts })
            }).catch(() => {});
        } catch (e) { /* silent */ }
    }
};

// ============================================================
// 2. JIKAN API CLIENT (with rate-limit queue)
// ============================================================
const JikanAPI = {
    BASE: 'https://api.jikan.moe/v4',
    lastRequest: 0,
    MIN_DELAY: 400, // ms between requests

    async _fetch(url) {
        const now = Date.now();
        const wait = Math.max(0, this.MIN_DELAY - (now - this.lastRequest));
        if (wait > 0) await new Promise(r => setTimeout(r, wait));
        this.lastRequest = Date.now();
        const res = await fetch(url);
        if (res.status === 429) {
            await new Promise(r => setTimeout(r, 2000));
            return this._fetch(url);
        }
        if (!res.ok) throw new Error(`API error ${res.status}`);
        return res.json();
    },

    async getAnimeById(malId) {
        const data = await this._fetch(`${this.BASE}/anime/${malId}`);
        return data.data;
    },

    async getCharacters(malId) {
        const data = await this._fetch(`${this.BASE}/anime/${malId}/characters`);
        return data.data || [];
    },

    async getCharacterFull(charId) {
        const data = await this._fetch(`${this.BASE}/characters/${charId}/full`);
        return data.data;
    },

    async searchAnime(query) {
        const data = await this._fetch(`${this.BASE}/anime?q=${encodeURIComponent(query)}&limit=10&sfw=true`);
        return data.data || [];
    }
};

// ============================================================
// 3. ANIME SERIES DATABASE (Pre-loaded cards)
// ============================================================
const ANIME_LIST = [
    { malId: 21,    title: 'One Piece',              color: '#e8740c', genre: 'Adventure / Action' },
    { malId: 20,    title: 'Naruto',                 color: '#ff6b35', genre: 'Action / Adventure' },
    { malId: 813,   title: 'Dragon Ball Z',          color: '#f5a623', genre: 'Action / Martial Arts' },
    { malId: 16498, title: 'Attack on Titan',        color: '#8b3a3a', genre: 'Action / Dark Fantasy' },
    { malId: 38000, title: 'Demon Slayer',           color: '#dc143c', genre: 'Action / Supernatural' },
    { malId: 269,   title: 'Bleach',                 color: '#6a0dad', genre: 'Action / Supernatural' },
    { malId: 31964, title: 'My Hero Academia',       color: '#2ecc71', genre: 'Action / Superhero' },
    { malId: 37521, title: 'Vinland Saga',            color: '#5b7c99', genre: 'Action / Historical' },
    { malId: 52299, title: 'Solo Leveling',           color: '#7b2ff7', genre: 'Action / Fantasy' },
    { malId: 263,   title: 'Hajime no Ippo',          color: '#d4a017', genre: 'Sports / Boxing' },
    { malId: 58567, title: 'Sakamoto Days',           color: '#2d3436', genre: 'Action / Comedy' },
];

// ============================================================
// 4. RICH CHARACTER DETAILS DATABASE
//    (Father, Mother, Powers, Affiliation, Status for popular characters)
// ============================================================
const CHARACTER_DETAILS = {
    // ===== ONE PIECE =====
    'Monkey D. Luffy': {
        father: 'Monkey D. Dragon', mother: 'Unknown (possibly Portgas D. Rouge lineage)',
        other: 'Grandfather: Monkey D. Garp',
        affiliation: 'Straw Hat Pirates (Captain)',
        age: '19', status: 'Alive',
        powers: ['Gomu Gomu no Mi (Hito Hito no Mi Model: Nika)', 'Gear 5', 'Conqueror\'s Haki', 'Observation Haki', 'Armament Haki'],
        bio: 'Monkey D. Luffy is the captain of the Straw Hat Pirates and one of the Four Emperors. He ate the Gomu Gomu no Mi which gave him rubber powers. His dream is to find the One Piece and become King of the Pirates. He has mastered all three types of Haki and unlocked Gear 5, awakening his Devil Fruit as the Hito Hito no Mi Model: Nika, the Sun God.'
    },
    'Roronoa Zoro': {
        father: 'Roronoa Arashi (deceased)', mother: 'Tera (deceased)',
        other: 'Master: Koushirou',
        affiliation: 'Straw Hat Pirates (Swordsman)',
        age: '21', status: 'Alive',
        powers: ['Three-Sword Style (Santoryu)', 'Conqueror\'s Haki', 'Armament Haki (Advanced)', 'King of Hell Style', 'Ashura'],
        bio: 'Roronoa Zoro is the swordsman of the Straw Hat Pirates and aspires to become the World\'s Greatest Swordsman. He wields three katanas simultaneously and has awakened Conqueror\'s Haki, forging the King of Hell fighting style. He carries Enma, the legendary blade of Kozuki Oden.'
    },
    'Nami': {
        father: 'Unknown (orphan)', mother: 'Bell-mère (adoptive, deceased)',
        other: 'Sister: Nojiko (adoptive)',
        affiliation: 'Straw Hat Pirates (Navigator)',
        age: '20', status: 'Alive',
        powers: ['Clima-Tact (Weather Manipulation)', 'Zeus (Lightning Cloud Homie)', 'Art of Weather', 'Advanced Cartography'],
        bio: 'Nami is the navigator of the Straw Hat Pirates and an expert cartographer who dreams of drawing a complete map of the world. She was adopted by Bell-mère and forced to work for the Arlong Pirates before Luffy freed her. She wields the Clima-Tact and controls Zeus, a powerful lightning cloud.'
    },
    'Vinsmoke Sanji': {
        father: 'Vinsmoke Judge', mother: 'Vinsmoke Sora (deceased)',
        other: 'Mentor: Zeff (Red-Leg)',
        affiliation: 'Straw Hat Pirates (Cook)',
        age: '21', status: 'Alive',
        powers: ['Diable Jambe (Fire Kicks)', 'Ifrit Jambe', 'Observation Haki (Advanced)', 'Germa Exoskeleton Awakening', 'Sky Walk'],
        bio: 'Sanji is the cook of the Straw Hat Pirates and a prince of the Germa Kingdom. He exclusively uses kick-based fighting and refuses to use his hands in combat. His Germa modifications later awakened, granting him an exoskeleton and the ability to use Ifrit Jambe, generating blue flames.'
    },
    'Nico Robin': {
        father: 'Unknown', mother: 'Nico Olvia (deceased)',
        other: 'Mentor: Professor Clover (deceased)',
        affiliation: 'Straw Hat Pirates (Archaeologist)',
        age: '30', status: 'Alive',
        powers: ['Hana Hana no Mi (Flower-Flower Fruit)', 'Demonio Fleur', 'Fishman Karate', 'Poneglyph Reader'],
        bio: 'Nico Robin is the archaeologist of the Straw Hat Pirates and the sole survivor of Ohara. She is the only living person who can read the Poneglyphs, making her essential to finding the One Piece. Her Devil Fruit allows her to sprout copies of her body parts anywhere.'
    },
    'Tony Tony Chopper': {
        father: 'Unknown (reindeer)', mother: 'Unknown (reindeer)',
        other: 'Mentor: Dr. Hiriluk (deceased), Dr. Kureha',
        affiliation: 'Straw Hat Pirates (Doctor)',
        age: '17', status: 'Alive',
        powers: ['Hito Hito no Mi (Human-Human Fruit)', 'Monster Point', 'Rumble Ball Transformations', 'Medical Expertise'],
        bio: 'Tony Tony Chopper is the doctor of the Straw Hat Pirates. He is a reindeer who ate the Hito Hito no Mi, gaining human intelligence and the ability to transform between multiple forms. He dreams of becoming a doctor who can cure any disease.'
    },
    'Usopp': {
        father: 'Yasopp (Red Hair Pirates)', mother: 'Banchina (deceased)',
        other: 'Idol: Captain Kuro, Sogeking (alter ego)',
        affiliation: 'Straw Hat Pirates (Sniper)',
        age: '19', status: 'Alive',
        powers: ['Expert Marksmanship', 'Pop Greens', 'Observation Haki', 'Kuro Kabuto (Giant Slingshot)'],
        bio: 'Usopp is the sniper of the Straw Hat Pirates and the son of Yasopp, a member of Red-Haired Shanks\' crew. Despite being one of the weaker members, he has developed incredible marksmanship and unlocked Observation Haki during the Dressrosa arc.'
    },

    // ===== NARUTO =====
    'Naruto Uzumaki': {
        father: 'Minato Namikaze (4th Hokage)', mother: 'Kushina Uzumaki',
        other: 'Master: Jiraiya, Iruka Sensei',
        affiliation: 'Hidden Leaf Village (7th Hokage)',
        age: '17 (Shippuden)', status: 'Alive',
        powers: ['Nine-Tails Chakra (Kurama)', 'Sage Mode', 'Rasengan / Rasenshuriken', 'Shadow Clone Jutsu', 'Six Paths Sage Mode', 'Baryon Mode'],
        bio: 'Naruto Uzumaki is the jinchūriki of the Nine-Tails fox Kurama and the Seventh Hokage of the Hidden Leaf Village. Orphaned at birth when his parents sacrificed themselves to seal Kurama within him, he overcame hatred and loneliness to become the strongest shinobi of his era.'
    },
    'Sasuke Uchiha': {
        father: 'Fugaku Uchiha (deceased)', mother: 'Mikoto Uchiha (deceased)',
        other: 'Brother: Itachi Uchiha (deceased)',
        affiliation: 'Hidden Leaf Village / Team 7',
        age: '17 (Shippuden)', status: 'Alive',
        powers: ['Sharingan', 'Mangekyo Sharingan (Eternal)', 'Rinnegan', 'Susanoo', 'Chidori', 'Amaterasu'],
        bio: 'Sasuke Uchiha is the last surviving member of the Uchiha clan after his brother Itachi massacred the entire clan. He is a rival and best friend to Naruto. He awakened the Rinnegan in his left eye after receiving power from the Sage of Six Paths.'
    },
    'Sakura Haruno': {
        father: 'Kizashi Haruno', mother: 'Mebuki Haruno',
        other: 'Master: Tsunade (5th Hokage)',
        affiliation: 'Hidden Leaf Village / Team 7',
        age: '17 (Shippuden)', status: 'Alive',
        powers: ['Superhuman Strength', 'Byakugou Seal (Hundred Healings)', 'Medical Ninjutsu Expert', 'Precise Chakra Control'],
        bio: 'Sakura Haruno is a kunoichi of Team 7 who trained under the legendary Sannin Tsunade. She developed extraordinary chakra control, superhuman strength capable of shattering the ground, and the Byakugou Seal which grants near-immortal regeneration.'
    },
    'Kakashi Hatake': {
        father: 'Sakumo Hatake (White Fang, deceased)', mother: 'Unknown',
        other: 'Teacher of: Naruto, Sasuke, Sakura',
        affiliation: 'Hidden Leaf Village (6th Hokage)',
        age: '31 (Shippuden)', status: 'Alive',
        powers: ['Sharingan (formerly, from Obito)', 'Lightning Blade (Raikiri)', 'Purple Lightning', '1000+ Copied Jutsu', 'Kamui (formerly)'],
        bio: 'Kakashi Hatake is the Copy Ninja who was the leader of Team 7 and became the Sixth Hokage. A prodigy who graduated the academy at age 5, he received his Sharingan from his dying teammate Obito Uchiha. He has copied over 1000 jutsu.'
    },
    'Itachi Uchiha': {
        father: 'Fugaku Uchiha (deceased)', mother: 'Mikoto Uchiha (deceased)',
        other: 'Brother: Sasuke Uchiha',
        affiliation: 'Akatsuki / Hidden Leaf ANBU (double agent)',
        age: '21 (at death)', status: 'Deceased',
        powers: ['Mangekyo Sharingan', 'Tsukuyomi', 'Amaterasu', 'Susanoo', 'Izanami', 'Totsuka Blade & Yata Mirror'],
        bio: 'Itachi Uchiha was a prodigious shinobi who massacred his entire clan on orders from the Hidden Leaf leadership to prevent a coup, sparing only his younger brother Sasuke. He then infiltrated the Akatsuki as a double agent. He died fighting Sasuke, succumbing to illness, having planned his death to awaken Sasuke\'s Mangekyo Sharingan.'
    },
    'Hinata Hyuga': {
        father: 'Hiashi Hyūga', mother: 'Unknown',
        other: 'Sister: Hanabi Hyūga, Husband: Naruto Uzumaki',
        affiliation: 'Hidden Leaf Village / Hyūga Clan',
        age: '16 (Shippuden)', status: 'Alive',
        powers: ['Byakugan', 'Gentle Fist', 'Twin Lion Fists', 'Hamura\'s Chakra'],
        bio: 'Hinata Hyūga is the eldest daughter of the Hyūga clan\'s main branch. Shy and soft-spoken, she was inspired by Naruto\'s determination. She mastered the Gentle Fist style and developed the Twin Lion Fists technique. She later married Naruto and became the mother of Boruto and Himawari.'
    },

    // ===== DRAGON BALL Z =====
    'Son Goku': {
        father: 'Bardock', mother: 'Gine',
        other: 'Grandfather (adoptive): Grandpa Gohan, Master: Roshi, King Kai',
        affiliation: 'Z Fighters / Saiyan Race',
        age: 'Varies (Saiyan aging)', status: 'Alive',
        powers: ['Super Saiyan (1-3)', 'Super Saiyan God', 'Super Saiyan Blue', 'Ultra Instinct', 'Kamehameha', 'Spirit Bomb', 'Instant Transmission'],
        bio: 'Son Goku (born Kakarot) is a Saiyan warrior sent to Earth as a baby. He was found and raised by Grandpa Gohan. He has saved the Earth and the universe multiple times, constantly surpassing his limits. He mastered Ultra Instinct, a technique even gods struggle to achieve.'
    },
    'Vegeta': {
        father: 'King Vegeta (deceased)', mother: 'Unknown',
        other: 'Wife: Bulma, Mentor: Whis',
        affiliation: 'Z Fighters / Saiyan Prince',
        age: 'Varies', status: 'Alive',
        powers: ['Super Saiyan (1-2)', 'Super Saiyan Blue', 'Super Saiyan Blue Evolved', 'Ultra Ego', 'Galick Gun', 'Final Flash', 'Big Bang Attack'],
        bio: 'Vegeta is the Prince of all Saiyans and was initially an antagonist who came to Earth to conquer it. He eventually settled on Earth, married Bulma, and became one of its greatest defenders. He achieved Ultra Ego, a technique of the Gods of Destruction.'
    },
    'Gohan': {
        father: 'Son Goku', mother: 'Chi-Chi',
        other: 'Mentor: Piccolo, Brother: Goten',
        affiliation: 'Z Fighters / Scholar',
        age: 'Varies', status: 'Alive',
        powers: ['Super Saiyan (1-2)', 'Ultimate/Mystic Form', 'Beast Gohan', 'Masenko', 'Kamehameha', 'Special Beam Cannon'],
        bio: 'Gohan is the eldest son of Goku and Chi-Chi, and was the first hybrid Saiyan-Human. He was the strongest warrior during the Cell Saga, defeating Perfect Cell as a Super Saiyan 2. He later unlocked Beast Gohan, his most powerful transformation.'
    },
    'Piccolo': {
        father: 'King Piccolo (Demon King)', mother: 'N/A (Namekian asexual reproduction)',
        other: 'Fusees: Nail, Kami',
        affiliation: 'Z Fighters / Namekian Warrior',
        age: 'Hundreds of years', status: 'Alive',
        powers: ['Special Beam Cannon (Makankōsappō)', 'Orange Piccolo Form', 'Namekian Regeneration', 'Hellzone Grenade', 'Giant Form'],
        bio: 'Piccolo is a Namekian warrior and the reincarnation of King Piccolo. Originally Goku\'s enemy, he became Gohan\'s mentor and one of Earth\'s greatest defenders. He fused with Kami and later achieved the Orange Piccolo transformation.'
    },
    'Frieza': {
        father: 'King Cold', mother: 'Unknown',
        other: 'Brother: Cooler (non-canon)',
        affiliation: 'Frieza Force (Emperor)',
        age: 'Unknown (extremely old)', status: 'Alive',
        powers: ['Final Form', 'Golden Frieza', 'Black Frieza', 'Death Beam', 'Death Ball', 'Telekinesis', 'Extreme Durability'],
        bio: 'Frieza is the tyrannical emperor who destroyed Planet Vegeta and the Saiyan race. He is one of the most powerful beings in the universe. After training for the first time in his life, he achieved Golden Frieza, and later Black Frieza — surpassing even Ultra Instinct Goku and Ultra Ego Vegeta.'
    },

    // ===== ATTACK ON TITAN =====
    'Eren Yeager': {
        father: 'Grisha Yeager', mother: 'Carla Yeager (deceased)',
        other: 'Half-brother: Zeke Yeager',
        affiliation: 'Survey Corps / Yeagerists',
        age: '19', status: 'Deceased',
        powers: ['Attack Titan', 'Founding Titan', 'War Hammer Titan', '3D Maneuver Gear', 'Titan Hardening', 'Future Memory Manipulation'],
        bio: 'Eren Yeager witnessed his mother being eaten by a Titan, which fueled his hatred for the Titans. He inherited the Attack Titan and Founding Titan from his father. He eventually activated the Rumbling, unleashing millions of Colossal Titans to flatten the world outside Paradis Island.'
    },
    'Mikasa Ackerman': {
        father: 'Mr. Ackerman (deceased)', mother: 'Mrs. Ackerman (deceased)',
        other: 'Adoptive Family: Yeager household',
        affiliation: 'Survey Corps',
        age: '19', status: 'Alive',
        powers: ['Ackerman Bloodline (Superhuman Strength)', '3D Maneuver Gear Expert', 'Thunder Spears', 'Titan-Killing Prodigy'],
        bio: 'Mikasa Ackerman is an elite soldier of the Survey Corps and one of the strongest fighters in humanity. She possesses the Ackerman bloodline, granting her superhuman combat abilities. She is fiercely devoted to protecting Eren, her adopted brother and the person she loves.'
    },
    'Levi Ackerman': {
        father: 'Unknown', mother: 'Kuchel Ackerman (deceased)',
        other: 'Uncle: Kenny Ackerman (deceased)',
        affiliation: 'Survey Corps (Captain)',
        age: '30s', status: 'Alive (injured)',
        powers: ['Ackerman Bloodline (Peak Human)', '3D Maneuver Gear Mastery', 'Humanity\'s Strongest Soldier', 'Thunder Spears', 'Incredible Speed'],
        bio: 'Captain Levi Ackerman is known as "Humanity\'s Strongest Soldier." Raised in the Underground City by his uncle Kenny, he became the most feared Titan killer in history. He single-handedly defeated the Beast Titan multiple times and killed more Titans than any other soldier.'
    },
    'Armin Arlert': {
        father: 'Mr. Arlert (deceased)', mother: 'Mrs. Arlert (deceased)',
        other: 'Grandfather: Deceased',
        affiliation: 'Survey Corps (Commander)',
        age: '19', status: 'Alive',
        powers: ['Colossal Titan', '3D Maneuver Gear', 'Genius-Level Strategy', 'Titan Transformation'],
        bio: 'Armin Arlert is one of the most brilliant tactical minds in the Survey Corps. He inherited the Colossal Titan from Bertholdt Hoover after being revived by Levi using a Titan injection. He became the 15th Commander of the Survey Corps.'
    },

    // ===== DEMON SLAYER =====
    'Tanjiro Kamado': {
        father: 'Tanjuro Kamado (deceased)', mother: 'Kie Kamado (deceased)',
        other: 'Sister: Nezuko Kamado',
        affiliation: 'Demon Slayer Corps',
        age: '15', status: 'Alive',
        powers: ['Water Breathing', 'Sun Breathing (Hinokami Kagura)', 'Demon Slayer Mark', 'Transparent World', 'Bright Red Nichirin Blade'],
        bio: 'Tanjiro Kamado is a Demon Slayer who joined the corps after a demon slaughtered his entire family, leaving only his sister Nezuko alive but transformed into a demon. He is the inheritor of Sun Breathing, the original and most powerful breathing style.'
    },
    'Nezuko Kamado': {
        father: 'Tanjuro Kamado (deceased)', mother: 'Kie Kamado (deceased)',
        other: 'Brother: Tanjiro Kamado',
        affiliation: 'Demon Slayer Corps (Support)',
        age: '14 (biologically)', status: 'Alive (cured)',
        powers: ['Demon Blood Art: Exploding Blood', 'Sunlight Resistance', 'Rapid Regeneration', 'Size Manipulation', 'Enhanced Strength'],
        bio: 'Nezuko Kamado was turned into a demon by Muzan Kibutsuji but retained her humanity and protects her brother. She is the first demon in history to conquer sunlight. Her Blood Demon Art allows her to ignite her blood into pink flames that harm only demons.'
    },
    'Zenitsu Agatsuma': {
        father: 'Unknown (orphan)', mother: 'Unknown',
        other: 'Master: Jigoro Kuwajima (former Thunder Hashira)',
        affiliation: 'Demon Slayer Corps',
        age: '16', status: 'Alive',
        powers: ['Thunder Breathing: First Form (Thunderclap and Flash)', 'Godspeed', 'Enhanced Hearing', 'Thunder Breathing: Seventh Form (Flaming Thunder God)'],
        bio: 'Zenitsu Agatsuma is a cowardly Demon Slayer who can only fight while unconscious or asleep. Despite this, he mastered the first form of Thunder Breathing to an extreme degree, making him one of the fastest swordsmen. He created his own original seventh form: Flaming Thunder God.'
    },
    'Inosuke Hashibira': {
        father: 'Unknown', mother: 'Kotoha Hashibira (deceased)',
        other: 'Raised by wild boars',
        affiliation: 'Demon Slayer Corps',
        age: '15', status: 'Alive',
        powers: ['Beast Breathing (Self-Created)', 'Dual Nichirin Blades', 'Enhanced Touch/Spatial Awareness', 'Superhuman Flexibility'],
        bio: 'Inosuke Hashibira was raised by wild boars in the mountains and wears a boar\'s head as a mask. He created his own breathing style — Beast Breathing — based on his feral animal instincts. He wields two jagged Nichirin swords and has extraordinary spatial awareness.'
    },

    // ===== BLEACH =====
    'Ichigo Kurosaki': {
        father: 'Isshin Kurosaki (ex-Soul Reaper Captain)', mother: 'Masaki Kurosaki (Quincy, deceased)',
        other: 'Mentor: Kisuke Urahara, Zangetsu',
        affiliation: 'Soul Society / Substitute Soul Reaper',
        age: '17', status: 'Alive',
        powers: ['Zanpakuto: Zangetsu', 'Bankai: Tensa Zangetsu', 'Getsuga Tenshō', 'Hollow Mask / Full Hollowification', 'Quincy Powers', 'Fullbring', 'True Bankai'],
        bio: 'Ichigo Kurosaki is a human with Soul Reaper, Hollow, Quincy, and Fullbring powers — making him one of the most unique beings in existence. He gained Soul Reaper powers from Rukia Kuchiki and has saved Soul Society multiple times. He is the son of a Soul Reaper Captain and a Quincy.'
    },
    'Rukia Kuchiki': {
        father: 'Unknown (orphan)', mother: 'Unknown (orphan)',
        other: 'Brother (adoptive): Byakuya Kuchiki, Sister: Hisana Kuchiki (deceased)',
        affiliation: 'Soul Society / 13th Division (Captain)',
        age: '~150 years', status: 'Alive',
        powers: ['Zanpakuto: Sode no Shirayuki', 'Bankai: Hakka no Togame (White Haze Punishment)', 'Kidō Master', 'Ice/Snow Manipulation'],
        bio: 'Rukia Kuchiki is a Soul Reaper who gave Ichigo his powers. She was adopted into the noble Kuchiki clan by Byakuya. Her Zanpakuto is the most beautiful ice-type and her Bankai freezes everything including herself to absolute zero temperature.'
    },
    'Byakuya Kuchiki': {
        father: 'Sōjun Kuchiki (deceased)', mother: 'Unknown',
        other: 'Wife: Hisana (deceased), Adopted Sister: Rukia',
        affiliation: 'Soul Society / 6th Division Captain',
        age: 'Unknown (centuries)', status: 'Alive',
        powers: ['Zanpakuto: Senbonzakura', 'Bankai: Senbonzakura Kageyoshi', 'Flash Step Master', 'Kidō Master'],
        bio: 'Byakuya Kuchiki is the 28th head of the noble Kuchiki clan and Captain of the 6th Division. His Bankai scatters into millions of tiny blades that look like cherry blossom petals, earning him the title of one of Soul Society\'s most elegant and deadly fighters.'
    },

    // ===== MY HERO ACADEMIA =====
    'Izuku Midoriya': {
        father: 'Hisashi Midoriya (abroad)', mother: 'Inko Midoriya',
        other: 'Mentor: All Might (Toshinori Yagi)',
        affiliation: 'U.A. High School / Class 1-A',
        age: '16', status: 'Alive',
        powers: ['One For All (OFA)', 'Blackwhip', 'Float', 'Danger Sense', 'Smokescreen', 'Fa Jin', 'Gear Shift'],
        bio: 'Izuku Midoriya (Deku) was born Quirkless in a world where 80% of people have superpowers. He was chosen by All Might to inherit One For All, a quirk that stockpiles power across generations. He has unlocked the quirks of all previous OFA users and become the greatest hero.'
    },
    'Katsuki Bakugo': {
        father: 'Masaru Bakugo', mother: 'Mitsuki Bakugo',
        other: 'Rival: Izuku Midoriya',
        affiliation: 'U.A. High School / Class 1-A',
        age: '16', status: 'Alive',
        powers: ['Explosion (Nitroglycerin Sweat)', 'Howitzer Impact', 'AP Shot', 'Cluster Bomb', 'Extreme Battle IQ'],
        bio: 'Katsuki Bakugo has the quirk "Explosion," which allows him to secrete nitroglycerin-like sweat from his palms and detonate it. He has an explosive personality to match, a genius-level combat IQ, and was the No. 1 student at U.A. His hero name is Great Explosion Murder God Dynamight.'
    },
    'Shoto Todoroki': {
        father: 'Enji Todoroki (Endeavor, No. 1 Hero)', mother: 'Rei Todoroki',
        other: 'Brother: Toya Todoroki (Dabi)',
        affiliation: 'U.A. High School / Class 1-A',
        age: '16', status: 'Alive',
        powers: ['Half-Cold Half-Hot (Ice + Fire)', 'Flashfire Fist', 'Phosphor', 'Temperature Resistance'],
        bio: 'Shoto Todoroki is the son of Endeavor, the No. 1 Hero. He was created through a quirk marriage to produce a child with both ice and fire abilities. He initially refused to use his fire side out of hatred for his father, but eventually accepted both halves and unlocked Phosphor, a new ultimate ability.'
    },
    'All Might': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Predecessor: Nana Shimura (7th OFA holder, deceased)',
        affiliation: 'U.A. High School (Teacher) / Former No. 1 Hero',
        age: '50s', status: 'Alive (Quirkless)',
        powers: ['One For All (formerly)', 'United States of Smash', 'Detroit Smash', 'Texas Smash', 'Superhuman Strength/Speed'],
        bio: 'All Might (Toshinori Yagi) was the Symbol of Peace and the greatest hero of his era. He inherited One For All from Nana Shimura and used it to maintain peace for decades. After being severely injured by All For One, he passed his quirk to Izuku Midoriya and retired.'
    },

    // ===== VINLAND SAGA =====
    'Thorfinn': {
        father: 'Thors Snorresson (deceased)', mother: 'Helga',
        other: 'Sister: Ylva, Mentor/Enemy: Askeladd',
        affiliation: 'Former Askeladd\'s Band / Ketil\'s Farm / Eastern Expedition',
        age: '~22 (Season 2)', status: 'Alive',
        powers: ['Dual Dagger Combat', 'Superhuman Speed & Agility', 'Battle Instinct (Warrior Training)', 'Incredible Endurance', 'Pacifist Philosophy (Post-Growth)'],
        bio: 'Thorfinn is the son of Thors, the legendary Jomsviking warrior. After witnessing his father\'s death at the hands of Askeladd, he dedicated his youth to revenge. Over time, he abandoned violence and sought to create a peaceful land called "Vinland" — a paradise free of war and slavery.'
    },
    'Askeladd': {
        father: 'Olaf (Norse chieftain)', mother: 'Lydia (Welsh noblewoman, deceased)',
        other: 'Real Name: Lucius Artorius Castus, Descendant of Artorius',
        affiliation: 'Askeladd\'s Band (Leader)',
        age: '~50 (at death)', status: 'Deceased',
        powers: ['Master Swordsmanship', 'Genius-Level Strategy & Manipulation', 'Political Cunning', 'Deception & Acting', 'Leadership'],
        bio: 'Askeladd was a cunning Viking mercenary leader who killed Thors and became Thorfinn\'s nemesis. He was secretly of Welsh royal descent and harbored a deep hatred for the Danes who enslaved his mother. He sacrificed his life to protect Prince Canute and Wales from King Sweyn\'s invasion.'
    },
    'Canute': {
        father: 'King Sweyn Forkbeard', mother: 'Unknown',
        other: 'Brother: Prince Harald',
        affiliation: 'King of Denmark & England',
        age: '~18-20', status: 'Alive',
        powers: ['Political Authority (King)', 'Strategic Mind', 'Royal Charisma', 'Swordsmanship (Basic)', 'Iron Will'],
        bio: 'Prince Canute started as a timid, feminine prince who could barely speak. After Askeladd\'s death and a spiritual awakening, he transformed into a ruthless and ambitious king. He conquered England and Denmark, seeking to create a "paradise on earth" — an utopia achieved through power and blood.'
    },
    'Thorkell': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Great-uncle of Thorfinn (brother of Thors\'s father)',
        affiliation: 'Jomsvikings / English Army / Canute\'s Forces',
        age: '~50s', status: 'Alive',
        powers: ['Superhuman Strength', 'Giant Stature', 'Log-Throwing', 'Dual Axe Combat', 'Near-Indestructible Durability', 'Battle Mania'],
        bio: 'Thorkell the Tall is a legendary Jomsviking warrior of enormous size and monstrous strength. He fights for the sheer joy of battle and frequently switches sides to whichever offers a better fight. He can hurl logs like javelins and cleave through multiple soldiers with a single swing.'
    },
    'Einar': {
        father: 'Unknown (deceased, killed by Danes)', mother: 'Unknown (deceased)',
        other: 'Sister: Lotta (deceased, enslaved)',
        affiliation: 'Ketil\'s Farm (Former Slave) / Thorfinn\'s Companion',
        age: '~20s', status: 'Alive',
        powers: ['Farming Expertise', 'Physical Endurance', 'Moral Compass', 'Determination', 'Basic Combat'],
        bio: 'Einar was a free farmer whose family was killed and enslaved by Danish raiders. He became a slave on Ketil\'s farm where he met Thorfinn. Together they worked the wheat fields and Einar became Thorfinn\'s closest friend, helping him find redemption and a reason to live beyond revenge.'
    },

    // ===== SOLO LEVELING =====
    'Sung Jinwoo': {
        father: 'Sung Il-Hwan (S-Rank Hunter, missing)', mother: 'Sung Kyung-Hee',
        other: 'Sister: Sung Jinah, Shadow Monarch (Ashborn)',
        affiliation: 'Ahjin Guild (Founder) / Shadow Monarch',
        age: '24', status: 'Alive',
        powers: ['Shadow Extraction', 'Shadow Preservation', 'Ruler\'s Authority (Telekinesis)', 'Domain of the Monarch', 'Shadow Army Command', 'Infinite Regeneration', 'Dragon\'s Fear'],
        bio: 'Sung Jinwoo was once the weakest E-Rank Hunter, nicknamed "The World\'s Weakest." After a deadly double dungeon incident, he became the sole Player of a mysterious System that lets him level up infinitely. He inherited the power of the Shadow Monarch Ashborn, commanding an army of shadows extracted from the dead.'
    },
    'Cha Hae-In': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Guild: Hunters Guild (Vice Master)',
        affiliation: 'Hunters Guild / Korean S-Rank Hunter',
        age: '~23', status: 'Alive',
        powers: ['S-Rank Swordsmanship', 'Enhanced Speed & Reflexes', 'Mana Sensitivity (Smell)', 'Blade Dance', 'Sword of Light'],
        bio: 'Cha Hae-In is one of only 10 S-Rank Hunters in Korea and the Vice Master of the Hunters Guild. She has a unique ability to smell mana, and most hunters smell terrible to her — except Jinwoo, who smells pleasant. She is one of the strongest melee fighters in the series.'
    },
    'Go Gun-Hee': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Position: Chairman of the Korean Hunter Association',
        affiliation: 'Korean Hunter Association (Chairman)',
        age: '70s', status: 'Deceased',
        powers: ['Former S-Rank Power', 'Political Authority', 'Keen Strategic Judgment', 'National-Level Influence'],
        bio: 'Go Gun-Hee was the elderly Chairman of the Korean Hunter Association. Despite his old age, he was a former S-Rank Hunter. He supported Jinwoo from the shadows, recognizing his incredible potential. He died protecting Korea during the Monarchs\' invasion.'
    },
    'Igris': {
        father: 'N/A (Shadow Soldier)', mother: 'N/A',
        other: 'Former: Red Knight of the Demon Castle',
        affiliation: 'Jinwoo\'s Shadow Army (Marshal Grade)',
        age: 'Unknown (Ancient)', status: 'Active (Shadow)',
        powers: ['Marshal-Grade Shadow Soldier', 'Master Swordsmanship', 'Shadow Exchange', 'Immense Loyalty', 'Armor Manifestation'],
        bio: 'Igris was originally the loyal Red Knight guarding the Demon Castle\'s throne. After being defeated by Jinwoo, he was extracted as a shadow soldier and became one of his most powerful and loyal warriors. He was later promoted to Marshal grade.'
    },
    'Beru': {
        father: 'N/A (Shadow Soldier)', mother: 'N/A',
        other: 'Former: Ant King of Jeju Island',
        affiliation: 'Jinwoo\'s Shadow Army (Marshal Grade)',
        age: 'N/A', status: 'Active (Shadow)',
        powers: ['Marshal-Grade Shadow Soldier', 'Superhuman Strength', 'Flight', 'Poison Fangs', 'Regeneration', 'Speech Ability'],
        bio: 'Beru was the terrifying Ant King who single-handedly killed multiple S-Rank Hunters during the Jeju Island raid. After being killed and extracted by Jinwoo, he became his most powerful shadow soldier, fiercely loyal and capable of speech — often comedically devoted to his "King."'
    },

    // ===== HAJIME NO IPPO =====
    'Makunouchi Ippo': {
        father: 'Makunouchi Kazuo (deceased, fisherman)', mother: 'Makunouchi Hiroko',
        other: 'Trainer: Kamogawa Genji, Rival: Miyata Ichirou',
        affiliation: 'Kamogawa Boxing Gym / Japanese Featherweight Champion',
        age: '~20s', status: 'Alive (Retired)',
        powers: ['Dempsey Roll', 'Peek-a-Boo Style', 'Gazelle Punch', 'Liver Blow', 'Iron Will & Chin', 'Incredible Punching Power'],
        bio: 'Makunouchi Ippo was a shy, bullied high schooler who discovered boxing through Takamura. He became the Japanese Featherweight Champion with his devastating in-fighting style and signature Dempsey Roll. Despite his gentle nature, his punching power rivals world-class fighters.'
    },
    'Takamura Mamoru': {
        father: 'Takamura (wealthy family)', mother: 'Unknown',
        other: 'Trainer: Kamogawa Genji',
        affiliation: 'Kamogawa Boxing Gym / World Middleweight Champion',
        age: '~28', status: 'Alive (Active)',
        powers: ['World-Class Boxing', 'Bear Killer Punch', 'Superhuman Athleticism', 'Multiple Weight Class Champion', 'Devastating Counter-Punching'],
        bio: 'Takamura Mamoru is a once-in-a-lifetime boxing genius and the pride of Kamogawa Gym. He conquered the world stage by becoming the WBC Junior Middleweight and Middleweight Champion. He famously killed a bear with his fists in the mountains and is known for his wild personality.'
    },
    'Miyata Ichirou': {
        father: 'Miyata Sr. (former boxer)', mother: 'Unknown',
        other: 'Rival: Makunouchi Ippo',
        affiliation: 'Kawahara Boxing Gym / OPBF Featherweight Champion',
        age: '~20s', status: 'Alive (Active)',
        powers: ['Counter-Punching Genius', 'Jolt Counter', 'Cross Counter', 'Incredible Footwork & Speed', 'Technical Boxing Mastery'],
        bio: 'Miyata Ichirou is Ippo\'s eternal rival and a counter-punching prodigy. His father was a former boxer, and Miyata fights to surpass him. His Jolt Counter can knock out any opponent with their own momentum turned against them. He became the OPBF Featherweight Champion.'
    },
    'Kamogawa Genji': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Rival: Nekota Ginpachi, Partner: Yagi Haruhiko',
        affiliation: 'Kamogawa Boxing Gym (Head Trainer/Owner)',
        age: '80s', status: 'Alive',
        powers: ['Master Boxing Trainer', 'Iron Fist (Former Boxer)', 'Tekken (Iron Fist) Style', 'Legendary Experience', 'Strategic Fight Planning'],
        bio: 'Kamogawa Genji is the legendary head trainer of Kamogawa Boxing Gym. A former post-war boxer himself, he fought with bare fists and developed the devastating "Tekken" style. He trained Ippo and Takamura into world-class fighters, and his coaching wisdom is unmatched.'
    },
    'Sendo Takeshi': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Grandmother raised him, Rival: Ippo',
        affiliation: 'Naniwa Boxing Club / Japanese Featherweight Contender',
        age: '~20s', status: 'Alive (Active)',
        powers: ['Smash (Uppercut-Hook Hybrid)', 'Wild Fighting Instinct', 'Incredible Durability', 'Berserker Mode', 'Raw Punching Power'],
        bio: 'Sendo Takeshi is the "Naniwa Tiger" from Osaka and one of Ippo\'s fiercest rivals. He fights with raw instinct and savage power, using his signature Smash — a devastating swing that combines an uppercut with a hook. His wild fighting style and iron chin make him one of the most dangerous featherweights.'
    },

    // ===== SAKAMOTO DAYS =====
    'Taro Sakamoto': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Wife: Aoi Sakamoto, Daughter: Hana Sakamoto',
        affiliation: 'Former ORDER Assassin / Sakamoto\'s Store (Owner)',
        age: '~33', status: 'Alive',
        powers: ['Legendary Assassin Skills', 'Superhuman Reflexes', 'Weapon Mastery (Any Object)', 'Peak Combat IQ', 'Improvised Weapon Expert', 'Extreme Durability'],
        bio: 'Taro Sakamoto was once the greatest assassin in the world, feared by all in the underworld. After falling in love with convenience store clerk Aoi, he retired and gained weight. Despite his round appearance, he retains every ounce of his terrifying combat ability, using everyday store items as lethal weapons.'
    },
    'Shin Asakura': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Partner: Sakamoto, Mentor: Sakamoto',
        affiliation: 'Sakamoto\'s Partner / Former Hitman Apprentice',
        age: '~20s', status: 'Alive',
        powers: ['Telepathy (Mind Reading)', 'Skilled Combatant', 'Quick Learner', 'Gun Proficiency', 'Psychic Communication'],
        bio: 'Shin Asakura is a young hitman and Sakamoto\'s partner. He possesses the rare ability of telepathy, allowing him to read people\'s thoughts. This makes him an excellent interrogator and combatant. He initially came to kill Sakamoto but ended up working at his convenience store.'
    },
    'Heisuke Mashimo': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Affiliation: Lu Xiaotang\'s associate',
        affiliation: 'Former Assassin / Sakamoto\'s Ally',
        age: '~20s', status: 'Alive',
        powers: ['Hypnosis', 'Slick Movement', 'Social Manipulation', 'Handgun Combat', 'Disguise Master'],
        bio: 'Heisuke Mashimo is a former assassin who specializes in hypnosis. He can put targets to sleep or manipulate their actions through eye contact and vocal commands. Despite his dangerous ability, he has a laid-back personality and became one of Sakamoto\'s trusted allies.'
    },
    'Lu Xiaotang': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Associate: Heisuke Mashimo',
        affiliation: 'Chinese Assassin / Sakamoto\'s Ally',
        age: '~20s', status: 'Alive',
        powers: ['Chinese Martial Arts Master', 'Incredible Speed', 'Acrobatic Combat', 'Weapon Proficiency (Dao)', 'Pressure Point Strikes'],
        bio: 'Lu Xiaotang is a skilled Chinese martial artist and assassin who excels in hand-to-hand combat and acrobatic fighting. She is one of the most agile fighters in the series and can overwhelm opponents with rapid pressure point attacks. She allied with Sakamoto to fight the ORDER.'
    },
    'Nagumo': {
        father: 'Unknown', mother: 'Unknown',
        other: 'Former partner: Sakamoto (when both were in ORDER)',
        affiliation: 'ORDER (Leader)',
        age: '~33', status: 'Alive',
        powers: ['ORDER\'s Strongest Assassin', 'Extreme Speed & Reflexes', 'Master Swordsmanship', 'Ruthless Combat Style', 'Strategic Genius'],
        bio: 'Nagumo is the current leader of ORDER and Sakamoto\'s former partner and rival. He is considered the most dangerous assassin alive after Sakamoto\'s retirement. He views Sakamoto\'s peaceful life as a betrayal and seeks to draw him back into the assassin world — or eliminate him.'
    },
};

// ============================================================
// 5. MAIN APPLICATION CONTROLLER
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // DOM handles
    const splashScreen    = document.getElementById('splash-screen');
    const splashEnterBtn  = document.getElementById('splash-enter-btn');
    const loginScreen     = document.getElementById('login-screen');
    const authForm        = document.getElementById('auth-form');
    const authEmail       = document.getElementById('auth-email');
    const authPassword    = document.getElementById('auth-password');
    const authAlert       = document.getElementById('auth-alert');
    const authAlertMsg    = document.getElementById('auth-alert-msg');
    const authBtnLabel    = document.getElementById('auth-btn-label');
    const loginHeading    = document.getElementById('login-heading');
    const loginSub        = document.getElementById('login-sub');
    const switchText      = document.getElementById('switch-text');
    const switchModeBtn   = document.getElementById('switch-mode-btn');

    const app             = document.getElementById('app');
    const navLogoutBtn    = document.getElementById('nav-logout-btn');
    const navLogoBtn      = document.getElementById('nav-logo-btn');
    const navUserEmail    = document.getElementById('nav-user-email');
    const userAvatarIcon  = document.getElementById('user-avatar-icon');
    const animeSearchInput= document.getElementById('anime-search-input');

    const viewAnimeGrid   = document.getElementById('view-anime-grid');
    const animeGridContainer = document.getElementById('anime-grid-container');

    const viewCharacters  = document.getElementById('view-characters');
    const backToGridBtn   = document.getElementById('back-to-grid-btn');
    const rosterAnimeImg  = document.getElementById('roster-anime-img');
    const rosterAnimeTitle= document.getElementById('roster-anime-title');
    const rosterAnimeMeta = document.getElementById('roster-anime-meta');
    const charGridContainer = document.getElementById('character-grid-container');
    const charSearchInput = document.getElementById('char-search-input');

    const charModal       = document.getElementById('char-modal');
    const modalBackdrop   = document.getElementById('modal-backdrop');
    const modalCloseBtn   = document.getElementById('modal-close-btn');

    const loadingOverlay  = document.getElementById('loading-overlay');
    const loadingText     = document.getElementById('loading-text');

    let authMode = 'login';
    let currentAnime = null;
    let currentCharacters = [];

    // ----- AUTO LOGIN CHECK -----
    const session = Auth.getSession();
    if (session) {
        splashScreen.classList.add('hidden');
        loginScreen.classList.add('hidden');
        bootApp(session);
    }

    // ----- SPLASH → LOGIN -----
    splashEnterBtn.addEventListener('click', () => {
        splashScreen.style.transition = 'opacity 0.5s ease';
        splashScreen.style.opacity = '0';
        setTimeout(() => {
            splashScreen.classList.add('hidden');
            loginScreen.classList.remove('hidden');
        }, 500);
    });

    // ----- AUTH MODE TOGGLE -----
    switchModeBtn.addEventListener('click', () => {
        authAlert.classList.add('hidden');
        if (authMode === 'login') {
            authMode = 'register';
            loginHeading.textContent = 'Create Account';
            loginSub.textContent = 'Join the anime explorer universe';
            authBtnLabel.textContent = 'Create Account';
            switchText.textContent = 'Already have an account?';
            switchModeBtn.textContent = 'Sign In';
        } else {
            authMode = 'login';
            loginHeading.textContent = 'Welcome Back';
            loginSub.textContent = 'Sign in to access your anime universe';
            authBtnLabel.textContent = 'Sign In';
            switchText.textContent = "Don't have an account?";
            switchModeBtn.textContent = 'Create Account';
        }
    });

    // ----- AUTH SUBMIT -----
    authForm.addEventListener('submit', () => {
        authAlert.classList.add('hidden');
        try {
            const email = authEmail.value;
            const pass  = authPassword.value;
            if (authMode === 'register') Auth.register(email, pass);
            else Auth.login(email, pass);

            loginScreen.style.transition = 'opacity 0.4s ease';
            loginScreen.style.opacity = '0';
            setTimeout(() => {
                loginScreen.classList.add('hidden');
                loginScreen.style.opacity = '1';
                bootApp(email);
            }, 400);
        } catch (e) {
            authAlertMsg.textContent = e.message;
            authAlert.classList.remove('hidden');
        }
    });

    // ----- LOGOUT -----
    navLogoutBtn.addEventListener('click', () => {
        Auth.logout();
        app.classList.add('hidden');
        splashScreen.classList.remove('hidden');
        splashScreen.style.opacity = '1';
    });

    // ----- BOOT MAIN APP -----
    function bootApp(email) {
        app.classList.remove('hidden');
        const name = email.split('@')[0];
        navUserEmail.textContent = name;
        userAvatarIcon.textContent = name.charAt(0).toUpperCase();
        renderAnimeGrid(ANIME_LIST);
        showView('grid');
    }

    // ----- NAVIGATION -----
    function showView(view) {
        viewAnimeGrid.classList.toggle('active', view === 'grid');
        viewAnimeGrid.classList.toggle('hidden', view !== 'grid');
        viewCharacters.classList.toggle('active', view === 'characters');
        viewCharacters.classList.toggle('hidden', view !== 'characters');
    }

    navLogoBtn.addEventListener('click', () => showView('grid'));
    backToGridBtn.addEventListener('click', () => showView('grid'));

    // ----- ANIME SEARCH -----
    animeSearchInput.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase().trim();
        if (!q) { renderAnimeGrid(ANIME_LIST); return; }
        const filtered = ANIME_LIST.filter(a => a.title.toLowerCase().includes(q));
        renderAnimeGrid(filtered);
    });

    // ----- RENDER ANIME GRID (Netflix-style poster cards) -----
    function renderAnimeGrid(list) {
        animeGridContainer.innerHTML = '';
        if (list.length === 0) {
            animeGridContainer.innerHTML = '<p style="text-align:center;color:#9999b3;grid-column:1/-1;padding:3rem;">No anime found. Try a different search.</p>';
            return;
        }
        list.forEach(anime => {
            const card = document.createElement('div');
            card.className = 'anime-card';
            card.innerHTML = `
                <div class="anime-poster-wrap">
                    <div class="anime-accent-bar" style="background:${anime.color};"></div>
                    <div class="skeleton skeleton-poster" id="skel-${anime.malId}"></div>
                    <img class="anime-poster" src="" alt="${anime.title}" style="display:none;">
                    <div class="anime-hover-overlay">
                        <div class="explore-pill">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            Explore Characters
                        </div>
                    </div>
                </div>
                <div class="anime-card-info">
                    <div class="anime-card-title">${anime.title}</div>
                    <div class="anime-card-meta">${anime.genre}</div>
                </div>
            `;
            card.addEventListener('click', () => openAnimeRoster(anime));
            animeGridContainer.appendChild(card);

            // Fetch poster image from Jikan API
            loadAnimePoster(anime.malId, card);
        });
    }

    async function loadAnimePoster(malId, cardEl) {
        try {
            const animeData = await JikanAPI.getAnimeById(malId);
            const imgUrl = animeData.images?.jpg?.large_image_url || animeData.images?.jpg?.image_url || '';
            const imgEl = cardEl.querySelector('.anime-poster');
            const skelEl = cardEl.querySelector('.skeleton-poster');
            if (imgUrl) {
                imgEl.src = imgUrl;
                imgEl.onload = () => {
                    skelEl.style.display = 'none';
                    imgEl.style.display = 'block';
                };
                imgEl.onerror = () => { skelEl.style.display = 'none'; imgEl.style.display = 'block'; };
            }
        } catch (e) {
            console.warn('Failed to load poster for', malId, e);
        }
    }

    // ----- OPEN ANIME → CHARACTER ROSTER -----
    async function openAnimeRoster(anime) {
        currentAnime = anime;
        showView('characters');
        rosterAnimeTitle.textContent = anime.title;
        rosterAnimeMeta.textContent = 'Loading characters...';
        charGridContainer.innerHTML = '';
        charSearchInput.value = '';

        // Show skeleton loaders
        for (let i = 0; i < 12; i++) {
            const skel = document.createElement('div');
            skel.className = 'char-card';
            skel.innerHTML = `<div class="char-img-wrap"><div class="skeleton" style="width:100%;height:100%;"></div></div>
                              <div class="char-card-info"><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line short"></div></div>`;
            charGridContainer.appendChild(skel);
        }

        try {
            const animeInfo = await JikanAPI.getAnimeById(anime.malId);
            const posterUrl = animeInfo.images?.jpg?.image_url || '';
            rosterAnimeImg.src = posterUrl;

            const chars = await JikanAPI.getCharacters(anime.malId);
            currentCharacters = chars;
            rosterAnimeMeta.textContent = `${chars.length} Characters`;
            renderCharacterGrid(chars);
        } catch (e) {
            console.error(e);
            charGridContainer.innerHTML = '<p style="text-align:center;color:#ff6b6b;grid-column:1/-1;padding:2rem;">Failed to load characters. Please try again.</p>';
            rosterAnimeMeta.textContent = 'Error loading';
        }
    }

    // ----- CHARACTER SEARCH -----
    charSearchInput.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase().trim();
        if (!q) { renderCharacterGrid(currentCharacters); return; }
        const filtered = currentCharacters.filter(c => {
            const name = c.character?.name || '';
            return name.toLowerCase().includes(q);
        });
        renderCharacterGrid(filtered);
    });

    // ----- RENDER CHARACTER GRID -----
    function renderCharacterGrid(chars) {
        charGridContainer.innerHTML = '';
        if (chars.length === 0) {
            charGridContainer.innerHTML = '<p style="text-align:center;color:#9999b3;grid-column:1/-1;padding:2rem;">No characters found.</p>';
            return;
        }
        chars.forEach(c => {
            const char = c.character || {};
            const role = c.role || 'Supporting';
            const name = char.name || 'Unknown';
            const imgUrl = char.images?.jpg?.image_url || '';
            const roleClass = role === 'Main' ? 'role-main' : 'role-supporting';

            const card = document.createElement('div');
            card.className = 'char-card';
            card.innerHTML = `
                <div class="char-img-wrap">
                    ${imgUrl
                        ? `<img class="char-img" src="${imgUrl}" alt="${name}" loading="lazy">`
                        : `<div class="char-img-placeholder">👤</div>`
                    }
                    <div class="char-role-badge ${roleClass}">${role}</div>
                </div>
                <div class="char-card-info">
                    <div class="char-name">${name}</div>
                    <div class="char-role-text">${role} Character</div>
                </div>
            `;
            card.addEventListener('click', () => openCharacterModal(char, role));
            charGridContainer.appendChild(card);
        });
    }

    // ----- CHARACTER DETAIL MODAL -----
    async function openCharacterModal(char, role) {
        charModal.classList.remove('hidden');
        document.getElementById('modal-char-name').textContent = char.name || 'Unknown';
        document.getElementById('modal-char-img').src = char.images?.jpg?.image_url || '';
        document.getElementById('modal-role-badge').textContent = role;
        document.getElementById('modal-anime-tag').textContent = currentAnime?.title || '';
        document.getElementById('modal-char-alias').textContent = '';
        document.getElementById('modal-age').textContent = '—';
        document.getElementById('modal-status').textContent = '—';
        document.getElementById('modal-father').textContent = '—';
        document.getElementById('modal-mother').textContent = '—';
        document.getElementById('modal-other').textContent = '—';
        document.getElementById('modal-affil').textContent = '—';
        document.getElementById('modal-powers').innerHTML = '';
        document.getElementById('modal-bio').textContent = 'Loading details...';

        // Check our rich local database first
        const localName = char.name || '';
        const localData = CHARACTER_DETAILS[localName];

        if (localData) {
            populateModal(localData, char);
        } else {
            // Fetch from API
            try {
                const fullData = await JikanAPI.getCharacterFull(char.mal_id);
                const apiDetails = {
                    father: '—', mother: '—', other: '—',
                    affiliation: '—', age: '—', status: '—',
                    powers: [],
                    bio: fullData.about || 'No detailed information available for this character.'
                };
                // Try to extract nicknames
                if (fullData.nicknames && fullData.nicknames.length > 0) {
                    document.getElementById('modal-char-alias').textContent = `Also known as: ${fullData.nicknames.join(', ')}`;
                }
                populateModal(apiDetails, char);
            } catch (e) {
                document.getElementById('modal-bio').textContent = 'Could not load character details.';
            }
        }
    }

    function populateModal(data, char) {
        document.getElementById('modal-age').textContent = data.age || '—';
        document.getElementById('modal-status').textContent = data.status || '—';
        document.getElementById('modal-father').textContent = data.father || '—';
        document.getElementById('modal-mother').textContent = data.mother || '—';
        document.getElementById('modal-other').textContent = data.other || '—';
        document.getElementById('modal-affil').textContent = data.affiliation || '—';
        document.getElementById('modal-bio').textContent = data.bio || '—';

        if (data.powers && data.powers.length > 0) {
            const powersHtml = data.powers.map(p => `<span class="power-tag">${p}</span>`).join('');
            document.getElementById('modal-powers').innerHTML = powersHtml;
        } else {
            document.getElementById('modal-powers').innerHTML = '<span style="color:#555570;font-size:0.85rem;">No known powers listed</span>';
        }

        // Set alias if available from our DB
        if (!document.getElementById('modal-char-alias').textContent && char.name) {
            const nicknames = char.nicknames || [];
            if (nicknames.length > 0) {
                document.getElementById('modal-char-alias').textContent = `Also known as: ${nicknames.join(', ')}`;
            }
        }
    }

    // Close modal handlers
    modalCloseBtn.addEventListener('click', () => charModal.classList.add('hidden'));
    modalBackdrop.addEventListener('click', () => charModal.classList.add('hidden'));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !charModal.classList.contains('hidden')) {
            charModal.classList.add('hidden');
        }
        if (e.key === 'Escape' && !forgotModal.classList.contains('hidden')) {
            closeForgotModal();
        }
    });

    // ============================================================
    // FORGOT PASSWORD FLOW (Server-side SMTP OTP)
    // ============================================================
    const forgotModal      = document.getElementById('forgot-modal');
    const forgotBackdrop   = document.getElementById('forgot-backdrop');
    const forgotCloseBtn   = document.getElementById('forgot-close-btn');
    const forgotPasswordBtn= document.getElementById('forgot-password-btn');
    const forgotEmailForm  = document.getElementById('forgot-email-form');
    const forgotEmailInput = document.getElementById('forgot-email');
    const forgotAlert      = document.getElementById('forgot-alert');
    const forgotAlertMsg   = document.getElementById('forgot-alert-msg');
    const forgotSentEmail  = document.getElementById('forgot-sent-email');
    const otpForm          = document.getElementById('otp-form');
    const otpAlert         = document.getElementById('otp-alert');
    const otpAlertMsg      = document.getElementById('otp-alert-msg');
    const otpBoxes         = document.querySelectorAll('.otp-box');
    const otpCountdown     = document.getElementById('otp-countdown');
    const otpTimerText     = document.getElementById('otp-timer-text');
    const resendOtpBtn     = document.getElementById('resend-otp-btn');
    const resetForm        = document.getElementById('reset-form');
    const resetAlert       = document.getElementById('reset-alert');
    const resetAlertMsg    = document.getElementById('reset-alert-msg');
    const resetPassword    = document.getElementById('reset-password');
    const resetConfirm     = document.getElementById('reset-confirm');
    const forgotDoneBtn    = document.getElementById('forgot-done-btn');
    const emailToast       = document.getElementById('email-toast');
    const toastCloseBtn    = document.getElementById('toast-close-btn');

    const forgotSteps = [
        document.getElementById('forgot-step-1'),
        document.getElementById('forgot-step-2'),
        document.getElementById('forgot-step-3'),
        document.getElementById('forgot-step-4')
    ];

    let forgotEmail = '';
    let verifiedOTP = '';  // Store OTP after verification for the reset step
    let otpTimerInterval = null;
    let otpExpiryTimeout = null;
    let toastTimeout = null;
    let otpExpired = false;

    function showForgotStep(stepIdx) {
        forgotSteps.forEach((s, i) => {
            s.classList.toggle('hidden', i !== stepIdx);
        });
    }

    // 5-minute countdown timer (mm:ss format)
    function startOtpTimer() {
        let totalSeconds = 300; // 5 minutes
        otpExpired = false;
        otpTimerText.classList.remove('hidden');
        otpTimerText.parentElement.classList.remove('expired');
        resendOtpBtn.classList.add('hidden');
        clearInterval(otpTimerInterval);
        clearTimeout(otpExpiryTimeout);

        function updateDisplay() {
            const min = Math.floor(totalSeconds / 60);
            const sec = totalSeconds % 60;
            otpCountdown.textContent = `${min}:${sec.toString().padStart(2, '0')}`;
        }
        updateDisplay();

        otpTimerInterval = setInterval(() => {
            totalSeconds--;
            updateDisplay();
            if (totalSeconds <= 60 && totalSeconds > 0) {
                otpTimerText.parentElement.classList.add('expired');
            }
            if (totalSeconds <= 0) {
                clearInterval(otpTimerInterval);
                otpExpired = true;
                otpCountdown.textContent = 'Expired';
                resendOtpBtn.classList.remove('hidden');
            }
        }, 1000);
    }

    function showEmailToast() {
        emailToast.classList.remove('hidden', 'hiding');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => hideEmailToast(), 8000);
    }

    function hideEmailToast() {
        emailToast.classList.add('hiding');
        setTimeout(() => {
            emailToast.classList.add('hidden');
            emailToast.classList.remove('hiding');
        }, 400);
    }

    // Set loading state on a button
    function setBtnLoading(btn, loading) {
        if (loading) {
            btn.classList.add('loading');
            btn.disabled = true;
        } else {
            btn.classList.remove('loading');
            btn.disabled = false;
        }
    }

    function closeForgotModal() {
        forgotModal.classList.add('hidden');
        clearInterval(otpTimerInterval);
        clearTimeout(otpExpiryTimeout);
        hideEmailToast();
        // Reset all steps
        showForgotStep(0);
        forgotEmailInput.value = '';
        resetPassword.value = '';
        resetConfirm.value = '';
        otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled', 'error'); });
        forgotAlert.classList.add('hidden');
        otpAlert.classList.add('hidden');
        resetAlert.classList.add('hidden');
        verifiedOTP = '';
        otpExpired = false;
    }

    // Open forgot password modal
    forgotPasswordBtn.addEventListener('click', () => {
        // Sync accounts to server before starting forgot flow
        Auth.syncToServer();
        forgotModal.classList.remove('hidden');
        showForgotStep(0);
        forgotEmailInput.value = authEmail.value || '';
        forgotEmailInput.focus();
    });

    // Close handlers
    forgotCloseBtn.addEventListener('click', closeForgotModal);
    forgotBackdrop.addEventListener('click', closeForgotModal);

    // ── STEP 1: Send OTP via Server API ──
    forgotEmailForm.addEventListener('submit', async () => {
        forgotAlert.classList.add('hidden');
        const email = forgotEmailInput.value.toLowerCase().trim();
        if (!email) return;

        const submitBtn = forgotEmailForm.querySelector('.login-submit-btn');
        setBtnLoading(submitBtn, true);

        try {
            const response = await fetch('/api/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                forgotAlertMsg.textContent = data.message || 'Failed to send OTP';
                forgotAlert.classList.remove('hidden');
                setBtnLoading(submitBtn, false);
                return;
            }

            // Success — move to OTP input step
            forgotEmail = email;
            forgotSentEmail.textContent = email;
            showForgotStep(1);
            startOtpTimer();
            otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled', 'error'); });
            otpBoxes[0].focus();
            // Show "check your email" toast
            setTimeout(() => showEmailToast(), 600);

        } catch (err) {
            forgotAlertMsg.textContent = 'Network error. Make sure the server is running.';
            forgotAlert.classList.remove('hidden');
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });

    // OTP Box auto-advance and navigation
    otpBoxes.forEach((box, idx) => {
        box.addEventListener('input', (e) => {
            const val = e.target.value.replace(/[^0-9]/g, '');
            e.target.value = val;
            if (val) {
                box.classList.add('filled');
                box.classList.remove('error');
                if (idx < 5) otpBoxes[idx + 1].focus();
            } else {
                box.classList.remove('filled');
            }
        });
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !box.value && idx > 0) {
                otpBoxes[idx - 1].focus();
                otpBoxes[idx - 1].value = '';
                otpBoxes[idx - 1].classList.remove('filled');
            }
        });
        box.addEventListener('paste', (e) => {
            e.preventDefault();
            const paste = (e.clipboardData.getData('text') || '').replace(/[^0-9]/g, '').slice(0, 6);
            paste.split('').forEach((ch, i) => {
                if (otpBoxes[i]) {
                    otpBoxes[i].value = ch;
                    otpBoxes[i].classList.add('filled');
                }
            });
            if (paste.length > 0) otpBoxes[Math.min(paste.length, 5)].focus();
        });
    });

    // Resend OTP
    resendOtpBtn.addEventListener('click', async () => {
        otpAlert.classList.add('hidden');
        resendOtpBtn.disabled = true;
        resendOtpBtn.textContent = 'Sending...';

        try {
            const response = await fetch('/api/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: forgotEmail })
            });
            const data = await response.json();

            if (data.success) {
                startOtpTimer();
                otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled', 'error'); });
                otpBoxes[0].focus();
                showEmailToast();
            } else {
                otpAlertMsg.textContent = data.message || 'Failed to resend OTP';
                otpAlert.classList.remove('hidden');
            }
        } catch (err) {
            otpAlertMsg.textContent = 'Network error. Please try again.';
            otpAlert.classList.remove('hidden');
        } finally {
            resendOtpBtn.disabled = false;
            resendOtpBtn.textContent = 'Resend OTP';
        }
    });

    // ── STEP 2: Verify OTP via Server API ──
    otpForm.addEventListener('submit', async () => {
        otpAlert.classList.add('hidden');
        const entered = Array.from(otpBoxes).map(b => b.value).join('');

        if (entered.length < 6) {
            otpAlertMsg.textContent = 'Please enter all 6 digits';
            otpAlert.classList.remove('hidden');
            otpBoxes.forEach(b => { if (!b.value) b.classList.add('error'); });
            return;
        }

        const submitBtn = otpForm.querySelector('.login-submit-btn');
        setBtnLoading(submitBtn, true);

        try {
            const response = await fetch('/api/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: forgotEmail, otp: entered })
            });
            const data = await response.json();

            if (!response.ok || !data.success) {
                otpAlertMsg.textContent = data.message || 'Invalid OTP';
                otpAlert.classList.remove('hidden');
                if (data.expired) {
                    // OTP expired
                    otpBoxes.forEach(b => b.classList.add('error'));
                    clearInterval(otpTimerInterval);
                    otpCountdown.textContent = 'Expired';
                    resendOtpBtn.classList.remove('hidden');
                    otpTimerText.parentElement.classList.add('expired');
                } else {
                    otpBoxes.forEach(b => b.classList.add('error'));
                }
                setBtnLoading(submitBtn, false);
                return;
            }

            // OTP verified!
            verifiedOTP = entered;
            hideEmailToast();
            clearInterval(otpTimerInterval);
            showForgotStep(2);
            resetPassword.focus();

        } catch (err) {
            otpAlertMsg.textContent = 'Network error. Please try again.';
            otpAlert.classList.remove('hidden');
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });

    // ── STEP 3: Reset Password via Server API ──
    resetForm.addEventListener('submit', async () => {
        resetAlert.classList.add('hidden');
        const pw = resetPassword.value;
        const confirmPw = resetConfirm.value;

        if (pw.length < 4) {
            resetAlertMsg.textContent = 'Password must be at least 4 characters';
            resetAlert.classList.remove('hidden');
            return;
        }
        if (pw !== confirmPw) {
            resetAlertMsg.textContent = 'Passwords do not match';
            resetAlert.classList.remove('hidden');
            return;
        }

        const submitBtn = resetForm.querySelector('.login-submit-btn');
        setBtnLoading(submitBtn, true);

        try {
            const response = await fetch('/api/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: forgotEmail,
                    otp: verifiedOTP,
                    newPassword: pw
                })
            });
            const data = await response.json();

            if (!response.ok || !data.success) {
                resetAlertMsg.textContent = data.message || 'Failed to reset password';
                resetAlert.classList.remove('hidden');
                if (data.expired) {
                    resetAlertMsg.textContent = 'Session expired. Please restart the process.';
                }
                setBtnLoading(submitBtn, false);
                return;
            }

            // Also update localStorage to keep in sync
            try { Auth.updatePassword(forgotEmail, pw); } catch (e) { /* server is source of truth */ }

            showForgotStep(3);

        } catch (err) {
            resetAlertMsg.textContent = 'Network error. Please try again.';
            resetAlert.classList.remove('hidden');
        } finally {
            setBtnLoading(submitBtn, false);
        }
    });

    // STEP 4: Done — go back to login
    forgotDoneBtn.addEventListener('click', () => {
        closeForgotModal();
        // Pre-fill the login email
        authEmail.value = forgotEmail;
        authPassword.value = '';
        authPassword.focus();
    });

    // Toast close
    toastCloseBtn.addEventListener('click', hideEmailToast);

    // Sync accounts to server on page load (so server knows about localStorage accounts)
    Auth.syncToServer();
});
