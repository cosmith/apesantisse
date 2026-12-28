#!/bin/bash
# Renders every piece into output/ (about 8 minutes). Then: python3 export.py
cd "$(dirname "$0")" || exit 1
{
  echo sky.py
  for n in volcans espace sous_terre mer glace jungle chateau bonbons ville; do echo "worlds.py $n"; done
  for n in ciel volcans espace sous_terre mer glace jungle chateau bonbons ville; do echo "bosses.py $n"; done
  for n in carte village magicien fin victoire; do echo "screens.py $n"; done
} | xargs -P 4 -I{} sh -c 'python3 {} 2>&1'
