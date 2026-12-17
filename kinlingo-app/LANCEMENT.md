# Lancer Kinlingo sur l'App Store et Google Play

Ce dossier contient l'app iPhone (`ios/`) et l'app Android (`android/`). Elles affichent la même app que le site : le code reste dans `../kinlingo/`, et `npm run sync` le recopie dans les deux apps.

Identifiant de l'app (iPhone et Android) : `com.kinlingo.app`

---

## 1. Aujourd'hui : ce qui prend du temps

1. **Compte Google Play Console** (25 $, une fois) : https://play.google.com/console/signup. Choisis « Personnel ». Google vérifie ton identité : compte 1 à 3 jours.
2. **Compte Apple Developer** (99 $ par an) : https://developer.apple.com/programs/enroll/ avec ton identifiant Apple. Compte 1 à 2 jours.
3. **Trouve 15 testeurs Android.** Google exige au moins 12 testeurs inscrits pendant 14 jours d'affilée avant la sortie ; prends-en 15 pour avoir de la marge. Il leur faut un téléphone **Android** et une adresse Gmail. Ils doivent garder l'app installée et l'ouvrir de temps en temps pendant les 14 jours. Note leurs adresses Gmail.

---

## 2. Préparer le Mac (une seule fois)

1. Installe **Xcode** depuis l'App Store du Mac, ouvre-le une fois et accepte les composants.
2. Installe **Android Studio** : https://developer.android.com/studio
3. Installe **Node.js 24** : https://nodejs.org (version LTS).
4. Dans le Terminal :

```bash
git clone https://github.com/andrasszelekovszky/andrasszelekovszky.github.io.git
cd andrasszelekovszky.github.io/kinlingo-app
npm install
npm run sync
```

Après chaque mise à jour de l'app web : `git pull`, puis `npm run sync`.

---

## 3. Android : la première version, pour le test fermé

1. `npm run android` ouvre le projet dans Android Studio. Attends la fin de « Gradle sync ».
2. Branche un téléphone Android ou lance un émulateur, puis clique sur ▶ pour essayer l'app.
3. Menu **Build › Generate Signed App Bundle or APK › Android App Bundle**.
   - Crée une **clé de signature** (« Create new… »). **Garde ce fichier `.jks` et son mot de passe en lieu sûr** (gestionnaire de mots de passe + sauvegarde). Sans lui, tu ne pourras plus mettre l'app à jour.
   - Choisis `release`. Le fichier `app-release.aab` se trouve dans `android/app/release/`.
4. Dans la Play Console : **Créer une application** › nom « Kinlingo », app, gratuite.
5. **Test › Test fermé** : crée un canal, ajoute la liste des adresses Gmail des testeurs, envoie le fichier `.aab`, puis publie le test.
6. Envoie le lien d'inscription aux testeurs. **Les 14 jours commencent quand ils sont inscrits.**
7. Pendant ce temps, remplis la fiche : description, captures d'écran, icône 512×512 (`assets/icon-only.png`), classification du contenu, sécurité des données, et **règles de confidentialité** :
   `https://andrasszelekovszky.github.io/kinlingo/privacy.html`
8. **Accès à l'app** : Kinlingo demande un compte, donc donne à Google un compte de démonstration (crée par exemple `review.kinlingo@gmail.com` avec un mot de passe, et un cours déjà prêt).

À chaque nouvelle version : augmente `versionCode` (1, 2, 3…) et `versionName` dans `android/app/build.gradle`.

---

## 4. iPhone

1. `npm run ios` ouvre le projet dans Xcode.
2. Clique sur **App** (à gauche) › **Signing & Capabilities** › Team : ton compte Apple Developer.
3. Toujours dans Signing & Capabilities : **+ Capability › In-App Purchase**.
4. Choisis ton iPhone branché en haut et clique sur ▶ pour essayer.
5. Sur https://appstoreconnect.apple.com : **Apps › + › Nouvelle app**, identifiant `com.kinlingo.app`, nom « Kinlingo ».
6. Dans Xcode : choisis « Any iOS Device », puis **Product › Archive** › **Distribute App › App Store Connect**.
7. La version apparaît dans **TestFlight** après 10 à 30 minutes : tu peux l'installer sur ton iPhone avec l'app TestFlight.
8. Remplis la fiche : captures (iPhone 6,9 pouces), description, mots-clés, URL de confidentialité (même lien que plus haut), **App Privacy** (e-mail, nom, contenu utilisateur, enregistrements audio : liés à l'utilisateur, pas de pistage).
9. **Informations pour la vérification** : le compte de démonstration et une phrase : « Sign in with this account. Speaking exercises use the microphone and speech recognition. »
10. Soumets à la vérification. Compte en général 1 à 2 jours.

À chaque nouvelle version : augmente **Version** et **Build** dans Xcode (onglet General).

---

## 5. Les abonnements (Apple, Google et RevenueCat)

### Les produits dans les stores

| Plan | Mensuel | Annuel |
|---|---|---|
| Plus | `plus_monthly` · 7,90 CHF | `plus_yearly` · 59 CHF |
| Duo | `duo_monthly` · 11,90 CHF | `duo_yearly` · 89 CHF |

- **App Store Connect** › ton app › **Abonnements** : un groupe « Kinlingo » avec les 4 produits ci-dessus. Accepte d'abord le **contrat Apps payantes** (Business › Agreements) avec ton compte bancaire et les formulaires fiscaux, sinon les achats ne marchent pas.
- Inscris-toi au **App Store Small Business Program** (commission de 15 %) : https://developer.apple.com/app-store/small-business-program/
- **Play Console** › Monétiser › **Abonnements** : un abonnement `plus` avec deux offres de base `monthly` et `yearly`, pareil pour `duo`. Il faut un **profil de paiement** Google (compte bancaire).

### RevenueCat (relie les deux stores à ton compte Kinlingo)

1. Crée un compte sur https://app.revenuecat.com et un projet « Kinlingo ».
2. Ajoute une app **App Store** (avec une clé d'API App Store Connect, RevenueCat explique la marche à suivre) et une app **Play Store** (avec un compte de service Google, idem).
3. **Entitlements** : crée `plus` et `duo`. Attache les produits Plus à `plus`, les produits Duo à `duo`.
4. **Offerings** : crée deux offerings nommés exactement `plus` et `duo`. Dans chacun, un package **Monthly** et un package **Annual** avec les bons produits.
5. **Webhook** (Integrations › Webhooks) :
   - URL : `https://tllvgetutngweuwwdstt.supabase.co/functions/v1/kl-billing`
   - Authorization header : la valeur de la ligne `revenuecat` dans la table `kl_secrets` (Supabase › Table Editor › `kl_secrets`). Copie-la directement de Supabase vers RevenueCat, sans la coller dans un chat.
6. **Clés publiques** (Project settings › API keys) : une clé `appl_…` et une clé `goog_…`. Ce sont des clés publiques, faites pour être dans l'app. Mets-les dans `kinlingo/js/native.js` :

```js
const RC_KEYS = { ios: 'appl_…', android: 'goog_…' };
```

Tant que ces clés sont vides, l'écran des plans affiche « Not available yet ».

---

## 6. Avant d'envoyer

- Remplace `CONTACT_EMAIL` dans `kinlingo/privacy.html` et `kinlingo/terms.html` par une vraie adresse de contact (les deux stores la demandent).
- Teste sur un vrai téléphone : connexion, une leçon, l'exercice où l'on parle (autoriser micro et reconnaissance vocale), l'enregistrement d'une voix, un achat en mode test (sandbox Apple, testeurs de licence Google), « Restore purchases », et « Delete my account » avec un compte de test.

---

## Calendrier réaliste

| Quand | Quoi |
|---|---|
| Cette semaine | Comptes Apple et Google, recrutement des testeurs |
| Dès que le compte Google est validé | Version Android envoyée en test fermé : les 14 jours démarrent |
| En parallèle | Version iPhone dans TestFlight, produits et RevenueCat |
| Début janvier | Soumission App Store (1 à 2 jours de vérification) |
| 14 jours après le début du test | Demande d'accès à la production Google (quelques jours de vérification) |
