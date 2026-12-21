@echo off
setlocal
set "LOCAL_NODE_BIN=%~dp0..\.salla-toolchain\node_modules\node-win-x64\bin"
if exist "%LOCAL_NODE_BIN%\node.exe" set "PATH=%LOCAL_NODE_BIN%;%PATH%"
set "PATH=%APPDATA%\npm;%PATH%"

pushd "%~dp0" || exit /b 1
call salla.cmd theme dev --no-open %*
set "DEV_EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %DEV_EXIT_CODE%
