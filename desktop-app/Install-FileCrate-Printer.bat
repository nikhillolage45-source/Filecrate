@echo off
title Install FileCrate Desktop & Virtual PDF Printer
echo Requesting Administrator rights to install the "FileCrate PDF" Windows printer...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"%~dp0Install-FileCrate-Printer.ps1\"'"
