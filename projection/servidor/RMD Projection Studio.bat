@echo off
rem RMD Projection Studio - liga o servidor local (computador + celular) e abre o editor.
cd /d "%~dp0"
rem Cria/refaz o icone da Area de Trabalho (abre sempre por este arquivo).
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut($d+'\RMD Projection Studio.lnk'); $s.TargetPath='%~dp0RMD Projection Studio.bat'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%~dp0app\icon.ico,0'; $s.WindowStyle=7; $s.Description='RMD Projection Studio - projecao mapeada'; $s.Save()" >nul 2>nul
where pyw >nul 2>nul && goto PYW
where pythonw >nul 2>nul && goto PYTHONW
where py >nul 2>nul && goto PY
where python >nul 2>nul && goto PYTHON
echo O Python nao foi encontrado neste computador. Instale o Python 3 (python.org) e abra o RMD Projection Studio de novo.
echo Enquanto isso, o editor funciona pelo site: https://rinaldomiranda-netizen.github.io/projection/
start "" "https://rinaldomiranda-netizen.github.io/projection/"
pause
exit /b 1
:PYW
start "" pyw -3 rmd_projection_server.py
exit /b 0
:PYTHONW
start "" pythonw rmd_projection_server.py
exit /b 0
:PY
start "" /min py -3 rmd_projection_server.py
exit /b 0
:PYTHON
start "" /min python rmd_projection_server.py
exit /b 0
