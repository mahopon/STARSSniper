#!/bin/bash

PID_FILE="/home/mahopon/STARSAlert/script.pid"
APP="/home/mahopon/STARSAlert/main.js"
NODE="/usr/bin/node"
LOG="/home/mahopon/STARSAlert/output.log"


if [ -f "$PID_FILE" ]; then
    printf "Process running with ID: %d\n" "$(cat ${PID_FILE})"
    exit 1
fi

nohup "$NODE" "$APP" --target "MH2802" > "$LOG" 2>&1 &
PID=$!
echo "$PID" > "$PID_FILE"
echo "Started process $PID"
