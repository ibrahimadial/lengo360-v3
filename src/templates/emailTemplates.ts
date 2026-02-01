import { getWelcomeEmailTemplate } from './welcomeEmail';

export interface WelcomeEmailParams {
  firstName: string;
  lastName: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
  companyName?: string;
}

export const EmailTemplates = {
  welcome: getWelcomeEmailTemplate,
};

export const sendWelcomeEmail = async (
  companyId: string,
  params: WelcomeEmailParams
) => {
  const htmlContent = getWelcomeEmailTemplate(params);

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        companyId,
        to: params.email,
        subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
        content: `Bonjour ${params.firstName} ${params.lastName},\n\nBienvenue sur Lengo360 !\n\nVoici vos identifiants de connexion :\n\nEmail : ${params.email}\nMot de passe temporaire : ${params.temporaryPassword}\n\nConnectez-vous ici : ${params.loginUrl}\n\nCordialement,\nL'équipe Lengo360`,
        html: htmlContent,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Erreur lors de l'envoi de l'email");
  }

  return await response.json();
};
