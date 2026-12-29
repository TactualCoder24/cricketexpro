#!/bin/sh
# Download the raw data (about 60 MB). Run from the model folder.
set -e
mkdir -p raw work
[ -d raw/ritesh ] || git clone --depth 1 https://github.com/ritesh-ojha/IPL-DATASET raw/ritesh
[ -d raw/gb ] || git clone --depth 1 https://github.com/gbadedata/t20-win-probability raw/gb
[ -d raw/cd ] || git clone --depth 1 https://github.com/robjhyndman/cricketdata raw/cd
