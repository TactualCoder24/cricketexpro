# CricketExpro

One place for the Indian Premier League: every player, scorecard and record since 2008, and a ball-by-ball simulator for the 2027 season.

The simulator plays the season 20,000 times and shows how often each team wins the title, reaches the playoffs and finishes in each place. You can also change the squads, pitches, rules or results and see how the season plays out differently.

## What it does

- **Players:** full batting, bowling and fielding figures for all 809 IPL players, by season and team.
- **Scorecards:** all 1,242 completed or part-played matches, with an over-by-over chart.
- **Match finder:** closest finishes, Super Overs, finals and more, by team, season and ground.
- **Season replay:** the points table of any season, one match day at a time.
- **Milestones:** career landmarks within reach in 2027.
- **Phase specialists:** the best in the powerplay, middle and death overs.
- **Team histories:** records and leaders for all 15 teams, including those that no longer play.
- **Match of the day:** a match from this date, or a classic close finish.
- **Records:** highest scores, best bowling, fastest fifties and hundreds, partnerships, totals and chases.
- **Head to head:** any team against any team, and any batter against any bowler.
- **Build your own side:** pick players from any season and play them against every champion.
- **Compare players:** any two careers side by side.
- **Guess the player:** a daily quiz with six guesses.
- **Search:** find a player, team, season, match or ground.
- **Season simulator:** predicted points table, title and playoff chances, and what-if scenarios.
- **Write your own scenario:** type something like "Bumrah injured, turning pitch at Chepauk, final in Kolkata" and the season is replayed that way.
- **Match predictor:** win chances for any two teams at any ground.
- **Win chance:** enter the score at any point in a match to see who is ahead.
- **All-time match-ups:** teams from different seasons play each other.
- **2027 projections:** projected runs and wickets, and where each side is strong.
- **Grounds:** a page for each of 36 grounds with its records, top players and what-ifs.
- **Seasons:** every points table and playoff since 2008, and how the game has changed.
- **Accuracy:** how the model did on seasons it had not seen.

## How it works

The simulator estimates what can happen on each ball from the batter, the bowler, the ground and the state of the match. It learns from all 1,243 IPL matches from 2008 to 2026 and about 7,000 other men's T20 matches. Recent matches count for more.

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
