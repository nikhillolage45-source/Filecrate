@echo off
title Uninstall FileCrate PDF Printer
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -Command \"Remove-Printer -Name ''FileCrate PDF'' -ErrorAction SilentlyContinue; Write-Host ''Removed FileCrate PDF printer.''; Start-Sleep 2\"'"
