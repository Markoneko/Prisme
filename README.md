# Prisme

Une liseuse ePub pour progresser en anglais en lisant. Elle s'installe sur le téléphone depuis le navigateur, sans compte, sans abonnement et sans clé.

## Fonctionnalités

### Lire
- [x] Importer un ePub depuis le téléphone (sans DRM)
- [x] Recevoir un livre par le menu Partager d'Android *(à valider sur téléphone)*
- [x] Signet spectral : un trait de 3 × 20 px descend la marge gauche, du violet au rouge
- [x] Couverture du livre dans la bibliothèque
- [x] Liens du livre : une note de bas de page s'ouvre en fiche, un renvoi emmène à la page, avec retour
- [x] Illustrations en plein écran, avec zoom
- [x] Page actuelle / total, sommaire, reprise là où l'on s'est arrêté
- [x] Menu discret « Aa » : taille, interligne, marges, police
- [x] Écran gardé allumé pendant la lecture (réglable ; relâché après 10 min sans toucher)
- [x] Six fonds de page et contraste du texte réglable
- [x] Sommaire officiel du livre à plusieurs niveaux, ou refait d'après les titres
- [x] Titres reconnus même sans vraies balises
- [x] Point de grammaire du jour, à l'accueil et après la révision
- [x] Ouverture animée, et choix du premier écran (mots, grammaire, bibliothèque)
- [x] Marque-page en touchant le coin en haut à droite
- [x] Mode clair et mode sombre, selon le téléphone

### Comprendre
- [x] Appui long sur un mot : traductions, nature, définition en anglais
- [x] Prononciation américaine en API, syllabe accentuée mise en valeur
- [x] Écoute du mot avec la voix américaine du téléphone
- [x] Expressions et *phrasal verbs* : appui long puis glisser, ou toucher les autres mots dans la fiche
- [x] Sens séparés, classés selon la phrase lue
- [x] Choix du sens, d'un mot dans la phrase traduite, ou de sa propre traduction
- [x] Traduction de la phrase entière

### Retenir
- [x] Mot ajouté aux cartes par défaut, avec sa phrase
- [x] Mots appris dorés dans le texte (réglable)
- [x] À l'ouverture, révision des mots en cours (répétition espacée)
- [x] Retirer un mot pendant la révision ou depuis la liste
- [x] Export CSV, sauvegarde et restauration

### Grammaire
- [x] Un point par jour de lecture, après la révision des mots : règle, exemples, exercices (contenu original)
- [x] Exemples repérés dans les phrases déjà lues, retour espacé des points vus

### Noter (en option)
- [x] Sélection à deux poignées, à travers paragraphes, puces et pages d'un chapitre
- [x] Citation d'une phrase, d'un passage ou du paragraphe, avec livre, page et commentaire
- [x] Carnet par livre et par chapitre, étiquettes `#mot`, recherche, commentaire modifiable
- [x] Passages cités soulignés dans le texte, retour au passage depuis la note
- [x] Export Markdown (une fiche par livre, avec propriétés) et CSV
- [x] Envoi vers une note Obsidian, ou copie en Markdown

### Hors ligne
- [x] Appli, livres et mots déjà consultés disponibles sans réseau

### Pistes
- [ ] Recherche dans le livre
- [ ] Interface en anglais

## Organisation

| Fichier | Rôle |
| --- | --- |
| `js/stockage.js` | réglages, mots, notes, livres |
| `js/epub.js` | lecture des ePub |
| `js/dico.js` | dictionnaire, accent tonique, traduction, voix |
| `js/notes.js` | carnet, étiquettes, exports, Obsidian |
| `js/grammaire.js` | points de grammaire et exercices |
| `js/app.js` | écrans, lecture, révision, notes |
| `sw.js` | hors ligne et partage ; changer `VERSION` à chaque livraison |

Pour l'essayer en local : `python3 -m http.server`, puis `http://localhost:8000`.

## Données

Livres, mots et notes restent sur le téléphone. Le mot consulté est envoyé à freedictionaryapi.com ; la phrase à traduire, à MyMemory, limité à environ 5 000 caractères gratuits par jour.

Ne jamais déposer de livre sous droits dans ce dépôt.

## Sources

Définitions, traductions et prononciations : [Wiktionary](https://en.wiktionary.org), CC BY-SA 4.0, via [Free Dictionary API](https://freedictionaryapi.com). Phrases : [MyMemory](https://mymemory.translated.net). Décompression : [JSZip](https://stuk.github.io/jszip/) 3.10.1, licence MIT. Extrait d'exemple : *Alice's Adventures in Wonderland*, domaine public.
