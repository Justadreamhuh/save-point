param([string]$FilePath)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$node=(Get-Command node.exe).Source

$scriptPath=Join-Path $PSScriptRoot 'archive.cjs'
if(!$FilePath){
 Add-Type -AssemblyName System.Windows.Forms
 $dlg=New-Object System.Windows.Forms.OpenFileDialog
 $dlg.Title='选择 SAVE POINT 联动包'
 $dlg.Filter='SAVE POINT (*.txt)|*.txt'
 if($dlg.ShowDialog() -ne 'OK'){exit 0}
 $FilePath=$dlg.FileName
}
$FilePath=(Get-Item -LiteralPath $FilePath).FullName
$summary=& $node $scriptPath --summary $FilePath
if($LASTEXITCODE -ne 0){exit 1}
$meta=$summary | ConvertFrom-Json
Write-Host "准备归档  ·  Notion 日记 $($meta.days) 天  /  Obsidian 想法 $($meta.ideas) 条"
Write-Host '仅处理你自己从 SAVE POINT 导出的文件。'
$mode='--local'
if($meta.days){
 Write-Host ($meta.dates -join '  ')
 Write-Host '1  写入 Notion 日记本和 本地想法库'
 Write-Host '2  只写入本地想法，日记留在原包中'
 Write-Host '不想配置令牌可将联动包交给 ChatGPT 归档。'
 $choice=Read-Host '输入 1 或 2，直接回车取消'
 if($choice -eq '1'){$mode='--sync'}elseif($choice -ne '2'){exit 0}
}elseif((Read-Host '输入 2 写入本地想法，直接回车取消') -ne '2'){exit 0}
try{
 if($mode -eq '--sync' -and !$env:SAVE_POINT_NOTION_TOKEN){
  $secret=Read-Host '请输入本机 Notion API 令牌（仅本次使用，不保存）' -AsSecureString
  if(!$secret.Length){exit 0}
  $env:SAVE_POINT_NOTION_TOKEN=([System.Net.NetworkCredential]::new('',$secret)).Password.Trim()
 }
 & $node $scriptPath $mode $FilePath
 $rc=$LASTEXITCODE
}finally{
 Remove-Item Env:SAVE_POINT_NOTION_TOKEN -ErrorAction SilentlyContinue
 if($secret){$secret.Dispose()}
}
if($rc){Write-Host '有未完成项，请保留原包。';exit $rc}
[void](Read-Host '处理完毕。按回车退出')
