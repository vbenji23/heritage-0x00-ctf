# Héritage 0x00

> *Victor Lanthier, cryptographe paranoïaque, vient de mourir. Son testament est chiffré, la clé est découpée en cinq morceaux confiés à cinq proches, et son serveur s'efface dans 72 heures. Vous êtes son exécuteur testamentaire numérique.*

Un CTF d'entraînement en navigateur, d'un genre un peu différent : personne n'attaque rien. Le joueur **fouille la vie numérique d'un mort** pour reconstituer un secret volontairement éparpillé, en démasquant au passage ceux qui mentent.

## Jouer

- En ligne : activer GitHub Pages sur la branche `main` (dossier racine), puis ouvrir https://vbenji23.github.io/heritage-0x00-ctf/ ou `index.html`.
- En local : `python3 -m http.server` dans le dossier, puis http://localhost:8000.

Tous les fichiers d'enquête sont téléchargeables depuis le jeu (dossier `files/`) et l'ensemble se résout hors ligne.

## Contenu

- **16 drapeaux** au format `HERITAGE{...}`
- **5 héritiers**, chacun avec son propre type de preuve
- **Un compte à rebours de 72 h** de temps de jeu : les indices coûtent 6 h, un check-in réussi sur le *dead man's switch* en rapporte 24
- **Un piège** pour qui se fie trop vite à une signature

| Domaine | Compétences travaillées |
|---|---|
| OSINT / web | code source, `robots.txt` |
| Git forensics | historique, objets orphelins |
| Stéganographie | métadonnées EXIF, LSB |
| Analyse d'e-mails | en-têtes `Received`, SPF/DKIM, usurpation d'expéditeur |
| Forensic mobile | enregistrements SQLite supprimés |
| Cryptographie appliquée | PBKDF2 + AES-GCM, vérification GPG et empreintes, somme de contrôle BIP39, partage de secret de Shamir |
| Scripting | Bash, Python |

## Outils conseillés

`git`, `gpg`, `exiftool`, `strings`, `sqlite3`, Python 3 (`cryptography`, `Pillow`).

## Avertissement

Tout est fictif : personnes, adresses e-mail, IP, clés, notaire et chat roux compris. Projet pédagogique réalisé dans le cadre de ma formation en cybersécurité à Guardia Cybersecurity School.

Aucune solution ni aucun write-up n'est publié : les drapeaux ne sont stockés dans le site que sous forme d'empreintes SHA-256.
