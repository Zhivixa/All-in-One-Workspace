# All-in-One Workspace — one-command Windows installer (PowerShell 5.1+).
[CmdletBinding()]
param(
    [string]$Organization,
    [string]$OrganizationId,
    [string]$SourceCommit,
    [string]$Prefix = 'aio-poc-',
    [string]$ResumeRepositoryId,
    [switch]$Apply,
    [switch]$RunValidation,
    [switch]$Deploy,
    [switch]$Reset,
    [switch]$Redeploy,
    [switch]$AllowOwnerOnlyTeams,
    [switch]$SetupSync
)
$ErrorActionPreference = 'Stop'
$engineUrl = 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/fcfb75acb13f2b46b0cef18e4b0dde7e970ae3db/installer/bootstrap.mjs'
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
function Get-WindowsArchitecture {
    $arch = $env:PROCESSOR_ARCHITECTURE
    if ($env:PROCESSOR_ARCHITEW6432) { $arch = $env:PROCESSOR_ARCHITEW6432 }
    switch ($arch) {
        'AMD64' { return 'x64' }
        'ARM64' { return 'arm64' }
        default { throw 'The automatic MSI fallback requires 64-bit Windows (x64 or ARM64).' }
    }
}
function Get-OfficialDownload([string]$Uri,[string]$OutFile) {
    # PowerShell 5.1 may default to older TLS protocols.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -UseBasicParsing -Uri $Uri -OutFile $OutFile -ErrorAction Stop
}
function Get-PublishedChecksum([string]$Text,[string]$FileName) {
    $pattern = '(?im)^([a-f0-9]{64})[ \t]+\*?' + [regex]::Escape($FileName) + '[ \t]*\r?$'
    $matchesFound = [regex]::Matches($Text,$pattern)
    if ($matchesFound.Count -ne 1) { throw "Missing or ambiguous official SHA-256 checksum for $FileName." }
    return $matchesFound[0].Groups[1].Value
}
function Install-OfficialMsi([string]$Name) {
    $arch = Get-WindowsArchitecture
    $temp = Join-Path ([IO.Path]::GetTempPath()) ('aio-prerequisite-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temp | Out-Null
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        if ($Name -eq 'node') {
            # Resolve a supported LTS Windows MSI from Node.js's own release index.
            $index = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json' -ErrorAction Stop
            $release = $index | Where-Object { $_.version -match '^v(22|24)\.\d+\.\d+$' -and $_.lts -and $_.files -contains "win-$arch-msi" } | Select-Object -First 1
            if (-not $release) { throw 'No matching Node.js LTS Windows MSI found.' }
            $file = "node-$($release.version)-$arch.msi"
            $base = "https://nodejs.org/dist/$($release.version)"
            $download = "$base/$file"
            $checks = Join-Path $temp 'SHASUMS256.txt'
            Get-OfficialDownload "$base/SHASUMS256.txt" $checks
            $expected = Get-PublishedChecksum ([IO.File]::ReadAllText($checks)) $file
        } elseif ($Name -eq 'gh') {
            $headers = @{'User-Agent'='All-in-One-Workspace-Installer';'Accept'='application/vnd.github+json'}
            $release = Invoke-RestMethod -Uri 'https://api.github.com/repos/cli/cli/releases/latest' -Headers $headers -ErrorAction Stop
            if ($release.draft -or $release.prerelease -or $release.tag_name -notmatch '^v(\d+\.\d+\.\d+)$') { throw 'Unexpected GitHub CLI release metadata.' }
            $version = $Matches[1]
            $ghArch = if ($arch -eq 'x64') { 'amd64' } else { 'arm64' }
            $file = "gh_$($version)_windows_$ghArch.msi"
            $asset = @($release.assets | Where-Object { $_.name -ceq $file })
            $base = "https://github.com/cli/cli/releases/download/$($release.tag_name)"
            if ($asset.Count -ne 1 -or $asset[0].browser_download_url -cne "$base/$file") { throw 'Official GitHub CLI MSI not found.' }
            $download = "$base/$file"
            if ($asset[0].digest -match '^sha256:([a-fA-F0-9]{64})$') {
                $expected = $Matches[1]
            } else {
                $checksumName = "gh_$($version)_checksums.txt"
                $checksAsset = @($release.assets | Where-Object { $_.name -ceq $checksumName })
                if ($checksAsset.Count -ne 1 -or $checksAsset[0].browser_download_url -cne "$base/$checksumName") { throw 'Official GitHub CLI checksum not found.' }
                $checks = Join-Path $temp 'checksums.txt'
                Get-OfficialDownload "$base/$checksumName" $checks
                $expected = Get-PublishedChecksum ([IO.File]::ReadAllText($checks)) $file
            }
        } else { throw 'Unsupported prerequisite.' }
        $msi = Join-Path $temp $file
        Write-Host "Downloading official $file..."
        Get-OfficialDownload $download $msi
        if ((Get-FileHash -LiteralPath $msi -Algorithm SHA256).Hash -ine $expected) { throw 'Official download SHA-256 verification failed. MSI was not executed.' }
        Write-Host "Installing $file (Windows may request administrator approval)..."
        $process = Start-Process -FilePath "$env:SystemRoot\System32\msiexec.exe" -ArgumentList @('/i',('"' + $msi + '"'),'/passive','/norestart') -Wait -PassThru
        if ($process.ExitCode -in @(1641,3010)) { throw 'Windows requires a restart. Restart and rerun the same installer command.' }
        if ($process.ExitCode -ne 0) { throw "Official MSI installation failed (exit $($process.ExitCode)). Resolve the Windows installer error and retry." }
    } finally {
        Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
    }
}
function Ensure-Tool([string]$Name,[string]$Package,[int]$Major,[int]$Minor = 0) {
    if (Test-Tool $Name $Major $Minor) { Write-Host "[OK] $Name"; return }
    if ((Read-Host "$Name is missing or too old. Install/update from official sources? [y/N]") -notmatch '^(y|yes)$') { throw 'Prerequisite installation declined.' }
    if (Get-Command winget -CommandType Application -ErrorAction SilentlyContinue) {
        $verb = if (Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue) { 'upgrade' } else { 'install' }
        & winget $verb --id $Package --exact --source winget --accept-package-agreements --accept-source-agreements
        $code = $LASTEXITCODE
        Refresh-Path
        if (Test-Tool $Name $Major $Minor) { Write-Host "[OK] $Name"; return }
        if ($code -in @(1641,3010)) { throw 'Restart Windows and rerun the same installer command.' }
        Write-Host "winget did not provide a usable $Name (exit $code). Trying official MSI."
    } else {
        Write-Host 'winget is unavailable. Using official MSI installer.'
    }
    Install-OfficialMsi $Name
    Refresh-Path
    if (-not (Test-Tool $Name $Major $Minor)) { throw "$Name is still unavailable or too old. Reopen PowerShell or repair PATH and rerun." }
    Write-Host "[OK] $Name"
}
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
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
    if ($Organization -or $OrganizationId -or $Apply -or $RunValidation -or $Deploy -or $Reset -or $Redeploy -or $AllowOwnerOnlyTeams -or $SetupSync -or $SourceCommit -or $ResumeRepositoryId -or $Prefix -ne 'aio-poc-') {
        if (-not $Organization -or -not $OrganizationId) { throw 'Advanced mode requires Organization and OrganizationId; omit all options for interactive mode.' }
        $arguments += @('--organization',$Organization,'--organization-id',$OrganizationId,'--prefix',$Prefix)
        if ($SourceCommit) { $arguments += @('--source-commit',$SourceCommit) }
        if ($ResumeRepositoryId) { $arguments += @('--resume-repository-id',$ResumeRepositoryId) }
        if ($Apply) { $arguments += '--apply' }
        if ($RunValidation) { $arguments += '--run-validation' }
        if ($Deploy) { $arguments += '--deploy' }
        if ($Reset) { $arguments += '--reset' }
        if ($Redeploy) { $arguments += '--redeploy' }
        if ($AllowOwnerOnlyTeams) { $arguments += '--allow-owner-only-teams' }
        if ($SetupSync) { $arguments += '--setup-sync' }
    }
    & node @arguments
    if ($LASTEXITCODE -ne 0) { throw "Installer stopped (exit $LASTEXITCODE). Review the reported reason before retrying." }
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
