# Creates or updates the Windows scheduled task that asks for the next video idea: Mon, Wed, Fri at 21:00 PC time.
# Runs as the signed-in user, without administrator rights. Usage: pwsh -File automation/scripts/register-task.ps1
$ErrorActionPreference = 'Stop'

$launcher = Join-Path $PSScriptRoot 'start-video-session.ps1'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pwsh = (Get-Command pwsh).Source

$action = New-ScheduledTaskAction -Execute $pwsh -Argument "-NoLogo -NoProfile -NoExit -ExecutionPolicy Bypass -File `"$launcher`"" -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday, Wednesday, Friday -At '21:00'
# Late start after a missed run; no time limit, because a session waits for replies and renders for hours.
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances Parallel
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName 'Saga Minutes video idea' -Action $action -Trigger $trigger -Settings $settings `
  -Principal $principal -Description 'Asks for the next Saga Minutes video idea in a local Claude Code session.' -Force | Out-Null
Get-ScheduledTaskInfo -TaskName 'Saga Minutes video idea' | Select-Object TaskName, NextRunTime
