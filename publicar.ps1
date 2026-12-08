# Publica no GitHub Pages as mudanças do app (normalmente só data/precos.json).
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$null = Get-Content "data\precos.json" -Raw | ConvertFrom-Json   # falha se o JSON estiver quebrado
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { "Nada para publicar."; exit 0 }
git commit -m ("Atualiza preços " + (Get-Date -Format "yyyy-MM-dd HH:mm")) | Out-Null
git push origin main
"Publicado."
