# 🤖 JohoAI (情報) — Assistant de Veille Tech Intelligent

JohoAI est un chatbot Telegram conçu pour automatiser la veille technologique des développeurs. Il agrège les actualités de sources majeures, les synthétise via une IA locale et permet une interaction conversationnelle sécurisée.

---

## 🏗️ Choix Techniques & Architecture

Le projet repose sur une architecture **"Local-First"**, privilégiant la confidentialité et la réduction des coûts opérationnels.

### 1. Moteur d'IA : Ollama (Modèle Llama 3.2)
* **Pourquoi ?** Contrairement à l'API OpenAI, Ollama permet de faire tourner des modèles de langage (LLM) en local. 
* **Impact :** Confidentialité totale des données utilisateurs et coût d'inférence nul après l'installation initiale.

### 2. Base de Données : SQLite (better-sqlite3)
* **Pourquoi ?** Pour un bot Telegram, une base de données relationnelle légère suffit largement. `better-sqlite3` offre les meilleures performances synchrones pour Node.js.
* **Usage :** Stockage des préférences utilisateurs, historique des articles envoyés pour éviter les doublons, et statistiques globales.

### 3. Sources de Données : API Dev.to & Hacker News
* **Pourquoi ?** Dev.to fournit du contenu axé "tutoriel/expérience" tandis que Hacker News couvre les tendances brutes et les débats de fond.

### 4. Planification : Node-cron
* **Pourquoi ?** Automatise le "push" d'informations toutes les 3 heures sans intervention manuelle, transformant le bot passif en un véritable agent proactif.

---

## 🚀 Installation et Lancement

### Prérequis
* **Node.js** (v18 ou supérieur)
* **Ollama** installé et configuré sur votre machine.
* Un **Token de Bot Telegram** (obtenu via @BotFather).

### 1. Configuration de l'IA (Ollama)
**Assurez-vous qu'Ollama tourne et téléchargez le modèle utilisé par défaut** :
```bash
ollama run llama3.2:3b
```
### 2. Installation du projet
**Installation des dépendances**
```bash
npm install
```
### 3. Variables d'Environnement
**Complétez les informations du .env.exemple à la racine du projet** :
```bash
TELEGRAM_TOKEN=votre_token_ici
OLLAMA_URL=http://localhost:11434
MODEL=llama3.2:3b
ADMIN_IDS=votre_id_telegram_pour_les_stats
```

### 4. Lancement
**Démarrage du bot**
```bash
npm start
```

## 🛠️ Fonctionnalités Clés
**Filtrage Intelligent** : Un classifieur IA vérifie si les questions posées sont liées à l'IT avant de répondre.

**Résumé Automatique** : Les articles longs sont résumés en 2-3 phrases percutantes dans la langue de l'utilisateur.

**Gestion des Préférences** : /add <topic> permet de s'abonner à des mots-clés spécifiques.

**Protection anti-profanité** : Filtrage des entrées malveillantes ou insultantes.

## 📊 Indicateurs de Performance (KPI)
**Le bot suit automatiquement** :

Le nombre d'utilisateurs actifs mensuels (MAU).

Le volume d'articles distribués sur 24h / 7j.

Le top 5 des sujets les plus suivis par la communauté.

## Licence
Contributeurs : [Yannis MANICORD](https://github.com/0x7manny),[Gaspard DUQUENNE](https://github.com/duquennegaspard-cmyk),[Amed Bakayoko](https://github.com/amd1-7).