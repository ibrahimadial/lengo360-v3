export const getWelcomeEmailTemplate = (params: {
  firstName: string;
  lastName: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
  companyName?: string;
}) => {
  const { firstName, lastName, email, temporaryPassword, loginUrl, companyName } = params;

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenue sur Lengo360</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      line-height: 1.6;
      color: #333333;
      background-color: #f5f7fa;
    }

    .email-wrapper {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }

    .email-header {
      background: linear-gradient(135deg, #2362AF 0%, #1a4d8f 100%);
      padding: 40px 30px;
      text-align: center;
    }

    .logo-container {
      margin-bottom: 20px;
    }

    .logo-text {
      font-size: 32px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.5px;
    }

    .header-title {
      font-size: 24px;
      font-weight: 600;
      color: #ffffff;
      margin-top: 15px;
      line-height: 1.3;
    }

    .email-content {
      padding: 40px 30px;
    }

    .greeting {
      font-size: 18px;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 20px;
    }

    .intro-text {
      font-size: 15px;
      color: #4a5568;
      margin-bottom: 30px;
      line-height: 1.7;
    }

    .credentials-box {
      background: linear-gradient(to bottom, #f8fafc 0%, #f1f5f9 100%);
      border: 2px solid #2362AF;
      border-radius: 12px;
      padding: 25px;
      margin: 30px 0;
    }

    .credentials-title {
      font-size: 16px;
      font-weight: 600;
      color: #2362AF;
      margin-bottom: 20px;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .credential-item {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 15px;
      border-left: 4px solid #2362AF;
    }

    .credential-item:last-child {
      margin-bottom: 0;
    }

    .credential-label {
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
    }

    .credential-value {
      font-size: 15px;
      font-weight: 600;
      color: #1a1a1a;
      font-family: 'Courier New', monospace;
      word-break: break-all;
    }

    .warning-box {
      background-color: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 15px 20px;
      margin: 25px 0;
      border-radius: 8px;
    }

    .warning-text {
      font-size: 14px;
      color: #92400e;
      line-height: 1.6;
    }

    .warning-icon {
      display: inline-block;
      margin-right: 8px;
      font-weight: 700;
    }

    .cta-container {
      text-align: center;
      margin: 35px 0;
    }

    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #2362AF 0%, #1a4d8f 100%);
      color: #ffffff !important;
      text-decoration: none;
      padding: 16px 40px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(35, 98, 175, 0.3);
      transition: all 0.3s ease;
    }

    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(35, 98, 175, 0.4);
    }

    .steps-section {
      margin: 30px 0;
    }

    .steps-title {
      font-size: 16px;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 20px;
    }

    .step-item {
      display: flex;
      align-items: start;
      margin-bottom: 15px;
    }

    .step-number {
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 32px;
      height: 32px;
      background-color: #2362AF;
      color: #ffffff;
      border-radius: 50%;
      font-weight: 600;
      font-size: 14px;
      margin-right: 15px;
    }

    .step-text {
      flex: 1;
      font-size: 14px;
      color: #4a5568;
      padding-top: 5px;
    }

    .features-section {
      background: linear-gradient(to bottom right, #f0f9ff 0%, #e0f2fe 100%);
      border-radius: 12px;
      padding: 25px;
      margin: 30px 0;
    }

    .features-title {
      font-size: 16px;
      font-weight: 600;
      color: #2362AF;
      margin-bottom: 15px;
      text-align: center;
    }

    .features-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .feature-item {
      font-size: 13px;
      color: #334155;
      padding: 8px;
      background-color: rgba(255, 255, 255, 0.7);
      border-radius: 6px;
    }

    .feature-icon {
      color: #2362AF;
      margin-right: 6px;
      font-weight: 600;
    }

    .support-section {
      background-color: #f8fafc;
      border-radius: 8px;
      padding: 20px;
      margin: 25px 0;
      text-align: center;
    }

    .support-text {
      font-size: 14px;
      color: #64748b;
      margin-bottom: 12px;
    }

    .support-link {
      color: #2362AF;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
    }

    .support-link:hover {
      text-decoration: underline;
    }

    .email-footer {
      background-color: #1e293b;
      padding: 30px;
      text-align: center;
    }

    .footer-text {
      font-size: 13px;
      color: #94a3b8;
      line-height: 1.6;
      margin-bottom: 15px;
    }

    .footer-links {
      margin: 20px 0;
    }

    .footer-link {
      color: #cbd5e1;
      text-decoration: none;
      font-size: 13px;
      margin: 0 10px;
    }

    .footer-link:hover {
      color: #2362AF;
    }

    .social-links {
      margin-top: 20px;
    }

    .social-link {
      display: inline-block;
      width: 36px;
      height: 36px;
      background-color: #334155;
      border-radius: 50%;
      margin: 0 6px;
      line-height: 36px;
      color: #ffffff;
      text-decoration: none;
    }

    .social-link:hover {
      background-color: #2362AF;
    }

    .divider {
      height: 1px;
      background: linear-gradient(to right, transparent, #e2e8f0, transparent);
      margin: 25px 0;
    }

    @media only screen and (max-width: 600px) {
      .email-header {
        padding: 30px 20px;
      }

      .email-content {
        padding: 30px 20px;
      }

      .logo-text {
        font-size: 28px;
      }

      .header-title {
        font-size: 20px;
      }

      .credentials-box {
        padding: 20px 15px;
      }

      .features-grid {
        grid-template-columns: 1fr;
      }

      .cta-button {
        padding: 14px 30px;
        font-size: 15px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <!-- Header -->
    <div class="email-header">
      <div class="logo-container">
        <div class="logo-text">Lengo360</div>
      </div>
      <div class="header-title">
        Bienvenue dans votre espace professionnel
      </div>
    </div>

    <!-- Content -->
    <div class="email-content">
      <div class="greeting">
        Bonjour ${firstName} ${lastName},
      </div>

      <p class="intro-text">
        Nous sommes ravis de vous accueillir sur <strong>Lengo360</strong> ! ${companyName ? `Votre compte a été créé par l'administrateur de <strong>${companyName}</strong>.` : 'Votre compte a été créé avec succès.'} Vous pouvez maintenant accéder à votre espace et découvrir toutes les fonctionnalités de notre plateforme.
      </p>

      <!-- Credentials Box -->
      <div class="credentials-box">
        <div class="credentials-title">
          🔐 Vos identifiants de connexion
        </div>

        <div class="credential-item">
          <div class="credential-label">Adresse e-mail</div>
          <div class="credential-value">${email}</div>
        </div>

        <div class="credential-item">
          <div class="credential-label">Mot de passe temporaire</div>
          <div class="credential-value">${temporaryPassword}</div>
        </div>
      </div>

      <!-- Warning Box -->
      <div class="warning-box">
        <div class="warning-text">
          <span class="warning-icon">⚠️</span>
          <strong>Important :</strong> Pour des raisons de sécurité, vous devrez modifier ce mot de passe temporaire lors de votre première connexion. Choisissez un mot de passe fort contenant au moins 8 caractères avec des lettres, chiffres et caractères spéciaux.
        </div>
      </div>

      <!-- CTA Button -->
      <div class="cta-container">
        <a href="${loginUrl}" class="cta-button">
          Se connecter maintenant
        </a>
      </div>

      <div class="divider"></div>

      <!-- Steps Section -->
      <div class="steps-section">
        <div class="steps-title">📋 Premiers pas sur Lengo360</div>

        <div class="step-item">
          <div class="step-number">1</div>
          <div class="step-text">Cliquez sur le bouton ci-dessus ou accédez à votre espace de connexion</div>
        </div>

        <div class="step-item">
          <div class="step-number">2</div>
          <div class="step-text">Saisissez votre adresse e-mail et votre mot de passe temporaire</div>
        </div>

        <div class="step-item">
          <div class="step-number">3</div>
          <div class="step-text">Créez votre nouveau mot de passe sécurisé</div>
        </div>

        <div class="step-item">
          <div class="step-number">4</div>
          <div class="step-text">Complétez votre profil et explorez les fonctionnalités</div>
        </div>
      </div>

      <!-- Features Section -->
      <div class="features-section">
        <div class="features-title">✨ Ce que vous pouvez faire avec Lengo360</div>
        <div class="features-grid">
          <div class="feature-item">
            <span class="feature-icon">📊</span> Gestion financière complète
          </div>
          <div class="feature-item">
            <span class="feature-icon">👥</span> CRM & Prospects
          </div>
          <div class="feature-item">
            <span class="feature-icon">📄</span> Facturation automatisée
          </div>
          <div class="feature-item">
            <span class="feature-icon">📦</span> Gestion des stocks
          </div>
          <div class="feature-item">
            <span class="feature-icon">🤝</span> Collaboration d'équipe
          </div>
          <div class="feature-item">
            <span class="feature-icon">📈</span> Rapports & Analyses
          </div>
          <div class="feature-item">
            <span class="feature-icon">🔒</span> Sécurité maximale
          </div>
          <div class="feature-item">
            <span class="feature-icon">☁️</span> Cloud & Mobile
          </div>
        </div>
      </div>

      <!-- Support Section -->
      <div class="support-section">
        <div class="support-text">
          Besoin d'aide ? Notre équipe est là pour vous accompagner
        </div>
        <a href="mailto:support@lengo360.com" class="support-link">
          📧 Contactez le support
        </a>
      </div>

      <p class="intro-text" style="margin-top: 30px; text-align: center; font-size: 14px;">
        Nous vous souhaitons une excellente expérience sur Lengo360 !
      </p>
    </div>

    <!-- Footer -->
    <div class="email-footer">
      <div class="footer-text">
        <strong>Lengo360</strong> - Votre partenaire de gestion d'entreprise<br>
        Une solution complète pour piloter votre activité en toute simplicité
      </div>

      <div class="footer-links">
        <a href="${loginUrl}" class="footer-link">Tableau de bord</a>
        <span style="color: #475569;">•</span>
        <a href="#" class="footer-link">Centre d'aide</a>
        <span style="color: #475569;">•</span>
        <a href="#" class="footer-link">Conditions d'utilisation</a>
      </div>

      <div class="divider" style="background: linear-gradient(to right, transparent, #334155, transparent);"></div>

      <div class="footer-text" style="font-size: 12px; margin-top: 20px;">
        © ${new Date().getFullYear()} Lengo360. Tous droits réservés.<br>
        Cet e-mail est confidentiel et destiné exclusivement à ${email}
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
};
