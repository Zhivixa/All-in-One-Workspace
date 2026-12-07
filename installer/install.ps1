#requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Organization,
    [Parameter(Mandatory)][string]$OrganizationId,
    [string]$SourceCommit,
    [string]$Prefix = 'aio-poc-',
    [string]$ResumeRepositoryId,
    [switch]$Apply,
    [switch]$RunValidation
)
$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js 20+ first.' }
$engine = Join-Path $PSScriptRoot 'bootstrap.mjs'
if (-not (Test-Path -LiteralPath $engine -PathType Leaf)) { throw 'Download bootstrap.mjs from the same reviewed revision beside install.ps1.' }
$arguments = @($engine,'--organization',$Organization,'--organization-id',$OrganizationId,'--prefix',$Prefix)
if ($SourceCommit) { $arguments += @('--source-commit',$SourceCommit) }
if ($ResumeRepositoryId) { $arguments += @('--resume-repository-id',$ResumeRepositoryId) }
if ($Apply) { $arguments += '--apply' }
if ($RunValidation) { $arguments += '--run-validation' }
& node @arguments
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
