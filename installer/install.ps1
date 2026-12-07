#requires -Version 7.2
<#
.SYNOPSIS
Bootstrap a private All-in-One Workspace configuration repository.
.DESCRIPTION
Read-only by default. Apply creates only company-config or verifies an
explicitly bound existing bootstrap. No App keys, privileged apply, reset,
deletion, Projects or teams. Review the source revision before use.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9-]{0,38}$')][string]$Organization,
    [Parameter(Mandatory)][ValidatePattern('^[1-9][0-9]*$')][string]$OrganizationId,
    [ValidatePattern('^[a-f0-9]{40}$')][string]$SourceCommit = 'c1b57956db1480dfbcfd033e6fd06316d710d810',
    [ValidatePattern('^[a-z0-9]+(?:-[a-z0-9]+)*-$')][string]$Prefix = 'aio-poc-',
    [ValidatePattern('^[1-9][0-9]*$')][string]$ResumeRepositoryId,
    [switch]$Apply,
    [switch]$RunValidation
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$source = 'Zhivixa/All-in-One-Workspace'
$sourceId = '1487068031'
$target = "$Organization/company-config"
$utf8 = [System.Text.UTF8Encoding]::new($false, $true)
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Install GitHub CLI (gh) first.' }
if ($env:GH_TOKEN -or $env:GITHUB_TOKEN -or $env:GH_ENTERPRISE_TOKEN -or $env:GHE_TOKEN -or $env:GH_DEBUG) {
    throw 'Use normal gh browser authentication. Remove token/debug environment overrides for this session.'
}
if ($RunValidation -and -not $Apply) { throw '-RunValidation requires -Apply.' }

function Invoke-GhJson {
    param([Parameter(Mandatory)][string]$Endpoint,[string]$Method='GET',[object]$Body)
    $arguments = @('api','--hostname','github.com','--method',$Method,
        '-H','Accept: application/vnd.github+json','-H','X-GitHub-Api-Version: 2022-11-28',$Endpoint)
    $temp = $null
    try {
        if ($PSBoundParameters.ContainsKey('Body')) {
            $temp = [IO.Path]::GetTempFileName()
            [IO.File]::WriteAllText($temp,($Body | ConvertTo-Json -Depth 100 -Compress),$utf8)
            $arguments += @('--input',$temp)
        }
        $output = & gh @arguments
        if ($LASTEXITCODE -ne 0) { throw "GitHub API failed: $Method $Endpoint. Stop and reconcile before retrying." }
        if ($null -ne $output -and ($output -join [Environment]::NewLine).Trim()) {
            return (($output -join [Environment]::NewLine) | ConvertFrom-Json -Depth 100 -NoEnumerate)
        }
    } finally {
        if ($temp) { Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue }
    }
}
function Get-OrganizationRepositories {
    $output = & gh api --hostname github.com --method GET --paginate --slurp "orgs/$Organization/repos?type=all&per_page=100"
    if ($LASTEXITCODE -ne 0) { throw 'Cannot enumerate organization repositories.' }
    $pages = ($output -join [Environment]::NewLine) | ConvertFrom-Json -Depth 100 -NoEnumerate
    foreach ($page in $pages) { foreach ($item in $page) { $item } }
}
function Assert-TargetRepository($repo) {
    if ([string]$repo.owner.id -ne $OrganizationId -or $repo.owner.login -ine $Organization -or
        $repo.name -cne 'company-config' -or -not $repo.private -or $repo.visibility -ne 'private' -or
        -not $repo.permissions.admin -or $repo.archived -or $repo.fork) {
        throw 'Target repository ownership, visibility, admin access or identity check failed.'
    }
}
function Get-GitBlobSha([string]$Content) {
    $bytes = $utf8.GetBytes($Content)
    $header = $utf8.GetBytes("blob $($bytes.Length)" + [char]0)
    $sha = [Security.Cryptography.SHA1]::HashData([byte[]]($header + $bytes))
    return [Convert]::ToHexString($sha).ToLowerInvariant()
}
function Get-SourceFiles {
    $commit = Invoke-GhJson "repos/$source/git/commits/$SourceCommit"
    if ($commit.sha -cne $SourceCommit) { throw 'Source commit mismatch.' }
    $tree = Invoke-GhJson "repos/$source/git/trees/$($commit.tree.sha)?recursive=1"
    if ($tree.truncated) { throw 'Source tree is incomplete.' }
    $files = [ordered]@{}
    foreach ($entry in $tree.tree) {
        if ($entry.type -ne 'blob') { continue }
        if ($entry.path -notmatch '^(config|tools|examples|starter)/' -and $entry.path -cne 'release.json') { continue }
        if ($entry.mode -ne '100644' -or $entry.size -gt 1000000) { throw "Unsupported source file: $($entry.path)" }
        $blob = Invoke-GhJson "repos/$source/git/blobs/$($entry.sha)"
        if ($blob.encoding -ne 'base64') { throw 'Unexpected source blob encoding.' }
        $content = $utf8.GetString([Convert]::FromBase64String($blob.content))
        if ((Get-GitBlobSha $content) -cne $entry.sha) { throw "Source blob hash mismatch: $($entry.path)" }
        $files[$entry.path] = $content
    }
    foreach ($required in @('config/workspace-template.json','config/company-blueprint.json','config/business-rules.json','tools/test-planner.mjs','tools/test-issue-policy.mjs','tools/test-repository-provisioner.mjs','tools/test-provisioning-context.mjs','tools/run-repository-provisioner.mjs','examples/deployment-repositories.example.json','starter/actions/validate-company-template.yml','starter/actions/provision-company-repositories.yml','release.json')) {
        if (-not $files.Contains($required)) { throw "Required source missing: $required" }
    }
    return ,$files
}
function Get-BranchCommit($repository) {
    $branch = [Uri]::EscapeDataString($repository.default_branch)
    $ref = Invoke-GhJson "repos/$target/git/ref/heads/$branch"
    return (Invoke-GhJson "repos/$target/git/commits/$($ref.object.sha)")
}
function Get-TreeMap([string]$TreeSha) {
    $tree = Invoke-GhJson "repos/$target/git/trees/$($TreeSha)?recursive=1"
    if ($tree.truncated) { throw 'Target tree is incomplete.' }
    $map = @{}
    foreach ($entry in $tree.tree) {
        if ($entry.type -eq 'tree') { continue }
        if ($entry.type -ne 'blob' -or $entry.mode -ne '100644') { throw "Unexpected target file type: $($entry.path)" }
        $map[$entry.path] = $entry.sha
    }
    return ,$map
}

Write-Host 'All-in-One Workspace | Bootstrap preview'
$identity = Invoke-GhJson 'user'
$membership = Invoke-GhJson "user/memberships/orgs/$Organization"
if ($membership.state -ne 'active' -or $membership.role -ne 'admin' -or
    [string]$membership.organization.id -ne $OrganizationId -or $membership.organization.login -ine $Organization) {
    throw 'An active organization owner account and matching organization ID are required.'
}
$sourceRepo = Invoke-GhJson "repos/$source"
if ([string]$sourceRepo.id -ne $sourceId -or $sourceRepo.full_name -cne $source -or $sourceRepo.private) {
    throw 'Public distribution source identity mismatch.'
}
$inventory = @(Get-OrganizationRepositories)
$existing = @($inventory | Where-Object { $_.name -ieq 'company-config' })
if ($existing.Count -gt 1) { throw 'Ambiguous bootstrap repository.' }
if ($existing.Count -eq 1) {
    if (-not $ResumeRepositoryId -or [string]$existing[0].id -ne $ResumeRepositoryId) {
        throw "Existing company-config (ID $($existing[0].id)); explicit verified -ResumeRepositoryId required. No automatic adoption."
    }
    $bootstrap = Invoke-GhJson "repos/$target"
    Assert-TargetRepository $bootstrap
} elseif ($ResumeRepositoryId) { throw 'Bound repository is missing. Do not recreate it.' }

$files = Get-SourceFiles
$manifest = $files['examples/deployment-repositories.example.json'] | ConvertFrom-Json -Depth 100 -AsHashtable
$manifest.organization.login = $membership.organization.login
$manifest.organization.id = $OrganizationId
$manifest.purpose = 'Private approved deployment manifest; isolated sample repositories.'
$manifest.prefix = $Prefix
$manifest.bindings = @{}
foreach ($entry in $manifest.repositories) {
    $entry.name = $Prefix + $entry.key
    if ($entry.name.Length -gt 100) { throw 'Generated repository name exceeds GitHub limit.' }
    if ($inventory | Where-Object { $_.name -ieq $entry.name }) {
        throw "Unbound deployment name collision: $($entry.name). Stop and reconcile."
    }
}
$manifest.executionRepository.id = if ($existing.Count) { [string]$bootstrap.id } else { 'UNBOUND' }
$files['.github/workflows/validate-company-template.yml'] = $files['starter/actions/validate-company-template.yml']
$files['.github/workflows/provision-company-repositories.yml'] = $files['starter/actions/provision-company-repositories.yml']
$files['AIO-INSTALLATION.md'] = "# All-in-One Workspace bootstrap" + [Environment]::NewLine +
    "Source: https://github.com/$source/tree/$SourceCommit" + [Environment]::NewLine +
    "Private configuration. Review administrator access and run offline validation before enabling any credentials." + [Environment]::NewLine

Write-Host "Signed in as: $($identity.login)"
Write-Host "Target: $target (organization ID $OrganizationId)"
Write-Host "Reviewed source: $SourceCommit"
Write-Host "Visible repositories: $($inventory.Count)"
Write-Host "Files to verify/install: $($files.Count + 1)"
Write-Host 'Future private repository proposals (not created by this script):'
foreach ($entry in $manifest.repositories) { Write-Host "  $($entry.name) [$($entry.role)]" }
if (-not $Apply) {
    Write-Host 'PLAN ONLY: no GitHub resources changed. Rerun with -Apply after review.'
    return
}
$confirmation = Read-Host "Type $Organization/$OrganizationId to authorize this bootstrap only"
if ($confirmation -cne "$Organization/$OrganizationId") { throw 'Confirmation did not match. No writes performed.' }
if ($existing.Count -eq 0) {
    # GitHub rejects duplicate names; never substitute a different target.
    $created = Invoke-GhJson -Endpoint "orgs/$Organization/repos" -Method POST -Body @{
        name='company-config'; private=$true; auto_init=$true; has_issues=$true; has_wiki=$false;
        description='All-in-One Workspace private company configuration'
    }
    Write-Host "Creation receipt: repository ID $($created.id). Keep this ID for reconciliation."
    $bootstrap = Invoke-GhJson "repos/$target"
    Assert-TargetRepository $bootstrap
    if ([string]$bootstrap.id -ne [string]$created.id) { throw 'Creation readback ID mismatch.' }
}
$manifest.executionRepository.id = [string]$bootstrap.id
$files['config/deployment/repositories.json'] = ($manifest | ConvertTo-Json -Depth 100) + [Environment]::NewLine

$parent = Get-BranchCommit $bootstrap
$current = Get-TreeMap $parent.tree.sha
# Only accept a fresh README or exact installed files. Never overwrite drift.
foreach ($path in $current.Keys) {
    if ($path -ceq 'README.md') { continue }
    if (-not $files.Contains($path) -or $current[$path] -cne (Get-GitBlobSha $files[$path])) {
        throw "Existing content differs from reviewed bootstrap: $path. No overwrite."
    }
}
$entries = @(
    foreach ($path in $files.Keys) {
        if (-not $current.ContainsKey($path)) {
            @{path=$path;mode='100644';type='blob';content=[string]$files[$path]}
        }
    }
)
if ($entries.Count -gt 0) {
    $newTree = Invoke-GhJson -Endpoint "repos/$target/git/trees" -Method POST -Body @{base_tree=$parent.tree.sha;tree=$entries}
    $proposed = Get-TreeMap $newTree.sha
    foreach ($path in $files.Keys) {
        if (-not $proposed.ContainsKey($path) -or $proposed[$path] -cne (Get-GitBlobSha $files[$path])) {
            throw "Proposed tree failed verification: $path"
        }
    }
    $commit = Invoke-GhJson -Endpoint "repos/$target/git/commits" -Method POST -Body @{
        message='Install reviewed All-in-One Workspace bootstrap';tree=$newTree.sha;parents=@($parent.sha)
    }
    $fresh = Get-BranchCommit $bootstrap
    if ($fresh.sha -ne $parent.sha) { throw 'Branch changed concurrently. Stop and reconcile.' }
    $branch = [Uri]::EscapeDataString($bootstrap.default_branch)
    $null = Invoke-GhJson -Endpoint "repos/$target/git/refs/heads/$branch" -Method PATCH -Body @{sha=$commit.sha;force=$false}
}
$verifiedRepo = Invoke-GhJson "repos/$target"
Assert-TargetRepository $verifiedRepo
if ([string]$verifiedRepo.id -ne [string]$bootstrap.id) { throw 'Target identity changed.' }
$verifiedCommit = Get-BranchCommit $verifiedRepo
$verified = Get-TreeMap $verifiedCommit.tree.sha
foreach ($path in $files.Keys) {
    if (-not $verified.ContainsKey($path) -or $verified[$path] -cne (Get-GitBlobSha $files[$path])) {
        throw "Installed file verification failed: $path"
    }
}
Write-Host "BOOTSTRAP VERIFIED: https://github.com/$target"
Write-Host "Repository ID: $($verifiedRepo.id); commit: $($verifiedCommit.sha)"
Write-Host 'Next: review admin-only repository access and run offline validation. Do not enable App credentials yet.'
if ($RunValidation) {
    # Explicit opt-in. A successful dispatch is not a passing test.
    & gh workflow run validate-company-template.yml --repo $target --ref $verifiedRepo.default_branch
    if ($LASTEXITCODE -ne 0) { throw 'Bootstrap verified, but validation dispatch failed. Use the Actions tab.' }
    Write-Host "Validation requested (not verified): https://github.com/$target/actions"
}
