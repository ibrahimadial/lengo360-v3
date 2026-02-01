# Activation/Désactivation des départements par défaut

## Modification apportée

Les départements marqués comme "Par défaut" peuvent maintenant être désactivés/activés, comme les départements personnalisés.

## Changements effectués

### 1. Fonction `handleToggleActive` (lignes 217-239)

**Avant** : La fonction bloquait toute tentative de désactivation des départements par défaut
```typescript
if (department.is_default) {
  alert('Impossible de désactiver un département par défaut');
  return;
}
```

**Après** : La fonction permet la désactivation mais affiche un message de confirmation plus explicite
```typescript
const message = department.is_default
  ? `Êtes-vous sûr de vouloir ${action} le département par défaut "${department.name}" ?`
  : `Êtes-vous sûr de vouloir ${action} le département "${department.name}" ?`;
```

### 2. Affichage des boutons (lignes 505-536)

**Avant** : Les boutons Activer/Désactiver et Supprimer étaient cachés pour les départements par défaut
```typescript
{!dept.is_default && (
  <>
    <button>Activer/Désactiver</button>
    <button>Supprimer</button>
  </>
)}
```

**Après** : Le bouton Activer/Désactiver est toujours visible, seul le bouton Supprimer reste protégé
```typescript
<button>Activer/Désactiver</button>  {/* Visible pour tous */}

{!dept.is_default && (
  <button>Supprimer</button>  {/* Visible uniquement pour les personnalisés */}
)}
```

## Comportement final

### Pour les départements par défaut (is_default = true)
- **Modifier** : ✅ Disponible
- **Activer/Désactiver** : ✅ Disponible (avec confirmation explicite)
- **Supprimer** : ❌ Bloqué (protection conservée)

### Pour les départements personnalisés (is_default = false)
- **Modifier** : ✅ Disponible
- **Activer/Désactiver** : ✅ Disponible
- **Supprimer** : ✅ Disponible

## Cas d'usage

Cette modification permet aux entreprises de :
- Désactiver temporairement des départements par défaut qui ne sont pas utilisés
- Réduire l'encombrement visuel dans l'interface
- Masquer les départements non pertinents sans les supprimer
- Réactiver facilement ces départements plus tard si besoin

## Protection maintenue

Les départements par défaut ne peuvent toujours pas être supprimés définitivement. Cela garantit :
- L'intégrité de la structure organisationnelle
- La possibilité de réactiver un département désactivé
- L'uniformité des départements standards entre les entreprises

## Exemple de workflow

1. Un utilisateur voit 40 départements par défaut
2. Son entreprise n'utilise que 15 départements
3. Il peut désactiver les 25 départements non utilisés
4. L'interface devient plus claire et organisée
5. Si un jour un département désactivé devient nécessaire, il peut le réactiver

## Confirmation utilisateur

Lors de la désactivation d'un département par défaut, un message explicite s'affiche :
```
Êtes-vous sûr de vouloir désactiver le département par défaut "Nom du département" ?
```

Cela évite les désactivations accidentelles tout en permettant l'action.
