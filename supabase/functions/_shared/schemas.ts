/**
 * Zod validation schemas for Edge Functions
 * Provides type-safe server-side validation
 */

import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// ============================================================================
// Basic Types
// ============================================================================

export const EmailSchema = z.string()
  .email('Email invalide')
  .max(255, 'Email trop long')
  .toLowerCase()
  .trim();

export const PhoneSchema = z.string()
  .regex(/^\+?[1-9]\d{1,14}$/, 'Numéro de téléphone invalide')
  .optional();

export const UUIDSchema = z.string()
  .uuid('UUID invalide');

export const CurrencySchema = z.enum(['USD', 'EUR', 'GNF', 'XOF', 'MAD', 'XAF']);

export const PasswordSchema = z.string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .max(128, 'Le mot de passe est trop long');

// ============================================================================
// Authentication Schemas
// ============================================================================

export const LoginSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  remember_me: z.boolean().optional(),
});

export const PortalAdminLoginSchema = z.object({
  username: z.string()
    .min(3, 'Le nom d\'utilisateur doit contenir au moins 3 caractères')
    .max(50, 'Le nom d\'utilisateur est trop long')
    .trim(),
  password: PasswordSchema,
});

export const RegistrationSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  full_name: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(100, 'Le nom est trop long')
    .trim(),
  company_name: z.string()
    .min(2, 'Le nom de l\'entreprise doit contenir au moins 2 caractères')
    .max(200, 'Le nom de l\'entreprise est trop long')
    .trim(),
  phone: PhoneSchema,
  country: z.string().length(2, 'Code pays invalide').optional(),
});

export const PasswordResetSchema = z.object({
  email: EmailSchema,
});

export const MFAVerificationSchema = z.object({
  user_id: UUIDSchema,
  code: z.string().length(6, 'Le code doit contenir 6 chiffres'),
});

// ============================================================================
// Payment Schemas
// ============================================================================

export const PaymentSchema = z.object({
  amount: z.number()
    .positive('Le montant doit être positif')
    .max(1000000000, 'Montant trop élevé')
    .finite('Montant invalide'),
  currency: CurrencySchema,
  email: EmailSchema,
  description: z.string().max(500, 'Description trop longue').optional(),
  invoice_id: UUIDSchema.optional(),
  customer_id: UUIDSchema.optional(),
});

export const NetworkPackPaymentSchema = z.object({
  pack_id: UUIDSchema,
  currency: CurrencySchema,
});

export const SubscriptionPaymentSchema = z.object({
  plan_id: UUIDSchema,
  billing_cycle: z.enum(['monthly', 'annual']),
  currency: CurrencySchema,
});

// ============================================================================
// Invoice Schemas
// ============================================================================

export const InvoiceItemSchema = z.object({
  description: z.string()
    .min(1, 'La description est requise')
    .max(500, 'Description trop longue'),
  quantity: z.number()
    .positive('La quantité doit être positive')
    .int('La quantité doit être un entier')
    .max(10000, 'Quantité trop élevée'),
  unit_price: z.number()
    .positive('Le prix unitaire doit être positif')
    .finite('Prix invalide'),
  tax_rate: z.number()
    .min(0, 'Le taux de taxe ne peut pas être négatif')
    .max(100, 'Le taux de taxe ne peut pas dépasser 100%')
    .optional(),
});

export const InvoiceSchema = z.object({
  customer_id: UUIDSchema,
  currency: CurrencySchema,
  due_date: z.string().datetime('Date invalide'),
  items: z.array(InvoiceItemSchema)
    .min(1, 'Au moins un article est requis')
    .max(100, 'Trop d\'articles'),
  notes: z.string().max(1000, 'Notes trop longues').optional(),
  discount_amount: z.number().min(0).optional(),
});

// ============================================================================
// Contact & Communication Schemas
// ============================================================================

export const ContactFormSchema = z.object({
  name: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(100, 'Le nom est trop long')
    .trim(),
  email: EmailSchema,
  subject: z.string()
    .min(5, 'Le sujet doit contenir au moins 5 caractères')
    .max(200, 'Le sujet est trop long')
    .trim(),
  message: z.string()
    .min(10, 'Le message doit contenir au moins 10 caractères')
    .max(5000, 'Le message est trop long')
    .trim(),
  phone: PhoneSchema,
  company: z.string().max(200).optional(),
});

export const SMSSchema = z.object({
  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Numéro de téléphone invalide'),
  message: z.string()
    .min(1, 'Le message ne peut pas être vide')
    .max(1600, 'Le message est trop long'),
});

export const EmailSchema_Send = z.object({
  to: z.union([
    EmailSchema,
    z.array(EmailSchema).min(1, 'Au moins un destinataire est requis')
  ]),
  subject: z.string()
    .min(1, 'Le sujet est requis')
    .max(200, 'Le sujet est trop long'),
  body: z.string()
    .min(1, 'Le corps du message est requis')
    .max(100000, 'Le corps du message est trop long'),
  from_email: EmailSchema.optional(),
  reply_to: EmailSchema.optional(),
  attachments: z.array(z.object({
    filename: z.string(),
    content: z.string(),
    type: z.string(),
  })).optional(),
});

// ============================================================================
// Document Schemas
// ============================================================================

export const DocumentPurchaseSchema = z.object({
  template_id: UUIDSchema,
  currency: CurrencySchema,
});

// ============================================================================
// AI Schemas
// ============================================================================

export const AIAssistanceSchema = z.object({
  message: z.string()
    .min(1, 'Le message ne peut pas être vide')
    .max(10000, 'Le message est trop long'),
  context_type: z.enum([
    'general',
    'accounting',
    'invoice',
    'quote',
    'customer',
    'project',
    'hr',
    'legal',
    'receipt_scan'
  ]).optional(),
  context_data: z.record(z.unknown()).optional(),
});

export const ReceiptExtractionSchema = z.object({
  image_url: z.string().url('URL invalide'),
  file_type: z.enum(['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']),
});

// ============================================================================
// Validation Helper
// ============================================================================

/**
 * Validate request data against a schema
 * Returns typed data or error details
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string; details: string[] } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const details = result.error.errors.map(e => {
    const path = e.path.length > 0 ? `${e.path.join('.')}: ` : '';
    return `${path}${e.message}`;
  });

  return {
    success: false,
    error: 'Validation failed',
    details
  };
}

/**
 * Sanitize string input to prevent XSS
 */
export function sanitizeString(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove < and >
    .substring(0, 10000); // Limit length
}

/**
 * Validate and sanitize email
 */
export function validateEmail(email: string): string | null {
  const result = EmailSchema.safeParse(email);
  return result.success ? result.data : null;
}
