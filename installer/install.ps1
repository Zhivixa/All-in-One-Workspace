# All-in-One Workspace — one-command Windows installer (PowerShell 5.1+).
[CmdletBinding()]
param(
    [string]$Organization,
    [string]$OrganizationId,
    [string]$SourceCommit,
    [string]$Prefix = 'aio-poc-',
    [string]$ResumeRepositoryId,
    [switch]$Apply,
    [switch]$RunValidation
)
$ErrorActionPreference = 'Stop'
$engineUrl = 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/ae25622529510c9f4d0cbb5003698ef6195d1e5f/installer/bootstrap.mjs'
if ($PSVersionTable.PSVersion.Major -lt 5 -or $env:OS -ne 'Windows_NT') { throw 'Use Windows PowerShell 5.1+ on Windows, or the Bash installer on Unix.' }
foreach ($name in @('GH_TOKEN','GITHUB_TOKEN','GH_ENTERPRISE_TOKEN','GHE_TOKEN','GH_DEBUG')) {
    if ([Environment]::GetEnvironmentVariable($name)) { throw "Remove $name from this session before installation." }
}
function Test-Tool([string]$Name,[int]$MinimumMajor,[int]$MinimumMinor = 0) {
    if (-not (Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue)) { return $false }
    $output = (& $Name --version 2>&1 | Out-String)
    if ($LASTEXITCODE -ne 0 -or $output -notmatch '(?m)\bv?(\d+)\.(\d+)\.\d+') { return $false }
    return ([int]$Matches[1] -gt $MinimumMajor -or ([int]$Matches[1] -eq $MinimumMajor -and [int]$Matches[2] -ge $MinimumMinor))
}
function Refresh-Path {
    $parts = @($env:Path, [Environment]::GetEnvironmentVariable('Path','Machine'), [Environment]::GetEnvironmentVariable('Path','User'), "$env:ProgramFiles\nodejs", "$env:ProgramFiles\GitHub CLI")
    if ($env:LOCALAPPDATA) { $parts += "$env:LOCALAPPDATA\Microsoft\WinGet\Links" }
    $env:Path = (($parts -join ';') -split ';' | Where-Object { $_ } | Select-Object -Unique) -join ';'
}
function Ensure-Tool([string]$Name,[string]$Package,[int]$Major,[int]$Minor = 0) {
    if (Test-Tool $Name $Major $Minor) { Write-Host "[OK] $Name"; return }
    if (-not (Get-Command winget -CommandType Application -ErrorAction SilentlyContinue)) { throw "Windows Package Manager (winget) is required to install $Name. Install App Installer or the missing tool from its official source and rerun this same command." }
    if ((Read-Host "$Name is missing or too old. Install/update $Package using winget? [y/N]") -notmatch '^(y|yes)$') { throw 'Prerequisite installation declined.' }
    $verb = if (Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue) { 'upgrade' } else { 'install' }
    & winget $verb --id $Package --exact --source winget --accept-package-agreements --accept-source-agreements
    $code = $LASTEXITCODE
    Refresh-Path
    if (-not (Test-Tool $Name $Major $Minor)) { throw "$Name is still unavailable or too old (winget exit $code). Complete any requested restart or repair and rerun this same command." }
    Write-Host "[OK] $Name"
}
Write-Host 'All-in-One Workspace | Checking prerequisites'
Refresh-Path
Ensure-Tool 'node' 'OpenJS.NodeJS.LTS' 20
Ensure-Tool 'gh' 'GitHub.cli' 2 65
$work = Join-Path ([IO.Path]::GetTempPath()) ('aio-installer-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
try {
    $engine = Join-Path $work 'bootstrap.mjs'
    Invoke-WebRequest -UseBasicParsing -Uri $engineUrl -OutFile $engine -ErrorAction Stop
    $arguments = @($engine)
    if ($Organization -or $OrganizationId -or $Apply -or $RunValidation -or $SourceCommit -or $ResumeRepositoryId -or $Prefix -ne 'aio-poc-') {
        if (-not $Organization -or -not $OrganizationId) { throw 'Advanced mode requires Organization and OrganizationId; omit all options for interactive mode.' }
        $arguments += @('--organization',$Organization,'--organization-id',$OrganizationId,'--prefix',$Prefix)
        if ($SourceCommit) { $arguments += @('--source-commit',$SourceCommit) }
        if ($ResumeRepositoryId) { $arguments += @('--resume-repository-id',$ResumeRepositoryId) }
        if ($Apply) { $arguments += '--apply' }
        if ($RunValidation) { $arguments += '--run-validation' }
    }
    & node @arguments
    if ($LASTEXITCODE -ne 0) { throw "Installer stopped (exit $LASTEXITCODE). Review the reported reason before retrying." }
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
