@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Remobile
if not exist "Remobile.hosts" (
  echo Распакуйте архив целиком. Рядом с этой программой нужен Remobile.hosts.
  pause
  exit /b 1
)
echo Remobile. Только для владельца сервера.
echo Убедитесь, что никто не видит ваш экран и запись терминала выключена.
echo Сейчас нужен пароль SSH сервера. Символы пароля не отображаются.
echo Затем выберите 1, чтобы посмотреть логин, или 2 для смены пароля CRM.
echo При несовпадении ключа узла прервите подключение.
"%SystemRoot%\System32\OpenSSH\ssh.exe" -F NUL -o UserKnownHostsFile=Remobile.hosts -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 -o ForwardAgent=no -o ClearAllForwardings=yes -o ConnectTimeout=12 -tt -p __SSH_PORT__ __SSH_DESTINATION__ /usr/bin/python3 -IB /opt/remobile/current/scripts/owner-access.py
if errorlevel 1 (
  echo Сеанс завершился с ошибкой. Проверьте подключение к серверу.
  pause
)
