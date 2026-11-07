$ErrorActionPreference = "Stop"

$root = (Get-Location).Path
$envPath = Join-Path $root ".env"

if (-not (Test-Path (Join-Path $root "package.json")) -or -not (Test-Path (Join-Path $root "backend\app.js"))) {
    Write-Host ""
    Write-Host "ERROR: Ejecuta este script desde C:\DMV-Sistema-Web-APF2" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $envPath)) {
    if (Test-Path (Join-Path $root ".env.example")) {
        Copy-Item (Join-Path $root ".env.example") $envPath
    } else {
        New-Item -ItemType File -Path $envPath | Out-Null
    }
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$envPath.backup-whatsapp-$stamp"
Copy-Item $envPath $backup -Force

function Read-SecretPlain([string]$Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
}

function Set-EnvValue([string]$Key, [string]$Value) {
    $lines = @()
    if (Test-Path $envPath) { $lines = Get-Content $envPath }

    $escapedKey = [Regex]::Escape($Key)
    $found = $false
    $newLines = foreach ($line in $lines) {
        if ($line -match "^\s*$escapedKey=") {
            $found = $true
            "$Key=$Value"
        } else {
            $line
        }
    }
    if (-not $found) { $newLines += "$Key=$Value" }
    Set-Content -Path $envPath -Value $newLines -Encoding UTF8
}

function Read-Required([string]$Prompt, [string]$Default = "") {
    while ($true) {
        $suffix = if ($Default) { " [$Default]" } else { "" }
        $value = Read-Host "$Prompt$suffix"
        if ([string]::IsNullOrWhiteSpace($value)) { $value = $Default }
        if (-not [string]::IsNullOrWhiteSpace($value)) { return $value.Trim() }
        Write-Host "Este valor es obligatorio." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host " DMV - CONFIGURACION SOLO WHATSAPP BUSINESS" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "No se modifica ninguna variable de SUNAT." -ForegroundColor Green
Write-Host "Los secretos se guardan solo en tu .env local." -ForegroundColor Yellow
Write-Host ""

$graphVersion = Read-Required "Version Graph API que muestra Meta (ej. vXX.X)"
$phoneId = Read-Required "WhatsApp Phone Number ID"
$wabaId = Read-Required "WhatsApp Business Account (WABA) ID"
$accessToken = Read-SecretPlain "Access Token de Meta"
$verifyToken = Read-SecretPlain "Webhook Verify Token (crea una cadena privada)"
$appSecret = Read-SecretPlain "Meta App Secret"

Set-EnvValue "WHATSAPP_GRAPH_VERSION" $graphVersion
Set-EnvValue "WHATSAPP_PHONE_NUMBER_ID" $phoneId
Set-EnvValue "WHATSAPP_WABA_ID" $wabaId
Set-EnvValue "WHATSAPP_ACCESS_TOKEN" $accessToken
Set-EnvValue "WHATSAPP_VERIFY_TOKEN" $verifyToken
Set-EnvValue "WHATSAPP_APP_SECRET" $appSecret
Set-EnvValue "WHATSAPP_REQUIRE_SIGNATURE" "true"
Set-EnvValue "WHATSAPP_ALLOW_FREEFORM" "false"
Set-EnvValue "WHATSAPP_TEMPLATE_LANGUAGE" "es_PE"

Write-Host ""
Write-Host "Plantillas (puedes dejar Enter si todavia no estan aprobadas)." -ForegroundColor Cyan
$tplCot = Read-Host "Template cotizacion"
$tplVen = Read-Host "Template venta"
$tplSer = Read-Host "Template servicio"
$tplCom = Read-Host "Template comprobante"

if (-not [string]::IsNullOrWhiteSpace($tplCot)) { Set-EnvValue "WHATSAPP_TEMPLATE_COTIZACION" $tplCot.Trim() }
if (-not [string]::IsNullOrWhiteSpace($tplVen)) { Set-EnvValue "WHATSAPP_TEMPLATE_VENTA" $tplVen.Trim() }
if (-not [string]::IsNullOrWhiteSpace($tplSer)) { Set-EnvValue "WHATSAPP_TEMPLATE_SERVICIO" $tplSer.Trim() }
if (-not [string]::IsNullOrWhiteSpace($tplCom)) { Set-EnvValue "WHATSAPP_TEMPLATE_COMPROBANTE" $tplCom.Trim() }

Write-Host ""
Write-Host "Configuracion WhatsApp guardada." -ForegroundColor Green
Write-Host "Backup .env: $backup" -ForegroundColor Green
Write-Host ""
Write-Host "Ahora ejecuta:" -ForegroundColor Cyan
Write-Host ".\PROBAR_SOLO_WHATSAPP.cmd"
