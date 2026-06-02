/**
 * ANIMEDEXPLORER — Backend Server
 * Express.js server with SMTP OTP email delivery for Forgot Password flow.
 * In-memory OTP store with 5-minute expiry.
 */

require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── In-Memory OTP Store ────────────────────────────────────
// Map<email, { otp: string, expiresAt: number }>
const otpStore = new Map();
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

// ── Accounts JSON file (mirrors localStorage on the server) ──
const ACCOUNTS_FILE = path.join(__dirname, 'accounts.json');

function getAccounts() {
    try {
        if (fs.existsSync(ACCOUNTS_FILE)) {
            return JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8'));
        }
    } catch (e) {
        console.error('Error reading accounts file:', e.message);
    }
    return [];
}

function saveAccounts(accounts) {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf-8');
}

function findAccount(email) {
    return getAccounts().find(a => a.email === email.toLowerCase().trim()) || null;
}

function updatePassword(email, newPassword) {
    email = email.toLowerCase().trim();
    const accounts = getAccounts();
    const idx = accounts.findIndex(a => a.email === email);
    if (idx === -1) throw new Error('Account not found');
    accounts[idx].password = Buffer.from(newPassword).toString('base64');
    saveAccounts(accounts);
}

// ── Sync endpoint: receive accounts from client localStorage ──
app.post('/api/sync-accounts', (req, res) => {
    const { accounts } = req.body;
    if (Array.isArray(accounts)) {
        saveAccounts(accounts);
        return res.json({ success: true, message: 'Accounts synced' });
    }
    res.status(400).json({ success: false, message: 'Invalid accounts data' });
});

// ── SMTP Transporter ───────────────────────────────────────
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: false, // true for 465, false for 587 (STARTTLS)
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    tls: {
        rejectUnauthorized: false // Allow self-signed certs for some SMTP servers
    }
});

// Verify SMTP on startup
transporter.verify()
    .then(() => console.log('✅ SMTP connection verified successfully'))
    .catch(err => console.warn('⚠️  SMTP verification failed:', err.message,
        '\n   OTP emails may not send. Check your .env SMTP credentials.'));

// ── Generate 6-digit OTP ───────────────────────────────────
function generateOTP() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

// ── API: Send OTP ──────────────────────────────────────────
app.post('/api/send-otp', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        const normalizedEmail = email.toLowerCase().trim();

        // Check if account exists
        const account = findAccount(normalizedEmail);
        if (!account) {
            return res.status(404).json({ success: false, message: 'No account found with this email address' });
        }

        // Generate OTP and store with expiry
        const otp = generateOTP();
        otpStore.set(normalizedEmail, {
            otp,
            expiresAt: Date.now() + OTP_EXPIRY_MS
        });

        // Send email via SMTP
        const mailOptions = {
            from: `"AnimeDexplorer" <${process.env.SMTP_USER}>`,
            to: normalizedEmail,
            subject: '🔑 AnimeDexplorer — Password Reset OTP',
            html: `
                <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 0;">
                    <!-- Header -->
                    <div style="background: linear-gradient(135deg, #e63946, #ff6b35); padding: 30px 24px; border-radius: 16px 16px 0 0; text-align: center;">
                        <h1 style="color: #ffffff; font-size: 28px; margin: 0; letter-spacing: 2px;">
                            ANIME<span style="font-weight: 400;">DEXPLORER</span>
                        </h1>
                        <p style="color: rgba(255,255,255,0.85); font-size: 13px; margin: 8px 0 0; letter-spacing: 3px; text-transform: uppercase;">
                            Password Reset
                        </p>
                    </div>
                    
                    <!-- Body -->
                    <div style="background: #141420; padding: 32px 24px; border: 1px solid rgba(255,255,255,0.08); border-top: none;">
                        <p style="color: #e8e8f0; font-size: 15px; margin: 0 0 8px; line-height: 1.6;">
                            Hello,
                        </p>
                        <p style="color: #9999b3; font-size: 14px; margin: 0 0 24px; line-height: 1.6;">
                            We received a request to reset your AnimeDexplorer password. Use the OTP code below to verify your identity:
                        </p>
                        
                        <!-- OTP Box -->
                        <div style="background: rgba(67,97,238,0.1); border: 2px solid rgba(67,97,238,0.3); border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
                            <p style="color: #9999b3; font-size: 12px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 2px;">
                                Your OTP Code
                            </p>
                            <p style="color: #4361ee; font-size: 36px; font-weight: 800; margin: 0; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                ${otp}
                            </p>
                        </div>
                        
                        <!-- Warning -->
                        <div style="background: rgba(230,57,70,0.08); border: 1px solid rgba(230,57,70,0.25); border-radius: 8px; padding: 12px 16px; margin-bottom: 24px;">
                            <p style="color: #ff6b6b; font-size: 13px; margin: 0; line-height: 1.5;">
                                ⏱️ This code expires in <strong>5 minutes</strong>. Do not share this code with anyone.
                            </p>
                        </div>
                        
                        <p style="color: #555570; font-size: 13px; margin: 0; line-height: 1.6;">
                            If you didn't request a password reset, you can safely ignore this email.
                        </p>
                    </div>
                    
                    <!-- Footer -->
                    <div style="background: #0a0a0f; padding: 16px 24px; border-radius: 0 0 16px 16px; border: 1px solid rgba(255,255,255,0.05); border-top: none; text-align: center;">
                        <p style="color: #555570; font-size: 11px; margin: 0;">
                            © ${new Date().getFullYear()} AnimeDexplorer — Your Anime Universe
                        </p>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 OTP sent to ${normalizedEmail}: ${otp} (expires in 5 min)`);

        return res.json({
            success: true,
            message: 'OTP sent to your email address'
        });

    } catch (error) {
        console.error('❌ Error sending OTP:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to send OTP email. Please try again later.'
        });
    }
});

// ── API: Verify OTP ────────────────────────────────────────
app.post('/api/verify-otp', (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            return res.status(400).json({ success: false, message: 'Email and OTP are required' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const stored = otpStore.get(normalizedEmail);

        if (!stored) {
            return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
        }

        // Check expiry
        if (Date.now() > stored.expiresAt) {
            otpStore.delete(normalizedEmail);
            return res.status(400).json({
                success: false,
                expired: true,
                message: 'OTP has expired. Please request a new one.'
            });
        }

        // Check OTP match
        if (stored.otp !== otp) {
            return res.status(400).json({ success: false, message: 'Incorrect OTP. Please check and try again.' });
        }

        // OTP valid — keep it in store for the reset step (single-use enforcement in reset)
        return res.json({ success: true, message: 'OTP verified successfully' });

    } catch (error) {
        console.error('❌ Error verifying OTP:', error.message);
        return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
});

// ── API: Reset Password ───────────────────────────────────
app.post('/api/reset-password', (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        if (!email || !otp || !newPassword) {
            return res.status(400).json({ success: false, message: 'Email, OTP, and new password are required' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const stored = otpStore.get(normalizedEmail);

        if (!stored) {
            return res.status(400).json({ success: false, message: 'Session expired. Please restart the process.' });
        }

        // Re-verify OTP and expiry
        if (Date.now() > stored.expiresAt) {
            otpStore.delete(normalizedEmail);
            return res.status(400).json({
                success: false,
                expired: true,
                message: 'OTP has expired. Please request a new one.'
            });
        }

        if (stored.otp !== otp) {
            return res.status(400).json({ success: false, message: 'Invalid OTP.' });
        }

        if (newPassword.length < 4) {
            return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });
        }

        // Update password
        updatePassword(normalizedEmail, newPassword);

        // Remove OTP (single-use)
        otpStore.delete(normalizedEmail);

        console.log(`✅ Password reset successfully for ${normalizedEmail}`);
        return res.json({ success: true, message: 'Password reset successfully' });

    } catch (error) {
        console.error('❌ Error resetting password:', error.message);
        return res.status(500).json({ success: false, message: error.message || 'Server error' });
    }
});

// ── Fallback: serve index.html ─────────────────────────────
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Start Server ───────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`
  ╔════════════════════════════════════════════════╗
  ║   🎌 AnimeDexplorer Server                     ║
  ║   Running on http://localhost:${PORT}             ║
  ║   SMTP: ${process.env.SMTP_USER || 'not configured'}  ║
  ╚════════════════════════════════════════════════╝
    `);
});
