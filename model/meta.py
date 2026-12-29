"""Player hands and bowling styles from the cricketdata R package."""
import rdata
rdata.read_rda('raw/cd/data/player_meta.rda')['player_meta'].to_pickle('work/meta.pkl')
