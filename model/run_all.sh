#!/bin/sh
# Rebuild every number on the site from raw data. About 25 minutes on two cores.
set -e
cd "$(dirname "$0")"
sh fetch.sh
gcc -O3 -march=native -ffast-math fit.c -o fit -lm -lpthread
python3 meta.py          # player styles
python3 prep.py          # ball-by-ball feature table
python3 learn_weights.py # how strongly to shrink ratings
python3 seasons.py       # fit the model as of every season, and as of today
python3 matches.py       # match list
node build2027.js        # data/model.json: squads, ratings, fixtures
node baseline.js         # data/forecast.json: 20,000 seasons
node best_lineups.js      # data/best.json: the model's own pick for every team
python3 history.py       # seasons, trends, venues, teams, form
python3 alltime.py       # data/alltime.json
python3 hub.py           # careers, scorecards, records, matchups
python3 check_hub.py
node check_text.js        # phrases the scenario box must understand
node check_engine.js
node backtest.js work/bt.csv 2000
python3 states.py && node livebt.js && node plbt.js
python3 accuracy.py      # data/accuracy.json
