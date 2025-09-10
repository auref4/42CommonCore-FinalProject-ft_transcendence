#!/bin/sh

echo "/data"
ls /data
echo "/tools"
ls /tools
sqlite3 /data/database.db </tools/init.sql
