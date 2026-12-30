@echo off
cd /d "%~dp0"
set "JAVA_HOME=%~dp0_tools\jdk8\jdk8u514-b01"
"%~dp0_tools\jdk8\jdk8u514-b01\bin\java.exe" -jar "backend\target\portaria-0.0.1-SNAPSHOT.jar"
pause
