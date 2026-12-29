# CricketExpro: IPL 2027 simulator

CricketExpro forecasts the 2027 Indian Premier League by simulating it ball by ball. It plays the season 20,000 times and shows how often each team wins the title, reaches the playoffs and finishes in each place. You can also change the squads, pitches, rules or results and see how the season plays out differently.

## What it does

- **Season simulator:** predicted points table, title and playoff chances, and what-if scenarios.
- **Match predictor:** win chances for any two teams at any ground.
- **Live match:** win probability from any point in a match.
- **All-time match-ups:** teams from different seasons play each other.
- **Players and teams:** projected runs and wickets, and where each side is strong.
- **History:** every IPL season since 2008, with grounds and how the game has changed.
- **Accuracy:** how the model did on seasons it had not seen.

## How it works

The model estimates what can happen on each ball from the batter, the bowler, the ground and the state of the match. It learns from all 1,243 IPL matches from 2008 to 2026 and about 7,000 other men's T20 matches. Recent matches count for more.

## How good is it?

Tested only on seasons the model had not seen:

- **Live win chances:** when it said 65%, the team won 64% of the time.
- **Match winners before the toss:** 53.1% correct from 2018 to 2026, little better than a coin toss.
- **Final tables:** its order of teams has had almost no relation to the real order since 2018.

Treat the 2027 order as a best guess and the ranges as the forecast.

## Credits

Ball-by-ball data: [Cricsheet](https://cricsheet.org), Open Data Commons Attribution License 1.0, via [IPL-DATASET](https://github.com/ritesh-ojha/IPL-DATASET) and [t20-win-probability](https://github.com/gbadedata/t20-win-probability).
Player styles: [cricketdata](https://github.com/robjhyndman/cricketdata) (GPL-3), plus the BCCI auction list. Font: Archivo, SIL Open Font License.

Not connected with the BCCI, the IPL or any team. Not betting advice.
