const nodemailer = require('nodemailer');

// ─── Lazy transporter with Ethereal fallback ─────────────────────────────────
let _transporter   = null;
let _usingEthereal = false;

const getTransporter = async () => {
    if (_transporter) return { transporter: _transporter, ethereal: _usingEthereal };

    const smtpReady = (
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.SMTP_USER !== 'your_email@gmail.com' &&
        process.env.SMTP_PASS !== 'your_app_password'
    );

    if (smtpReady) {
        const t = nodemailer.createTransport({
            host:   process.env.SMTP_HOST || 'smtp.gmail.com',
            port:   parseInt(process.env.SMTP_PORT) || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        // Verify the connection — if it fails fall through to Ethereal
        try {
            await t.verify();
            _transporter   = t;
            _usingEthereal = false;
            console.log('✅ [Mailer] SMTP connected:', process.env.SMTP_USER);
            return { transporter: _transporter, ethereal: false };
        } catch (err) {
            console.warn('⚠️  [Mailer] SMTP verify failed:', err.message);
            console.warn('⚠️  [Mailer] Falling back to Ethereal test account...');
        }
    }

    // ── Ethereal fallback (free disposable test account, no config needed) ──
    const testAccount = await nodemailer.createTestAccount();
    _transporter = nodemailer.createTransport({
        host:   'smtp.ethereal.email',
        port:   587,
        secure: false,
        auth: {
            user: testAccount.user,
            pass: testAccount.pass,
        },
    });
    _usingEthereal = true;
    console.log('\n📧 [Mailer] Using Ethereal test account:', testAccount.user);
    console.log('   → All emails visible at: https://ethereal.email/messages\n');
    return { transporter: _transporter, ethereal: true };
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const FROM = () =>
    process.env.SMTP_FROM ||
    `"HEDY'S COFFEE ☕" <${process.env.SMTP_USER || 'hedyscoffee@gmail.com'}>`;

const previewLog = (label, info) => {
    const url = nodemailer.getTestMessageUrl(info);
    console.log(`\n📧 [${label}] Ethereal preview → ${url}\n`);
};

// ─── Send: Email Verification ─────────────────────────────────────────────────
const sendVerificationEmail = async (email, token) => {
    const baseUrl   = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verifyUrl = `${baseUrl}/verify/${token}`;

    const { transporter, ethereal } = await getTransporter();

    const info = await transporter.sendMail({
        from:    FROM(),
        to:      email,
        subject: "☕ Vérifiez votre email - HEDY'S COFFEE",
        html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:500px;margin:0 auto;
                    padding:2rem;background:#1a1209;color:#f5f0e8;border-radius:16px;">
            <div style="text-align:center;margin-bottom:2rem;">
                <h1 style="color:#c8952a;font-size:1.8rem;margin:0;">☕ HEDY'S COFFEE</h1>
                <p style="color:#a89880;margin-top:0.5rem;">Bienvenue dans notre café !</p>
            </div>
            <div style="background:#241a0d;padding:1.5rem;border-radius:12px;
                        border:1px solid rgba(200,149,42,0.2);">
                <h2 style="color:#f5f0e8;font-size:1.2rem;margin-top:0;">Confirmez votre adresse email</h2>
                <p style="color:#a89880;line-height:1.6;">
                    Cliquez sur le bouton ci-dessous pour activer votre compte :
                </p>
                <div style="text-align:center;margin:1.5rem 0;">
                    <a href="${verifyUrl}"
                       style="display:inline-block;padding:0.9rem 2.5rem;
                              background:linear-gradient(135deg,#c8952a,#d4a843);
                              color:#1a1209;text-decoration:none;border-radius:8px;
                              font-weight:700;font-size:1rem;">
                        ✅ Vérifier mon email
                    </a>
                </div>
                <p style="color:#a89880;font-size:0.85rem;">
                    Ce lien expire dans <strong style="color:#c8952a;">24 heures</strong>.
                </p>
                <p style="color:#665e54;font-size:0.75rem;margin-bottom:0;">
                    Si vous n'avez pas créé de compte, ignorez cet email.
                </p>
            </div>
        </div>`,
    });

    if (ethereal) previewLog('Vérification email', info);
};

// ─── Send: Order Confirmation ─────────────────────────────────────────────────
const sendOrderConfirmationEmail = async (email, order) => {
    const baseUrl  = process.env.FRONTEND_URL || 'http://localhost:3000';
    const trackUrl = `${baseUrl}/suivi?code=${order.orderCode}&phone=${order.customerPhone}`;

    const { transporter, ethereal } = await getTransporter();

    const itemsHtml = order.items.map((item) => `
        <tr>
            <td style="padding:0.5rem;color:#f5f0e8;">${item.name}</td>
            <td style="padding:0.5rem;color:#a89880;text-align:center;">${item.qty}</td>
            <td style="padding:0.5rem;color:#c8952a;text-align:right;">
                ${(item.price * item.qty).toFixed(2)} DT
            </td>
        </tr>`).join('');

    const info = await transporter.sendMail({
        from:    FROM(),
        to:      email,
        subject: `☕ Commande ${order.orderCode} confirmée - HEDY'S COFFEE`,
        html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:500px;margin:0 auto;
                    padding:2rem;background:#1a1209;color:#f5f0e8;border-radius:16px;">
            <div style="text-align:center;margin-bottom:2rem;">
                <h1 style="color:#c8952a;font-size:1.8rem;margin:0;">☕ HEDY'S COFFEE</h1>
                <p style="color:#a89880;margin-top:0.5rem;">Merci pour votre commande !</p>
            </div>
            <div style="background:#241a0d;padding:1.5rem;border-radius:12px;
                        border:1px solid rgba(200,149,42,0.2);">
                <h2 style="color:#f5f0e8;font-size:1.2rem;margin-top:0;">
                    Commande ${order.orderCode}
                </h2>
                <table style="width:100%;border-collapse:collapse;margin:1rem 0;">
                    <thead>
                        <tr style="border-bottom:1px solid rgba(200,149,42,0.3);">
                            <th style="padding:0.5rem;color:#c8952a;text-align:left;">Article</th>
                            <th style="padding:0.5rem;color:#c8952a;text-align:center;">Qté</th>
                            <th style="padding:0.5rem;color:#c8952a;text-align:right;">Prix</th>
                        </tr>
                    </thead>
                    <tbody>${itemsHtml}</tbody>
                </table>
                <div style="border-top:1px solid rgba(200,149,42,0.3);
                            padding-top:0.8rem;margin-top:0.5rem;">
                    <p style="color:#a89880;margin:0.3rem 0;">
                        Livraison :
                        <strong style="color:#f5f0e8;">${order.deliveryFee.toFixed(2)} DT</strong>
                    </p>
                    <p style="color:#c8952a;font-size:1.1rem;font-weight:700;margin:0.5rem 0;">
                        Total : ${order.totalPrice.toFixed(2)} DT
                    </p>
                </div>
                <div style="text-align:center;margin:1.5rem 0;">
                    <a href="${trackUrl}"
                       style="display:inline-block;padding:0.9rem 2.5rem;
                              background:linear-gradient(135deg,#c8952a,#d4a843);
                              color:#1a1209;text-decoration:none;border-radius:8px;
                              font-weight:700;font-size:1rem;">
                        📦 Suivre ma commande
                    </a>
                </div>
                <p style="color:#665e54;font-size:0.75rem;margin-bottom:0;">
                    Estimation : 30-45 minutes
                </p>
            </div>
        </div>`,
    });

    if (ethereal) previewLog('Confirmation commande', info);
};

// ─── Send: Password Reset ─────────────────────────────────────────────────────
const sendPasswordResetEmail = async (email, token) => {
    const baseUrl  = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetUrl = `${baseUrl}/reset-password/${token}`;

    const { transporter, ethereal } = await getTransporter();

    const info = await transporter.sendMail({
        from:    FROM(),
        to:      email,
        subject: "🔑 Réinitialisation de mot de passe - HEDY'S COFFEE",
        html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:500px;margin:0 auto;
                    padding:2rem;background:#1a1209;color:#f5f0e8;border-radius:16px;">
            <div style="text-align:center;margin-bottom:2rem;">
                <h1 style="color:#c8952a;font-size:1.8rem;margin:0;">☕ HEDY'S COFFEE</h1>
            </div>
            <div style="background:#241a0d;padding:1.5rem;border-radius:12px;
                        border:1px solid rgba(200,149,42,0.2);">
                <h2 style="color:#f5f0e8;font-size:1.2rem;margin-top:0;">
                    Réinitialiser votre mot de passe
                </h2>
                <p style="color:#a89880;line-height:1.6;">
                    Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe :
                </p>
                <div style="text-align:center;margin:1.5rem 0;">
                    <a href="${resetUrl}"
                       style="display:inline-block;padding:0.9rem 2.5rem;
                              background:linear-gradient(135deg,#c8952a,#d4a843);
                              color:#1a1209;text-decoration:none;border-radius:8px;
                              font-weight:700;font-size:1rem;">
                        🔑 Réinitialiser mon mot de passe
                    </a>
                </div>
                <p style="color:#a89880;font-size:0.85rem;">
                    Ce lien expire dans <strong style="color:#c8952a;">1 heure</strong>.
                </p>
                <p style="color:#665e54;font-size:0.75rem;margin-bottom:0;">
                    Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
                </p>
            </div>
        </div>`,
    });

    if (ethereal) {
        console.log('\n╔══════════════════════════════════════════════════════╗');
        console.log('║  🔑 PASSWORD RESET — EMAIL SENT (Ethereal)          ║');
        console.log('╠══════════════════════════════════════════════════════╣');
        console.log(`║  To      : ${email}`);
        console.log(`║  Preview : ${nodemailer.getTestMessageUrl(info)}`);
        console.log('╚══════════════════════════════════════════════════════╝\n');
    }
};

module.exports = { sendVerificationEmail, sendOrderConfirmationEmail, sendPasswordResetEmail };
