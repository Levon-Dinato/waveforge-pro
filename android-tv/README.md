# ELEKTRAQ TV — App Android TV

Application Android TV (coquille WebView) qui charge la chaîne TV ELEKTRAQ.

## Prérequis
- **Android Studio** (Hedgehog ou plus récent)
- **JDK 17** (fourni avec Android Studio)
- Un appareil Android TV / émulateur, ou un APK sideloadé

## Ouvrir le projet
1. Ouvre Android Studio → **Open** → sélectionne le dossier `android-tv/`.
2. Laisse Gradle se synchroniser (première fois : téléchargement des dépendances).
3. Branche un appareil Android TV (mode développeur + débogage USB) ou crée un émulateur TV.
4. **Run** ▶ (l'app s'installe et s'ouvre).

## URL de la chaîne
Par défaut : `https://dropzone-dj.vercel.app/tv` (voir `Constants.kt`).
Pour tester en local, remplace par `http://localhost:5173/tv` (attention : l'appareil TV doit pouvoir joindre ta machine).

## Build APK (sideload)
Menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
L'APK se trouve dans `android-tv/app/build/outputs/apk/debug/app-debug.apk`.
Transfère-le sur la box (USB, ADB `adb install`, ou hébergé) puis installe-le.

## Distribution
- **Google Play (catégorie Android TV)** : compte développeur (25 $ une fois), puis upload de l'APK signé.
- **Amazon Fire TV Appstore** : compte développeur gratuit.
- **Sideload** : usage perso immédiat.

## Limites connues (coquille WebView)
- La lecture YouTube passe par l'embed officiel (WebView) — plein écran géré par le WebChromeClient.
- Pour une expérience 100 % native (4K/HDR fluide, lecture mp4/HLS via ExoPlayer), il faudra héberger ses propres vidéos et remplacer la WebView par un lecteur natif (évolution prévue).
