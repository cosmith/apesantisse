#!/bin/bash
# Joue tous les morceaux dans sortie/ (environ 8 minutes), puis : python3 export.py ../../web
{ echo ciel.py; for n in volcans espace sous_terre mer glace jungle chateau bonbons ville; do echo "mondes.py $n"; done; for n in ciel volcans espace sous_terre mer glace jungle chateau bonbons ville; do echo "boss.py $n"; done; for n in carte village magicien fin victoire; do echo "scenes.py $n"; done; } | xargs -P 4 -I{} sh -c 'python3 {} 2>&1'
