#!/bin/sh
# Download any raw data folder that is missing. To update one, delete it first. Run from the model folder.
set -e
mkdir -p raw work
[ -d raw/ipl ] || git clone --depth 1 https://github.com/ritesh-ojha/IPL-DATASET raw/ipl
[ -d raw/gb ] || git clone --depth 1 https://github.com/gbadedata/t20-win-probability raw/gb
[ -d raw/cd ] || git clone --depth 1 https://github.com/robjhyndman/cricketdata raw/cd
