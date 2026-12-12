# Stop Prelegal and remove its container (and with it, the database).
# Exit codes are checked directly rather than using $ErrorActionPreference =
# "Stop", which Windows PowerShell 5.1 trips on docker's stderr output.
$Container = "prelegal"

$existing = docker ps -aq --filter "name=^${Container}$"
if ($existing) {
    docker rm -f $Container | Out-Null
    Write-Host "Prelegal stopped."
} else {
    Write-Host "Prelegal was not running."
}
