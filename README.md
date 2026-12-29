# CricketExpro: IPL 2027 simulator

A ball-by-ball forecast and what-if simulator for IPL 2027, with every season since 2008.
Plain HTML, CSS and JavaScript. No framework and no build step.

## Run it

Open the folder in VS Code and use the Live Server extension, or run:

    npx serve

Opening `index.html` by double-click will not work, because browsers block data files on `file://` pages.

## Deploy

Push to GitHub and import the repo in Vercel. Framework preset: Other. No build command. The output folder is the root.

## Where things are

| Path | What it does |
|---|---|
| `js/engine.js` | The match and season simulator. The site and the backtests both use this file. |
| `js/scenario.js` | Turns a what-if into squads and rules. |
| `js/pages-sim.js` | Season simulator, match, live and all-time pages, and the list of ready-made scenarios. |
| `js/pages-explore.js` | Home, players, teams, grounds, seasons, trends, accuracy and method pages. |
| `js/charts.js` | Charts as SVG strings. |
| `js/meta.js` | Team names, colours and captains. The site name is also in `index.html`. |
| `css/style.css` | All styling. Colours for both themes are at the top. |
| `data/` | What the site reads. Written by the scripts in `model/`. |
| `model/` | The Python, C and Node pipeline. |

## Common changes

**A squad or likely line-up changes.** Edit `model/squads.json` (`xi` is the batting position, 1 to 12; leave it out for bench players).
Someone already in the file needs only the last two steps of a rebuild:

    cd model && node build2027.js && node baseline.js

A player who is new to the file has to be rated first, so do a full rebuild (below). The id is the player's Cricsheet id.

**An injury.** Edit `PRICE_INFO` in `model/build2027.js`: `out` is the chance of missing the season, `miss` the chance of missing any one match.

**The BCCI publishes fixtures.** In `model/build2027.js`, replace the block that fills `fx` with the real list of `[home, away, ground]`. Ground names must match the keys of `ven` in `data/model.json`. Until then the site uses the 2026 match-ups with home and away swapped.

**During the season.** Enter results in Simulate, Results tab. Only the remaining matches are then simulated.

## Rebuild everything

Needs git, gcc, Node 18+ and Python 3.10+. On Windows use WSL. Takes about 25 minutes on two cores.

    pip install -r model/requirements.txt
    sh model/run_all.sh

The raw data comes from GitHub copies of Cricsheet that are updated by other people, so check their dates before relying on a rebuild for new matches.

## How good is it?

Tested only on seasons the model had not seen:

- Live win chances, 2,813 positions from 2020 to 2026: a stated 65% won 64% of the time.
- Player output per match: correlation 0.65 for runs and 0.67 for wickets. Repeating last season's numbers gives 0.59 and 0.62.
- Match winners before the toss: 55.8% from 2010 to 2017, 53.1% from 2018 to 2026. Since 2018 its percentages score slightly worse than calling every match 50:50.
- Final tables: its order of teams has had almost no relation to the real order since 2018.

Treat the 2027 order as a best guess and the ranges as the forecast.

`accuracy.py` recomputes most of this. Three sets of figures in it are typed in from separate runs: the factor list (`ablation.py`), the rating slopes (`shrink.py`) and the season-to-season correlation.

## Credits

Ball-by-ball data: Cricsheet (cricsheet.org), Open Data Commons Attribution License 1.0, via
github.com/ritesh-ojha/IPL-DATASET and github.com/gbadedata/t20-win-probability. Keep this credit if you publish the site.
Player styles: github.com/robjhyndman/cricketdata (GPL-3), plus the BCCI auction list. Font: Archivo, SIL Open Font License.

Not connected with the BCCI, the IPL or any team. Not betting advice.
