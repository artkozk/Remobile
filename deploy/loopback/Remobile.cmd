@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Remobile
if not exist "Remobile.hosts" (
  echo Распакуйте архив целиком. Рядом с программой нужен Remobile.hosts.
  pause
  exit /b 1
)
echo Введите пароль SSH сервера. Символы пароля не отображаются.
echo После подключения оставьте это окно открытым.
echo В браузере откройте http://127.0.0.3:12161/login
echo Для входа на странице нужен отдельный пароль Remobile.
"%SystemRoot%\System32\OpenSSH\ssh.exe" -F NUL -o UserKnownHostsFile=Remobile.hosts -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 -o ForwardAgent=no -o ConnectTimeout=40 -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes -o PubkeyAuthentication=no -o KexAlgorithms=curve25519-sha256 -N -T -L 127.0.0.3:12161:127.0.0.1:2164 -p __SSH_PORT__ __SSH_DESTINATION__
if errorlevel 1 (
  echo Если порт занят, проверьте, открывается ли адрес в уже работающем туннеле.
  echo При ошибке проверки ключа остановитесь и проверьте сервер.
  pause
  exit /b 1
)
