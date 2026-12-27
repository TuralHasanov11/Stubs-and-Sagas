# Opens an interactive Claude Code session in this local repository and starts the "next video idea" conversation.
# Run by the Windows scheduled task (register-task.ps1). -Check prints what would run without starting it.
param([switch]$Check)
$ErrorActionPreference = 'Stop'

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$promptFile = Join-Path $repo 'automation\scheduled-task-prompt.md'
$claude = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
if (-not (Test-Path $claude)) { $claude = (Get-Command claude).Source }
if (-not (Test-Path $promptFile)) { throw "Missing $promptFile" }

$arguments = @(
  '--model', 'claude-sonnet-5-5'
  '--permission-mode', 'auto'
  '--remote-control', 'Saga Minutes video idea'
  'Read automation/scheduled-task-prompt.md and follow it exactly, from start to finish.'
)

Set-Location $repo
if ($Check) { "repo:   $repo"; "claude: $claude"; "args:   $($arguments -join ' | ')"; return }
& $claude @arguments
