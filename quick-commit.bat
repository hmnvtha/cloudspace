@echo off
REM Quick commit script for Windows
echo Adding all changes to git...
git add .

echo.
set /p commit_message="Enter commit message: "

echo.
echo Committing changes...
git commit -m "%commit_message%"

echo.
echo Pushing to GitHub...
git push

echo.
echo Done!
