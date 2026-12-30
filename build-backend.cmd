@echo off
cd /d "%~dp0"
set "JAVA_HOME=%~dp0_tools\jdk8\jdk8u514-b01"
call "%~dp0_tools\apache-maven-3.9.9\bin\mvn.cmd" -f "%~dp0backend\pom.xml" -DskipTests clean package
pause
