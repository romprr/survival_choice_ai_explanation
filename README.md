# Survival Choice

## Description
"Survival Choice" est un petit jeu d'appui à la médiation scientifique autour des intelligences artificielles.
Son principe est simple : une IA observe comment joue un humain et apprend à l'imiter.
Ensuite on change les règles du jeu, et on observe le comportement de l'IA.

On a dérivé le projet de base pour l'implémenter en Javascript.
Pour la réalisation du frontend, on a utilisé le framework [SvelteKit](https://svelte.dev/).

On a fait le choix d'entrainer l'IA directement dans le navigateur, pour éviter d'avoir à mettre en place un serveur 
d'entraînement.
Pour cela on a utilisé TensorFlow.js, qui permet d'utiliser TensorFlow dans le navigateur.

L'application a été conteneurisée avec Docker, pour faciliter son déploiement.

## Installation

### Initialisation
```bash
make init
```

### Lancer l'application
```bash
make start
```

### Adresse de l'application
#### Mode développement
http://localhost:5173

#### Mode production
http://localhost:3000

## Auteurs

Contributeurs :
- Raphael Durand
- Romain Poirrier
- Florian Liebert

Auteurs d'origine :
- Rim El Fatihi
- Souhayal Elkaroumi
- Camille Grussi
- Gauthier Rospars
- Ugo Selvinelli
- Yassine Souidi