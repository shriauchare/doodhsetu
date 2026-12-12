# DoodhSetu - one-time SQL Server Express setup (run as Administrator)
# - Enables TCP/IP on port 1433 for instance SQLEXPRESS
# - Enables mixed-mode (SQL + Windows) authentication
# - Restarts SQL Server
# - Creates database "doodhsetu" and login "doodhsetu_app"
param(
    [string]$Instance = "SQLEXPRESS",
    [string]$AppPassword = "DoodhSetu@Dev2026"
)
$ErrorActionPreference = "Stop"
$log = Join-Path $PSScriptRoot "setup-sqlserver.log"
Start-Transcript -Path $log -Force | Out-Null
try {
    $instKey = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL").$Instance
    $base = "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\$instKey\MSSQLServer"

    Write-Host "Enabling TCP/IP on 1433..."
    Set-ItemProperty "$base\SuperSocketNetLib\Tcp" -Name Enabled -Value 1
    Set-ItemProperty "$base\SuperSocketNetLib\Tcp\IPAll" -Name TcpPort -Value "1433"
    Set-ItemProperty "$base\SuperSocketNetLib\Tcp\IPAll" -Name TcpDynamicPorts -Value ""

    Write-Host "Enabling mixed-mode authentication..."
    Set-ItemProperty $base -Name LoginMode -Value 2

    Write-Host "Restarting SQL Server..."
    Restart-Service "MSSQL`$$Instance" -Force
    Start-Sleep -Seconds 5

    $sqlcmd = (Get-Command sqlcmd -ErrorAction SilentlyContinue).Source
    if (-not $sqlcmd) { $sqlcmd = "C:\Program Files\SqlCmd\sqlcmd.exe" }

    $sql = @"
IF DB_ID('doodhsetu') IS NULL CREATE DATABASE doodhsetu;
GO
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'doodhsetu_app')
    CREATE LOGIN doodhsetu_app WITH PASSWORD = '$AppPassword', CHECK_POLICY = OFF;
GO
USE doodhsetu;
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'doodhsetu_app')
    CREATE USER doodhsetu_app FOR LOGIN doodhsetu_app;
ALTER ROLE db_owner ADD MEMBER doodhsetu_app;
GO
"@
    $tmp = Join-Path $env:TEMP "doodhsetu-setup.sql"
    Set-Content -Path $tmp -Value $sql -Encoding UTF8
    & $sqlcmd -S "localhost,1433" -E -C -i $tmp
    if ($LASTEXITCODE -ne 0) { throw "sqlcmd failed with $LASTEXITCODE" }
    Write-Host "DONE: database 'doodhsetu' ready, login 'doodhsetu_app'."
} catch {
    Write-Host "ERROR: $_"
} finally {
    Stop-Transcript | Out-Null
}
