# Instant Weather V2

Instant Weather V2 est une application web qui permet aux utilisateurs d'obtenir des prévisions météorologiques détaillées pour une ville de leur choix en France. Ce projet est une amélioration de la version précédente (V1) et inclut de nouvelles fonctionnalités pour une expérience utilisateur enrichie.

## Fonctionnalités :

- **Recherche par code postal** : Entrez un code postal et sélectionnez une ville pour obtenir des prévisions météorologiques.
- **Sélection du nombre de jours** : Choisissez le nombre de jours (de 1 à 7) pour les prévisions météorologiques.
- **Options supplémentaires** : Affichez des informations supplémentaires telles que :
  - Latitude et longitude de la commune
  - Cumul de pluie sur la journée en mm
  - Vent moyen à 10 mètres en km/h
  - Direction du vent en degrés (0 à 360°)
- **Sélection du jour** : Utilisez un menu déroulant pour sélectionner le jour pour lequel vous souhaitez afficher la météo.

## Fonctionnalité Supplémentaire :

Le site Instant Weather V2 inclut désormais une expérience météo enrichie en français :
- chargement dynamique des prévisions,
- affichage détaillé (températures, pluie, vent, direction),
- sélection multi-jours (1 à 7),
- interface modernisée et plus robuste.

## Accès au Projet V2 :

[Visitez le site Instant Weather V2](https://logoviktor.github.io/Instant-Weather---SAE23/)

## Accès au Projet V1 :

Voici le lien d'accès pour la V1 faite en groupe précédemment :

[Visitez le lien Github de Instant Weather V1](https://github.com/LogoViktor/R209---InstantWeather)


## Utilisation :

1. Entrez un code postal dans le champ de recherche.
2. Cliquez sur le bouton "Rechercher" pour afficher la liste des villes correspondantes.
3. Sélectionnez la ville souhaitée et les options de prévisions météorologiques.
4. Cliquez sur le bouton "Afficher les prévisions".
5. Utilisez le menu déroulant pour sélectionner le jour à afficher.

## Accessibilité :

Le site Instant Weather V2 peut être utilisé entièrement au clavier.

## Technologies utilisées :

- ![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)  
- ![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)  
- ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)  
- **API Météo-Concept** - Données météorologiques
- **API Geo Gouv** - Géolocalisation des communes françaises

## Configuration

Le token Météo-Concept n’est plus stocké dans le JavaScript.

1. Ouvrez `/home/runner/work/Instant-Weather---SAE23/Instant-Weather---SAE23/index.html`.
2. Renseignez le token dans la balise :

```html
<meta name="meteo-api-token" content="VOTRE_TOKEN_ICI">
```

Sans ce token, l’application bloque volontairement le chargement des prévisions météo.

## Contraintes et Normes :

- Le projet est responsive et conforme aux validateurs HTML et CSS du W3C.
- Il respecte les exigences d'accessibilité de la norme WCAG AA 2.0.

## Nouveautés récentes

- Refonte ergonomique de l’interface (layout plus clair, navigation plus fluide).
- Design modernisé (carte météo plus lisible, meilleur contraste, focus clavier visible).
- États utilisateur améliorés (chargement, succès, erreur) pendant les appels API.
- Sélection du nombre de jours plus dynamique (mise à jour immédiate de l’affichage).
- Réinitialisation d’interface plus propre pour enchaîner plusieurs recherches.
- Ajout de graphiques météo dynamiques (températures, pluie, ensoleillement).
- Graphiques Canvas améliorés : courbes/axes/légendes/labels de dates.
- Rendu optimisé sur écrans haute densité (HiDPI/Retina).
- Mise en cache locale des prévisions (accès plus rapide sur recherches répétées).
- Mise en page élargie sur PC pour afficher plus d’informations sans surcharge visuelle.
- Breakpoints responsive renforcés pour mobile, tablette et desktop (formulaires, cartes et graphiques).

## Vérifications rapides

1. Saisir un code postal invalide → message d’erreur.
2. Saisir un code postal valide → liste des villes visible.
3. Sélectionner une ville + cliquer sur "Afficher les prévisions" → carte météo affichée.
4. Modifier le nombre de jours (slider) après chargement → dates et carte se mettent à jour.
5. Cliquer sur "Nouvelle recherche" → interface réinitialisée correctement.
6. Vérifier les graphiques après affichage météo (températures + pluie/soleil).
7. Changer la valeur du slider de jours → graphiques mis à jour en direct.