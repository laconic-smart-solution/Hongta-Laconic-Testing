@echo off
setlocal
cd /d "%~dp0"

if not exist "pom.xml" (
  echo [ERROR] pom.xml not found. Please run this script from Hongta-Laconic-Testing root.
  exit /b 1
)

if not exist ".env" (
  echo [ERROR] .env not found.
  echo [INFO] Copy .env.example to .env and fill in the values, then run again.
  exit /b 1
)

if not defined JAVA_HOME (
  if exist "C:\Program Files\Java\jdk-21" (
    set "JAVA_HOME=C:\Program Files\Java\jdk-21"
  ) else if exist "C:\Program Files\Java\jdk-21.0.2" (
    set "JAVA_HOME=C:\Program Files\Java\jdk-21.0.2"
  ) else if exist "C:\Program Files\Eclipse Adoptium\jdk-21*" (
    for /d %%i in ("C:\Program Files\Eclipse Adoptium\jdk-21*") do set "JAVA_HOME=%%i"
  )
)

if defined JAVA_HOME (
  set "PATH=%JAVA_HOME%\bin;%PATH%"
)

if exist "mvnw.cmd" (
  echo [INFO] Starting Hongta Laconic Testing...
  call mvnw.cmd spring-boot:run %*
  exit /b %errorlevel%
)

where mvn >nul 2>&1
if errorlevel 1 (
  if exist "D:\tools\apache-maven-3.9.9\bin\mvn.cmd" (
    set "PATH=D:\tools\apache-maven-3.9.9\bin;%PATH%"
  )
)

where mvn >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Maven not found. Pull the latest dev branch so mvnw.cmd is present, or install Maven.
  exit /b 1
)

echo [INFO] Starting Hongta Laconic Testing...
call mvn spring-boot:run %*
exit /b %errorlevel%
