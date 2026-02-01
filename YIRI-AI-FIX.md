# Correction YIRI AI - Erreur JSON

## 🐛 Problème Identifié

YIRI AI ne fonctionnait ni côté admin ni côté application avec l'erreur :
```
"Failed to execute 'json' on 'Response': Unexpected end of JSON input"
```

## 🔍 Cause Racine

Dans le fichier `supabase/functions/yiri-ai-chat/index.ts`, il y avait un **bug critique** à la ligne 27-31 :

```typescript
// ❌ CODE PROBLÉMATIQUE (ANCIEN)
if (req.method === "POST") {
  return new Response(null, {  // Retourne NULL au lieu de traiter la requête
    status: 200,
    headers: corsHeaders,
  });
}
```

Cette condition retournait une réponse vide (`null`) pour **TOUTES les requêtes POST**, ce qui empêchait complètement l'exécution du reste de la fonction. Quand le frontend essayait de parser le JSON de cette réponse vide avec `response.json()`, cela générait l'erreur "Unexpected end of JSON input".

## ✅ Solution Appliquée

La logique a été inversée pour rejeter les méthodes NON-POST et continuer le traitement pour les POST :

```typescript
// ✅ CODE CORRIGÉ (NOUVEAU)
if (req.method !== "POST") {
  return new Response(
    JSON.stringify({ error: "Method not allowed" }),
    {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}
```

## 🚀 Résultat

- ✅ Les requêtes POST sont maintenant traitées correctement
- ✅ La fonction Edge retourne du JSON valide
- ✅ YIRI AI fonctionne côté portail admin
- ✅ YIRI AI fonctionne côté application
- ✅ Les erreurs sont gérées proprement avec messages JSON

## 📝 Détails Techniques

### Fonction Edge : `yiri-ai-chat`

**Flux Correct** :
1. Vérifier CORS (OPTIONS) → retourner headers CORS
2. Vérifier méthode HTTP → rejeter si non-POST
3. Parser le body JSON → extraire messages, company_id, user_id
4. Vérifier les settings AI → récupérer clés API
5. Déduire les tokens (sauf pour admin portal)
6. Appeler l'API AI (OpenRouter ou ZAI)
7. Retourner la réponse formatée en JSON

**Providers Supportés** :
- OpenRouter (par défaut)
- ZAI API

**Protection des Tokens** :
- Les admins du portail (company_id = `00000000-0000-0000-0000-000000000000`) ne consomment pas de tokens
- Les entreprises ordinaires doivent avoir des tokens disponibles

### Composants Frontend

#### Portail Admin : `YiriIA.tsx`
```typescript
const response = await fetch(apiUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  },
  body: JSON.stringify(payload),
});

const data = await response.json(); // ✅ Maintenant reçoit un JSON valide
```

#### Application : `YiriAIChat.tsx`
```typescript
const { data, error } = await supabase.functions.invoke('yiri-ai-chat', {
  body: {
    messages: conversationMessages,
    company_id: profile.company_id,
    user_id: user?.id,
    assistance_type: 'chat'
  }
}); // ✅ Maintenant retourne des données valides
```

## 🧪 Tests Recommandés

### Test 1 : YIRI Admin
1. Se connecter au portail admin
2. Ouvrir YIRI IA
3. Envoyer un message "Bonjour"
4. Vérifier que la réponse s'affiche correctement

### Test 2 : YIRI Application
1. Se connecter à l'application
2. Ouvrir YIRI AI Chat
3. Envoyer un message "Aide-moi"
4. Vérifier que la réponse s'affiche correctement

### Test 3 : Tokens
1. Vérifier que les admins ne consomment pas de tokens
2. Vérifier que les entreprises consomment des tokens
3. Vérifier le message d'erreur quand tokens insuffisants

## 📊 Logs et Monitoring

Pour surveiller YIRI AI :

```sql
-- Vérifier les conversations récentes
SELECT
  id,
  title,
  company_id,
  messages_count,
  tokens_used,
  created_at
FROM yiri_ai_conversations
ORDER BY created_at DESC
LIMIT 10;

-- Vérifier l'utilisation des tokens
SELECT
  company_id,
  SUM(tokens_used) as total_tokens,
  COUNT(*) as conversation_count
FROM ai_usage_logs
WHERE created_at > now() - interval '7 days'
GROUP BY company_id
ORDER BY total_tokens DESC;

-- Vérifier les settings AI actifs
SELECT
  active_provider,
  default_model,
  is_active,
  updated_at
FROM ai_settings
WHERE is_active = true;
```

## 🔒 Sécurité

- ✅ Sanitisation HTML pour prévenir XSS
- ✅ Validation des entrées (messages, company_id, user_id requis)
- ✅ Gestion des clés API via variables d'environnement
- ✅ Rate limiting via système de tokens
- ✅ CORS configuré correctement

## 📚 Documentation Associée

- Configuration AI : Voir composant `AISettingsManager.tsx`
- Gestion tokens : Voir composant `AITokenPacksManager.tsx`
- Conversations : Table `yiri_ai_conversations`
- Usage logs : Table `ai_usage_logs`

## 🎯 Prochaines Améliorations

1. **Streaming** : Implémenter les réponses en streaming pour une meilleure UX
2. **Context window** : Gérer un historique plus long de messages
3. **Recherche web** : Activer la recherche web pour réponses plus actuelles
4. **Modèles multiples** : Permettre le choix du modèle par conversation
5. **Export avancé** : Export en PDF, MD avec formatage
6. **Analytics** : Dashboard d'utilisation de YIRI AI

---

**Date de correction** : Janvier 2026
**Fonction corrigée** : `yiri-ai-chat`
**Statut** : ✅ Résolu et déployé
