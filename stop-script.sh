#!/bin/bash
if [[ -f /home/mahopon/STARSAlert/script.pid ]]; then
    PID=$(cat /home/mahopon/STARSAlert/script.pid)
    if kill -0 "$PID" 2>/dev/null; then
        kill -2 "$PID"
        echo "Stopped process $PID"
    else
        echo "Process $PID not running"
    fi
    rm /home/mahopon/STARSAlert/script.pid
fi
