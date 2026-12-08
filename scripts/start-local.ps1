param(
    [switch]$CheckOnly,
    [switch]$NoBrowser,
    [int]$TimeoutSeconds = 180
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Garantir TLS 1.2 em Windows 10/11 (PowerShell 5.1) e saída UTF-8 limpa
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
} catch {
    # Ignora em hosts sem console interativo
}

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$BackendDir  = Join-Path $ProjectRoot 'backend'
$RuntimeRoot = Join-Path $env:LOCALAPPDATA 'cyber-era-runtime'

$NodeVersion = '20.19.0'
$NodeZipUrl  = "https://nodejs.org/dist/v$NodeVersion/node-v$NodeVersion-win-x64.zip"
$Jdk21ZipUrl = 'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk'

$FrontendPort = 4200
$BackendPort  = 8080
$FrontendUrl  = "http://localhost:$FrontendPort"
$BackendUrl   = "http://localhost:$BackendPort"
$HealthUrl    = "$BackendUrl/api/health"

# ------------------------------------------------------------------------------
# Utilitários de log e rede
# ------------------------------------------------------------------------------
function Write-Step([string]$Message) {
    Write-Host ''
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Write-Ok([string]$Message) {
    Write-Host "  [OK]   $Message" -ForegroundColor Green
}

function Write-Info([string]$Message) {
    Write-Host "  [INFO] $Message" -ForegroundColor Gray
}

function Write-Warn([string]$Message) {
    Write-Host "  [AVISO] $Message" -ForegroundColor Yellow
}

function Write-Fail([string]$Message) {
    Write-Host "  [ERRO] $Message" -ForegroundColor Red
}

function Download-FileFast([string]$Url, [string]$DestPath) {
    $curl = Get-Command 'curl.exe' -ErrorAction SilentlyContinue
    if ($curl) {
        & $curl.Source -fL --retry 3 --retry-delay 2 --progress-bar -o $DestPath $Url
        if ($LASTEXITCODE -eq 0 -and (Test-Path $DestPath)) {
            return
        }
    }

    Write-Info 'Usando fallback PowerShell WebClient para download...'
    $prevProgress = $ProgressPreference
    try {
        $ProgressPreference = 'SilentlyContinue'
        $wc = New-Object System.Net.WebClient
        $wc.DownloadFile($Url, $DestPath)
    } finally {
        $ProgressPreference = $prevProgress
    }
}

function Expand-ZipAtomic([string]$ZipPath, [string]$TargetDir, [string]$RequiredRelativePath) {
    $parent = Split-Path $TargetDir -Parent
    if (-not (Test-Path $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }

    $staging = Join-Path $parent ("_staging_" + [Guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory -Path $staging -Force | Out-Null

    try {
        $tar = Get-Command 'tar.exe' -ErrorAction SilentlyContinue
        $extracted = $false
        if ($tar) {
            & $tar.Source -xf $ZipPath -C $staging 2>$null
            if ($LASTEXITCODE -eq 0) {
                $extracted = $true
            }
        }
        if (-not $extracted) {
            $prevProgress = $ProgressPreference
            try {
                $ProgressPreference = 'SilentlyContinue'
                Expand-Archive -Path $ZipPath -DestinationPath $staging -Force
            } finally {
                $ProgressPreference = $prevProgress
            }
        }

        # Se o ZIP contém uma única pasta raiz, promove o conteúdo dela para TargetDir
        $entries = @(Get-ChildItem -Path $staging)
        $sourceDir = if ($entries.Count -eq 1 -and $entries[0].PSIsContainer) {
            $entries[0].FullName
        } else {
            $staging
        }

        if (-not (Test-Path (Join-Path $sourceDir $RequiredRelativePath))) {
            throw "Estrutura inesperada no pacote baixado (arquivo ausente: $RequiredRelativePath)."
        }

        if (Test-Path $TargetDir) {
            Remove-Item -Path $TargetDir -Recurse -Force
        }
        Move-Item -Path $sourceDir -Destination $TargetDir
    } finally {
        if (Test-Path $staging) {
            Remove-Item -Path $staging -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}

# ------------------------------------------------------------------------------
# 1. Node.js 20+ LTS (sistema -> cache portátil -> download automático)
# ------------------------------------------------------------------------------
function Get-NodeMajorVersion([string]$NodeExe) {
    try {
        $raw = (& $NodeExe -v 2>$null)
        if ($raw -match '^v(\d+)\.') {
            return [int]$Matches[1]
        }
    } catch {}
    return 0
}

function Ensure-NodeJs {
    Write-Step 'Verificando Node.js 20+ e npm'

    $sysNode = Get-Command 'node.exe' -ErrorAction SilentlyContinue
    $sysNpm  = Get-Command 'npm.cmd'  -ErrorAction SilentlyContinue
    if ($sysNode -and $sysNpm) {
        $major = Get-NodeMajorVersion $sysNode.Source
        if ($major -ge 20) {
            $ver = (& $sysNode.Source -v).Trim()
            Write-Ok "Node.js $ver encontrado no sistema ($($sysNode.Source))."
            return
        }
        Write-Warn "Node.js do sistema e antigo (major $major < 20). Usando runtime portatil v$NodeVersion."
    }

    $cachedNodeDir = Join-Path $RuntimeRoot 'node'
    $cachedNodeExe = Join-Path $cachedNodeDir 'node.exe'
    if (Test-Path $cachedNodeExe) {
        $major = Get-NodeMajorVersion $cachedNodeExe
        if ($major -ge 20) {
            $env:PATH = "$cachedNodeDir;$env:PATH"
            $ver = (& $cachedNodeExe -v).Trim()
            Write-Ok "Node.js portatil $ver pronto em $cachedNodeDir."
            return
        }
    }

    if ($CheckOnly) {
        throw "Node.js 20+ nao encontrado (modo -CheckOnly nao realiza download)."
    }

    Write-Info "Baixando Node.js v$NodeVersion LTS portatil (~30 MB, sem necessidade de Admin)..."
    $zipFile = Join-Path $env:TEMP "cyber-era-node-$NodeVersion.zip"
    try {
        Download-FileFast $NodeZipUrl $zipFile
        Write-Info "Extraindo Node.js em $cachedNodeDir..."
        Expand-ZipAtomic $zipFile $cachedNodeDir 'node.exe'
    } finally {
        if (Test-Path $zipFile) {
            Remove-Item $zipFile -Force -ErrorAction SilentlyContinue
        }
    }

    $env:PATH = "$cachedNodeDir;$env:PATH"
    $ver = (& $cachedNodeExe -v).Trim()
    Write-Ok "Node.js $ver configurado com sucesso."
}

# ------------------------------------------------------------------------------
# 2. JDK 21 LTS (sistema -> JAVA_HOME -> cache portátil -> Adoptium Temurin 21)
# ------------------------------------------------------------------------------
function Get-JavaMajorVersion([string]$JavaExe) {
    try {
        $oldErr = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        $out = (& $JavaExe -version 2>&1) -join "`n"
        $ErrorActionPreference = $oldErr
        if ($out -match 'version "(\d+)(\.|\")') {
            return [int]$Matches[1]
        }
    } catch {}
    return 0
}

function Test-ValidJdk21([string]$JdkRoot) {
    if (-not $JdkRoot) { return $false }
    $javaExe  = Join-Path $JdkRoot 'bin\java.exe'
    $javacExe = Join-Path $JdkRoot 'bin\javac.exe'
    if (-not ((Test-Path $javaExe) -and (Test-Path $javacExe))) {
        return $false
    }
    $major = Get-JavaMajorVersion $javaExe
    return ($major -ge 21 -and $major -le 23)
}

function Use-Jdk([string]$JdkRoot, [string]$Origin) {
    $env:JAVA_HOME = $JdkRoot
    $env:PATH = "$(Join-Path $JdkRoot 'bin');$env:PATH"
    $major = Get-JavaMajorVersion (Join-Path $JdkRoot 'bin\java.exe')
    Write-Ok "JDK $major pronto ($Origin): $JdkRoot"
}

function Ensure-Jdk21 {
    Write-Step 'Verificando JDK 21 (necessario para o Backend Spring Boot)'

    # 1. Diretórios padrão de instalação de JDK 21 no Windows
    $searchPatterns = @(
        'C:\Program Files\Microsoft\jdk-21*',
        'C:\Program Files\Eclipse Adoptium\jdk-21*',
        'C:\Program Files\Java\jdk-21*',
        'C:\Program Files\Amazon Corretto\jdk21*',
        'C:\Program Files\Zulu\zulu-21*',
        'C:\Program Files\BellSoft\LibericaJDK-21*'
    )
    foreach ($pattern in $searchPatterns) {
        $matches = @(Get-Item -Path $pattern -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
        foreach ($dir in $matches) {
            if ($dir.PSIsContainer -and (Test-ValidJdk21 $dir.FullName)) {
                Use-Jdk $dir.FullName 'instalado no sistema'
                return
            }
        }
    }

    # 2. JAVA_HOME já configurado (desde que seja JDK 21-23 compatível com Spring Boot 3.4)
    if ($env:JAVA_HOME -and (Test-ValidJdk21 $env:JAVA_HOME)) {
        Use-Jdk $env:JAVA_HOME 'JAVA_HOME'
        return
    }

    # 3. javac no PATH (compatível com 21-23)
    $sysJavac = Get-Command 'javac.exe' -ErrorAction SilentlyContinue
    if ($sysJavac) {
        $candidateRoot = Split-Path (Split-Path $sysJavac.Source -Parent) -Parent
        if (Test-ValidJdk21 $candidateRoot) {
            Use-Jdk $candidateRoot 'PATH'
            return
        }
    }

    # 4. Cache portátil local
    $cachedJdkDir = Join-Path $RuntimeRoot 'jdk-21'
    if (Test-ValidJdk21 $cachedJdkDir) {
        Use-Jdk $cachedJdkDir 'cache portatil'
        return
    }

    if ($CheckOnly) {
        throw "JDK 21 nao encontrado (modo -CheckOnly nao realiza download)."
    }

    # 5. Download automático do Eclipse Temurin JDK 21 LTS (sem Admin)
    Write-Info 'JDK 21 nao encontrado. Baixando Eclipse Temurin JDK 21 LTS portatil (~205 MB)...'
    Write-Info 'Isso acontece apenas uma vez neste PC.'
    $zipFile = Join-Path $env:TEMP 'cyber-era-temurin-jdk21.zip'
    try {
        Download-FileFast $Jdk21ZipUrl $zipFile
        Write-Info "Extraindo JDK 21 em $cachedJdkDir..."
        Expand-ZipAtomic $zipFile $cachedJdkDir 'bin\javac.exe'
    } finally {
        if (Test-Path $zipFile) {
            Remove-Item $zipFile -Force -ErrorAction SilentlyContinue
        }
    }

    Use-Jdk $cachedJdkDir 'portatil baixado agora'
}

# ------------------------------------------------------------------------------
# 3. Dependências do Frontend (node_modules sincronizado com package-lock.json)
# ------------------------------------------------------------------------------
function Ensure-FrontendDependencies {
    Write-Step 'Verificando dependencias do Frontend (Angular + Phaser)'

    $nodeModules = Join-Path $ProjectRoot 'node_modules'
    $rootLock    = Join-Path $ProjectRoot 'package-lock.json'
    $installedLock = Join-Path $nodeModules '.package-lock.json'

    $needsInstall = $false
    $useCi = $false

    if (-not (Test-Path $nodeModules)) {
        $needsInstall = $true
        $useCi = (Test-Path $rootLock)
        Write-Info 'Pasta node_modules ausente. Instalando dependencias pela primeira vez...'
    } elseif ((Test-Path $rootLock) -and (Test-Path $installedLock)) {
        if ((Get-Item $rootLock).LastWriteTimeUtc -gt (Get-Item $installedLock).LastWriteTimeUtc) {
            $needsInstall = $true
            Write-Info 'package-lock.json foi atualizado. Sincronizando dependencias...'
        }
    }

    if (-not $needsInstall) {
        Write-Ok 'Dependencias do frontend ja estao instaladas e atualizadas.'
        return
    }

    if ($CheckOnly) {
        Write-Warn 'Dependencias do frontend precisariam ser instaladas (ignorado em -CheckOnly).'
        return
    }

    Push-Location $ProjectRoot
    try {
        if ($useCi) {
            & npm.cmd ci --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) {
                Write-Warn 'npm ci falhou; tentando npm install como fallback...'
                & npm.cmd install --no-audit --no-fund
            }
        } else {
            & npm.cmd install --no-audit --no-fund
        }
        if ($LASTEXITCODE -ne 0) {
            throw 'Falha ao instalar dependencias do frontend (npm).'
        }
    } finally {
        Pop-Location
    }

    Write-Ok 'Dependencias do frontend prontas.'
}

# ------------------------------------------------------------------------------
# 4. Verificação de portas (IPv4 + IPv6) e inicialização dos serviços
# ------------------------------------------------------------------------------
function Test-PortListening([int]$Port) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($conns) { return $true }
    } catch {
        # Fallback para ambientes sem módulo NetTCPIP
    }
    $lines = netstat -ano 2>$null | Select-String -Pattern ":$Port\s+.*LISTENING"
    return [bool]$lines
}

function Test-HttpOk([string]$Url) {
    try {
        $resp = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 2 -ErrorAction Stop
        return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400)
    } catch {
        return $false
    }
}

function Stop-ProcessTree([int]$ProcessId) {
    try {
        & taskkill.exe /F /T /PID $ProcessId >$null 2>&1
    } catch {}
}

# ------------------------------------------------------------------------------
# Fluxo principal
# ------------------------------------------------------------------------------
Write-Host '================================================================' -ForegroundColor Magenta
Write-Host '  CYBER ERA - Operacao Sentinela (Setup + Launcher Automatico)'  -ForegroundColor White
Write-Host '================================================================' -ForegroundColor Magenta

Ensure-NodeJs
Ensure-Jdk21
Ensure-FrontendDependencies

if ($CheckOnly) {
    Write-Step 'Modo -CheckOnly concluido'
    Write-Ok "Ambiente validado. Porta $BackendPort aberta: $(Test-PortListening $BackendPort) | Porta $FrontendPort aberta: $(Test-PortListening $FrontendPort)"
    exit 0
}

Write-Step 'Iniciando servicos (Backend API + Frontend Angular)'

$launchedPids = New-Object System.Collections.Generic.List[int]

# Backend (porta 8080)
$backendAlreadyUp = Test-PortListening $BackendPort
if ($backendAlreadyUp) {
    Write-Ok "Backend API ja esta ativo na porta $BackendPort."
} else {
    $mvnw = Join-Path $BackendDir 'mvnw.cmd'
    if (-not (Test-Path $mvnw)) {
        throw "Maven Wrapper nao encontrado em $mvnw."
    }
    Write-Info "Subindo Backend Spring Boot na porta $BackendPort (na 1a execucao o Maven baixa dependencias)..."
    $backendArgs = "/k title CYBER ERA - Backend API ($BackendPort) & call mvnw.cmd spring-boot:run"
    $backendProc = Start-Process -FilePath 'cmd.exe' -ArgumentList $backendArgs -WorkingDirectory $BackendDir -PassThru
    $launchedPids.Add($backendProc.Id)
}

# Frontend (porta 4200)
$frontendAlreadyUp = Test-PortListening $FrontendPort
if ($frontendAlreadyUp) {
    Write-Ok "Frontend Angular ja esta ativo na porta $FrontendPort."
} else {
    Write-Info "Subindo Frontend Angular na porta $FrontendPort..."
    $frontendArgs = "/k title CYBER ERA - Frontend Angular ($FrontendPort) & call npm.cmd start"
    $frontendProc = Start-Process -FilePath 'cmd.exe' -ArgumentList $frontendArgs -WorkingDirectory $ProjectRoot -PassThru
    $launchedPids.Add($frontendProc.Id)
}

# Aguardar ambos ficarem prontos
Write-Step "Aguardando aplicacao ficar pronta (ate ${TimeoutSeconds}s)"

$deadline  = (Get-Date).AddSeconds($TimeoutSeconds)
$startAt   = Get-Date
$backOk    = $false
$frontOk   = $false
$lastLogAt = Get-Date

while ((Get-Date) -lt $deadline -and (-not $backOk -or -not $frontOk)) {
    if (-not $backOk -and (Test-HttpOk $HealthUrl)) {
        $backOk = $true
        Write-Ok "Backend API ONLINE em $BackendUrl"
    }
    if (-not $frontOk -and (Test-HttpOk $FrontendUrl)) {
        $frontOk = $true
        Write-Ok "Frontend Angular ONLINE em $FrontendUrl"
    }
    if (-not $backOk -or -not $frontOk) {
        if (((Get-Date) - $lastLogAt).TotalSeconds -ge 10) {
            $elapsed = [int]((Get-Date) - $startAt).TotalSeconds
            $bStatus = if ($backOk) { 'ONLINE' } else { 'iniciando...' }
            $fStatus = if ($frontOk) { 'ONLINE' } else { 'compilando...' }
            Write-Info "Aguardando (${elapsed}s) | Backend: $bStatus | Frontend: $fStatus"
            $lastLogAt = Get-Date
        }
        Start-Sleep -Seconds 2
    }
}

Write-Host ''
Write-Host '================================================================' -ForegroundColor Green
Write-Host '  CYBER ERA PRONTO!' -ForegroundColor White
Write-Host '----------------------------------------------------------------' -ForegroundColor Green
Write-Host "  Jogo (Frontend):   $FrontendUrl" -ForegroundColor White
Write-Host "  API Health Check:  $HealthUrl" -ForegroundColor Gray
Write-Host "  API Relatorios:    $BackendUrl/api/reports" -ForegroundColor Gray
Write-Host "  Console Banco H2:  $BackendUrl/h2-console" -ForegroundColor Gray
Write-Host '================================================================' -ForegroundColor Green
Write-Host ''

if (-not $backOk) {
    Write-Warn "Backend ainda nao respondeu em $HealthUrl (confira a janela 'CYBER ERA - Backend API'). O jogo abre normalmente."
}
if (-not $frontOk) {
    Write-Warn "Frontend ainda nao respondeu em $FrontendUrl (confira a janela 'CYBER ERA - Frontend Angular')."
}

if (-not $NoBrowser -and $frontOk) {
    Write-Info "Abrindo $FrontendUrl no navegador padrao..."
    Start-Process $FrontendUrl
}

if ($launchedPids.Count -eq 0) {
    Write-Info 'Todos os servicos ja estavam em execucao.'
    exit 0
}

Write-Host ''
Write-Host 'Pressione [ENTER] nesta janela para ENCERRAR os servidores iniciados' -ForegroundColor Yellow
Write-Host '(ou feche esta janela pelo X para manter tudo rodando em segundo plano).' -ForegroundColor Gray
try {
    [void](Read-Host)
} catch {
    exit 0
}

Write-Step 'Encerrando servidores iniciados por este launcher'
foreach ($procId in $launchedPids) {
    Stop-ProcessTree $procId
}
Write-Ok 'Servidores encerrados com sucesso.'
Start-Sleep -Seconds 1
