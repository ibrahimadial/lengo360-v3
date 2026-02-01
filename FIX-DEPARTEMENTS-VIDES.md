# Correction : Départements non affichés

## Problème identifié

Certaines entreprises n'avaient aucun département affiché dans la page "Gestion des départements", car :
- Les entreprises créées avant la mise en place du système automatique n'avaient pas de départements
- Le trigger de création automatique ne s'appliquait qu'aux nouvelles entreprises

## Solution implémentée

### 1. Création automatique au chargement (src/components/hr/DepartmentManagement.tsx:48-76)

Lorsqu'un utilisateur ouvre la page "Gestion des départements" :
- Le système vérifie si l'entreprise a des départements
- Si aucun département n'existe, il les crée automatiquement (40 départements)
- Les départements sont ensuite affichés immédiatement

```typescript
// Si aucun département n'existe, les créer automatiquement
if (!data || data.length === 0) {
  const { data: result } = await supabase
    .rpc('rpc_create_departments_for_my_company');

  if (result?.success) {
    // Recharger les départements après création
    // ...
  }
}
```

### 2. Bouton de création manuelle

Ajout d'un bouton vert **"Créer les 40 départements"** :
- Visible uniquement si l'entreprise a moins de 15 départements
- Permet de créer/compléter les départements manuellement
- Affiche le nombre de départements créés après l'opération

### 3. Message informatif si aucun département

Amélioration du message d'absence de départements :
- **Si aucun département existe** : Message avec bouton de création
- **Si départements filtrés** : Message indiquant que c'est dû aux filtres de recherche

### 4. Fonctions SQL ajoutées

#### `ensure_company_has_departments(company_uuid)`
Vérifie et crée les départements si manquants pour une entreprise donnée.

#### `rpc_create_departments_for_my_company()`
Fonction RPC accessible depuis le frontend pour créer les départements :
- Récupère automatiquement le company_id de l'utilisateur connecté
- Crée les 40 départements prédéfinis
- Retourne le nombre de départements créés

```sql
RETURNS json: {
  success: boolean,
  departments_before: integer,
  departments_after: integer,
  departments_created: integer
}
```

## Départements créés automatiquement

**40 départements prédéfinis** couvrant tous les besoins :

1. Direction Générale
2. Ressources Humaines
3. Comptabilité/Finance
4. Commercial/Ventes
5. Marketing
6. Production
7. Achats
8. Logistique
9. Informatique/IT
10. Service Client
11. Recherche & Développement
12. Qualité
13. Administration
14. Juridique
15. Communication
16. Relations Publiques
17. Sécurité
18. Maintenance
19. Audit Interne
20. Contrôle de Gestion
21. Formation
22. HSE
23. Export/Import
24. Gestion de Projets
25. Innovation
26. Support Technique
27. Relations Clients
28. Développement Commercial
29. E-commerce
30. Data/Analytics
31. Design/Créatif
32. Conformité
33. Trésorerie
34. Fiscalité
35. Réception/Accueil
36. Méthodes
37. Planning
38. Bureau d'Études
39. SAV
40. Expédition
41. Réception Marchandises
42. Paie
43. Facturation
44. Contentieux

## Résultat

- **Création automatique** : Les départements sont créés dès l'ouverture de la page
- **Création manuelle** : Bouton disponible pour forcer la création
- **Interface claire** : Messages explicites pour guider l'utilisateur
- **Pas d'interruption** : Le processus est transparent pour l'utilisateur

## Comment tester

1. Connectez-vous avec un compte d'une entreprise sans départements
2. Allez dans **RH > Gestion des Départements**
3. Les départements seront créés automatiquement
4. Ou cliquez sur le bouton vert "Créer les 40 départements"
5. Les 40 départements apparaissent immédiatement

## Migration

Fichier de migration créé : `add_create_departments_if_missing_function.sql`
- Ajoute les fonctions `ensure_company_has_departments()` et `rpc_create_departments_for_my_company()`
- Compatible avec toutes les entreprises existantes
- Pas de downtime requis
