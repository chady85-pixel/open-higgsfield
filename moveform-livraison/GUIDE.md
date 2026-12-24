# Mettre MOVEFORM en ligne

Avant de commencer : dans Cloudflare, ouvre ton projet et note le déploiement actuel. Le bouton « Rollback » de ce déploiement te ramène à l'ancienne version en un clic.

Garde le même projet et la même adresse, app.moveform.fr. La progression de tes utilisateurs actuels est rangée dans leur navigateur, à cette adresse. Une autre adresse la leur ferait perdre.

## Étape 1 · La nouvelle application (sans compte ni admin)

1. Cloudflare › Workers & Pages › ton projet › Create deployment.
2. Choisis d'abord un déploiement « Preview » et glisse le fichier `moveform-app.zip`.
3. Ouvre l'adresse d'aperçu sur ton téléphone et fais une séance.
4. Recommence en « Production ».

L'application fonctionne déjà. Tant que l'étape 2 n'est pas faite, le compte et l'admin restent masqués.

## Étape 2 · La base et l'espace admin

1. Storage & Databases › D1 › Create : nomme-la `moveform`.
2. Storage & Databases › KV › Create : nomme-le `moveform-medias`.
3. Ton projet › Settings › Bindings :
   - D1 database, nom de variable `DB`, base `moveform` ;
   - KV namespace, nom de variable `MEDIAS`, espace `moveform-medias`.
4. Settings › Variables and Secrets › ajoute `ADMIN_PASSWORD` en type **Secret** (12 caractères minimum).
5. Refais un déploiement avec le même zip : les réglages ne s'appliquent qu'au déploiement suivant.
6. Ouvre https://app.moveform.fr/admin/

Les tables se créent toutes seules.

## Étape 3 · Le compte unique avec moveform.fr

1. Shopify › installe le canal de vente « Headless », crée une vitrine, puis ouvre « Customer Account API ».
2. Type de client : **Confidential**.
3. URL de rappel : `https://app.moveform.fr/api/retour`
4. Copie les deux identifiants dans Cloudflare, en type Secret :
   - `SHOPIFY_CLIENT_ID`
   - `SHOPIFY_CLIENT_SECRET`
5. Redéploie, puis connecte-toi depuis l'application avec un e-mail qui a déjà commandé.

## Étape 4 · Le déblocage immédiat et les ventes de l'application

1. Shopify › Paramètres › Notifications › Webhooks.
2. Crée « Paiement de commande » (orders/paid), format JSON, adresse `https://app.moveform.fr/api/shopify/commande`
3. Crée « Annulation de commande » (orders/cancelled), même format, même adresse.
4. Copie la clé de signature affichée en bas de page dans Cloudflare : `SHOPIFY_WEBHOOK_SECRET`, type Secret.
5. Redéploie.

Sans cette étape, les achats sont tout de même retrouvés, mais seulement à la connexion suivante.

## Avant d'annoncer les comptes

- Mets à jour ta politique de confidentialité : e-mail, progression et réglages sauvegardés, compteurs anonymes, hébergement Cloudflare.
- Ne colle jamais un secret dans un e-mail, un chat ou un fichier. Uniquement dans Cloudflare.
