# 🛡️ Guide Antivirus: Bitdefender Cloud & Wazuh

**Date**: 20 janvier 2026
**Version**: 1.0
**Statut**: ✅ Disponible dans le portail admin

---

## 📋 Vue d'ensemble

Lengo360 supporte maintenant **8 solutions antivirus** différentes, incluant :

### Solutions Existantes
1. **ClamAV REST API** - Antivirus open-source local/docker
2. **ClamAV Cloud** - Version cloud de ClamAV
3. **Cloudmersive** - API antivirus cloud avec heuristiques avancées
4. **VirusTotal** - Scanning multi-moteurs (70+ engines)
5. **MetaDefender** - Protection multi-moteurs avec sanitization
6. **Custom** - Point de terminaison personnalisé

### 🆕 Nouveaux Providers

#### 7. Bitdefender Cloud
**Type**: Solution antivirus enterprise professionnelle

#### 8. Wazuh Security Platform
**Type**: Plateforme de sécurité open-source

---

## 🔵 Bitdefender Cloud

### Description

Bitdefender GravityZone Cloud est une solution antivirus enterprise leader du marché avec un taux de détection de 99.9% et des capacités d'analyse comportementale avancées.

### Caractéristiques Principales

#### 🛡️ Protection Avancée
- **Real-time scanning** - Scan en temps réel
- **Behavioral analysis** - Analyse comportementale des menaces
- **Ransomware protection** - Protection anti-ransomware spécialisée
- **Advanced threat detection** - Détection avancée des menaces
- **Sandbox analysis** - Analyse en sandbox isolé
- **Machine learning** - IA et apprentissage automatique
- **Zero-day detection** - Détection des menaces zero-day

#### 📊 Spécifications Techniques
- **Taille max fichier**: 200 MB
- **Timeout scan**: 60 secondes
- **Taux de détection**: 99.9%
- **Quota mensuel**: 1,000 scans
- **Coût par scan**: $0.001 USD

#### 🔑 Configuration Requise
- **API Key**: Oui (Bitdefender API Key)
- **Endpoint**: `https://cloud.gravityzone.bitdefender.com/api/v1/scan`
- **Authentication**: Header avec API key

### Comment Obtenir une Clé API

1. **Créer un compte Bitdefender GravityZone**
   - Visitez: https://www.bitdefender.com/business/
   - Inscrivez-vous pour un compte GravityZone Business
   - Choisissez un plan adapté (essai gratuit disponible)

2. **Accéder à la console GravityZone**
   - Connectez-vous à: https://cloud.gravityzone.bitdefender.com
   - Allez dans **Network** → **API Keys**

3. **Générer une clé API**
   - Cliquez sur **+ Add**
   - Nommez votre clé (ex: "Lengo360 File Scanning")
   - Sélectionnez les permissions:
     - ✅ File Scanning
     - ✅ Threat Detection
   - Copiez la clé générée

4. **Configurer dans Lengo360**
   - Portail Admin → Antivirus Management
   - Sélectionnez **Bitdefender Cloud**
   - Cliquez sur **Configure**
   - Collez votre API Key
   - Ajoutez votre endpoint si différent
   - Cliquez sur **Save**
   - Cliquez sur **Activate**

### Tarification

| Plan | Scans/mois | Prix |
|------|------------|------|
| **Starter** | 1,000 | $1.00/mois |
| **Business** | 10,000 | $8.00/mois |
| **Enterprise** | 100,000 | $70.00/mois |
| **Custom** | Illimité | Sur devis |

### Cas d'Usage Recommandés

✅ **Idéal pour**:
- Entreprises nécessitant une protection de niveau enterprise
- Applications avec fichiers sensibles (documents financiers, RH)
- Conformité réglementaire stricte (HIPAA, PCI-DSS)
- Besoin de protection anti-ransomware
- Applications critiques nécessitant 99.9% de détection

❌ **Moins adapté pour**:
- Petits budgets (solutions gratuites disponibles)
- Volume très élevé de scans (coût proportionnel)
- Applications non critiques

### Documentation Officielle

📚 **Documentation API**: https://www.bitdefender.com/business/support/en/77209-128270-gravityzone-api.html

---

## 🟢 Wazuh Security Platform

### Description

Wazuh est une plateforme de sécurité open-source complète qui intègre la détection de malware, la surveillance de l'intégrité des fichiers, la détection d'intrusion et bien plus encore.

### Caractéristiques Principales

#### 🔍 Capacités de Sécurité
- **File integrity monitoring** - Surveillance intégrité des fichiers (FIM)
- **Malware detection** - Détection de malware via ClamAV intégré
- **Rootkit detection** - Détection de rootkits
- **Vulnerability detection** - Détection de vulnérabilités
- **Threat intelligence** - Intelligence sur les menaces
- **Log analysis** - Analyse de logs centralisée
- **Compliance monitoring** - Surveillance conformité (PCI-DSS, HIPAA, GDPR)
- **Incident response** - Réponse aux incidents automatisée

#### 🔄 Intégrations
- **ClamAV intégré** - Moteur antivirus ClamAV embarqué
- **VirusTotal intégré** - Intégration native avec VirusTotal
- **MISP** - Intégration avec MISP Threat Intelligence
- **SIEM** - Compatible avec solutions SIEM

#### 📊 Spécifications Techniques
- **Taille max fichier**: 100 MB
- **Timeout scan**: 45 secondes
- **Quota mensuel**: Illimité (self-hosted)
- **Coût par scan**: $0 (open-source)
- **Open Source**: ✅ Oui (GPLv2)

#### 🔑 Configuration Requise
- **API Token**: Oui (Wazuh API Token)
- **Endpoint**: Votre instance Wazuh (ex: `https://your-wazuh.com/api/scan`)
- **Authentication**: Bearer token

### Installation de Wazuh

#### Option 1: Cloud (Recommandé)

1. **Wazuh Cloud**
   - Visitez: https://wazuh.com/cloud/
   - Créez un compte gratuit (14 jours d'essai)
   - Déployez votre cluster Wazuh
   - Endpoint fourni automatiquement

#### Option 2: Self-Hosted (Gratuit)

1. **Prérequis**
   - Serveur Linux (Ubuntu 20.04+ recommandé)
   - 4 GB RAM minimum (8 GB recommandé)
   - 50 GB espace disque
   - Docker installé (optionnel)

2. **Installation avec Docker**
   ```bash
   # Cloner le repo
   git clone https://github.com/wazuh/wazuh-docker.git
   cd wazuh-docker/single-node

   # Démarrer Wazuh
   docker-compose up -d

   # Accéder à l'interface web
   # https://localhost:443
   # Utilisateur: admin
   # Mot de passe: check logs
   ```

3. **Installation traditionnelle**
   ```bash
   # Ubuntu/Debian
   curl -s https://packages.wazuh.com/key/GPG-KEY-WAZUH | apt-key add -
   echo "deb https://packages.wazuh.com/4.x/apt/ stable main" | tee /etc/apt/sources.list.d/wazuh.list
   apt-get update
   apt-get install wazuh-manager wazuh-api
   ```

### Configuration de l'API Wazuh

1. **Générer un token API**
   ```bash
   # Se connecter au serveur Wazuh
   curl -u admin:password -k -X POST "https://your-wazuh:55000/security/user/authenticate"
   ```

2. **Créer un utilisateur API dédié**
   ```bash
   # Créer un utilisateur pour Lengo360
   curl -k -X POST "https://your-wazuh:55000/security/users" \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "username": "lengo360",
       "password": "your-secure-password"
     }'
   ```

3. **Configurer les permissions**
   - Connectez-vous à l'interface Wazuh
   - Allez dans **Security** → **Roles**
   - Créez un rôle "File Scanner" avec permissions:
     - `agents:read`
     - `syscheck:read`
     - `rootcheck:read`

### Configuration dans Lengo360

1. **Accéder au portail admin**
   - Portail Admin → Antivirus Management
   - Sélectionnez **Wazuh Security Platform**

2. **Configurer les paramètres**
   - **API Endpoint**: `https://your-wazuh-instance.com/api/scan`
   - **API Token**: Votre token d'authentification
   - **Max File Size**: 100 MB (ajustable)
   - **Scan Timeout**: 45 secondes

3. **Activer le provider**
   - Cliquez sur **Save**
   - Cliquez sur **Activate**

### Tarification

| Option | Coût | Limitations |
|--------|------|-------------|
| **Wazuh Cloud** | $0.50/agent/mois | 14 jours gratuits |
| **Self-Hosted** | Gratuit | Infrastructure requise |
| **Enterprise** | Sur devis | Support premium |

### Cas d'Usage Recommandés

✅ **Idéal pour**:
- Organisations nécessitant une solution complète de sécurité
- Conformité réglementaire (PCI-DSS, HIPAA, SOC 2, GDPR)
- Monitoring continu de l'infrastructure
- Organisations avec équipe DevSecOps
- Besoin de solution 100% open-source
- Budget limité mais besoins avancés
- Intégration avec SIEM existant

✅ **Avantages uniques**:
- Gratuit et open-source
- Pas de limite de scans
- Surveillance complète (pas seulement antivirus)
- Détection d'intrusion intégrée
- Conformité réglementaire native
- Communauté active

❌ **Moins adapté pour**:
- Petites entreprises sans équipe IT
- Besoin de solution 100% cloud sans maintenance
- Applications très simples (overkill)

### Documentation Officielle

📚 **Documentation**: https://documentation.wazuh.com/
📚 **Détection Malware**: https://documentation.wazuh.com/current/user-manual/capabilities/malware-detection/
📚 **API Reference**: https://documentation.wazuh.com/current/user-manual/api/reference.html

---

## 🎯 Comparaison des Solutions

### Tableau Comparatif

| Feature | Bitdefender Cloud | Wazuh | ClamAV | VirusTotal |
|---------|-------------------|-------|---------|------------|
| **Type** | Enterprise | Open Source | Open Source | Multi-engine |
| **Coût** | $0.001/scan | Gratuit | Gratuit | Variable |
| **Taux détection** | 99.9% | ~98% | ~95% | 99%+ |
| **Max file size** | 200 MB | 100 MB | 100 MB | 650 MB |
| **Real-time** | ✅ | ✅ | ✅ | ✅ |
| **Ransomware** | ✅ | ✅ | ❌ | ✅ |
| **ML/AI** | ✅ | ❌ | ❌ | ✅ |
| **FIM** | ❌ | ✅ | ❌ | ❌ |
| **SIEM** | ❌ | ✅ | ❌ | ❌ |
| **Self-hosted** | ❌ | ✅ | ✅ | ❌ |
| **Cloud** | ✅ | ✅ | ✅ | ✅ |
| **Support** | Premium | Community | Community | Email |

### Recommandations par Scénario

#### 🏢 Grande Entreprise
**Recommandation**: Bitdefender Cloud + Wazuh
- Bitdefender pour l'antivirus de pointe
- Wazuh pour la surveillance complète et conformité

#### 🏪 PME avec Budget
**Recommandation**: Cloudmersive ou ClamAV Cloud
- Bon équilibre coût/performance
- Facile à configurer

#### 💰 Startup Budget Limité
**Recommandation**: Wazuh (self-hosted)
- Gratuit et puissant
- Évolutif avec la croissance

#### 🔒 Haute Sécurité / Finance
**Recommandation**: Bitdefender Cloud
- Taux de détection maximal (99.9%)
- Protection ransomware avancée
- Support enterprise

#### 🔬 Recherche / Analyse
**Recommandation**: VirusTotal
- Multi-moteurs (70+ engines)
- Rapports détaillés
- Base de données mondiale

---

## 📚 Configuration dans le Portail Admin

### Accès au Module Antivirus

1. **Se connecter au portail admin**
   - URL: `https://votre-domaine.com/portal`
   - Email: admin du portail
   - Mot de passe: votre mot de passe

2. **Naviguer vers Antivirus Management**
   - Menu latéral → **Security**
   - Cliquez sur **Antivirus Management**

### Interface de Gestion

#### Onglet "Providers"

L'onglet Providers affiche tous les fournisseurs antivirus disponibles sous forme de cartes :

**Informations affichées**:
- ✅ Nom du provider
- ✅ Statut (Active/Inactive)
- ✅ Santé du service (Healthy/Degraded/Down)
- ✅ Fonctionnalités disponibles
- ✅ Taille max de fichier
- ✅ Usage mensuel (si quota défini)
- ✅ Boutons Configure/Activate

**Fonctionnalités Bitdefender affichées**:
- ✅ Real-time scanning
- ✅ Behavioral analysis
- ✅ Ransomware protection
- ✅ 99.9% detection rate
- ✅ Max 200MB

**Fonctionnalités Wazuh affichées**:
- ✅ Real-time scanning
- ✅ File integrity monitoring
- ✅ Threat intelligence
- ✅ Open Source
- ✅ Max 100MB

#### Configurer un Provider

1. Cliquez sur **Configure** sur la carte du provider
2. Modal de configuration s'ouvre avec :
   - API Endpoint (pré-rempli)
   - API Key/Token
   - Scan on Upload (toggle)
   - Auto Quarantine (toggle)
   - Max File Size
   - Scan Timeout
   - Notification Emails
   - Monthly Quota
3. Remplissez les champs requis
4. Cliquez sur **Save**

#### Activer un Provider

1. Après configuration, cliquez sur **Activate**
2. Le provider actuel sera désactivé automatiquement
3. Le nouveau provider devient actif
4. Toutes les analyses utiliseront ce provider

#### Onglet "Scan History"

Affiche l'historique de tous les scans effectués :
- Nom du fichier
- Statut (Clean/Infected/Error)
- Menace détectée (si applicable)
- Action prise (Allowed/Quarantined/Deleted)
- Date/Heure
- Durée du scan

#### Onglet "Quarantine"

Liste tous les fichiers en quarantaine :
- Nom du fichier original
- Nom de la menace
- Sévérité (Critical/High/Medium/Low)
- Statut de révision (Pending/Reviewed/Released/Deleted)
- Date de quarantaine
- Actions (Review/Delete/Restore)

---

## 🔧 Intégration avec scan-file-antivirus

La fonction Edge `scan-file-antivirus` s'adapte automatiquement au provider actif.

### Fonctionnement

```typescript
// L'Edge Function détecte automatiquement le provider actif
const { data: settings } = await supabase
  .from('antivirus_settings')
  .select('*')
  .eq('enabled', true)
  .single();

// Adapte la requête selon le provider
switch(settings.provider) {
  case 'bitdefender_cloud':
    // API call spécifique à Bitdefender
    break;
  case 'wazuh':
    // API call spécifique à Wazuh
    break;
  // ... autres providers
}
```

### Support Multi-Provider

Tous les providers utilisent la même interface dans Lengo360 :
- Upload de fichier → Scan automatique
- Résultat unifié (Clean/Infected)
- Quarantaine automatique si configuré
- Notifications si configuré

---

## 🛠️ Dépannage

### Bitdefender Cloud

**Erreur: "API Key Invalid"**
```
Solution:
1. Vérifiez que la clé API est correcte
2. Vérifiez les permissions de la clé
3. Régénérez la clé si nécessaire
```

**Erreur: "Quota Exceeded"**
```
Solution:
1. Vérifiez votre usage mensuel dans le portail
2. Augmentez votre plan Bitdefender
3. Attendez le reset mensuel
```

**Erreur: "File Too Large"**
```
Solution:
1. Max 200MB pour Bitdefender
2. Compressez le fichier ou utilisez VirusTotal (650MB)
```

### Wazuh

**Erreur: "Cannot Connect to Wazuh"**
```
Solution:
1. Vérifiez que Wazuh est démarré: docker ps
2. Vérifiez l'URL de l'endpoint
3. Vérifiez le firewall (port 55000)
```

**Erreur: "Authentication Failed"**
```
Solution:
1. Régénérez le token API
2. Vérifiez la date d'expiration du token
3. Vérifiez les permissions de l'utilisateur
```

**Erreur: "Service Unavailable"**
```
Solution:
1. Vérifiez les ressources serveur (RAM/CPU)
2. Redémarrez Wazuh: docker-compose restart
3. Vérifiez les logs: docker logs wazuh-manager
```

---

## 📈 Métriques et Monitoring

### Dashboard Antivirus

Le portail admin affiche :
- ✅ Nombre total de scans (aujourd'hui/mois)
- ✅ Menaces détectées (aujourd'hui/mois)
- ✅ Fichiers en quarantaine
- ✅ Santé des providers
- ✅ Usage du quota mensuel
- ✅ Coût estimé (providers payants)

### Alertes Automatiques

Notifications par email configurables pour :
- ✅ Menace détectée (virus/malware)
- ✅ Quota mensuel atteint (80%)
- ✅ Provider down/degraded
- ✅ Fichier quarantainé nécessitant révision

---

## 🎉 Conclusion

Lengo360 offre maintenant **8 solutions antivirus** différentes adaptées à tous les besoins :

### Nouveaux Ajouts

✅ **Bitdefender Cloud** - Protection enterprise de pointe (99.9%)
✅ **Wazuh** - Plateforme sécurité complète open-source

### Flexibilité Maximale

- Changez de provider en 1 clic
- Configuration centralisée
- Interface unifiée
- Historique complet
- Quarantaine automatique

### Prochaines Étapes

1. Choisissez votre provider selon vos besoins
2. Configurez les API keys
3. Activez le provider
4. Testez avec un fichier EICAR
5. Configurez les notifications

---

**Questions ou Support** : support@lengo360.com
**Documentation complète** : https://docs.lengo360.com/antivirus

---

**Dernière mise à jour** : 20 janvier 2026
**Version** : 1.0
