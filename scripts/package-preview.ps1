[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$RuntimeDirectory,
  [Parameter(Mandatory=$true)][string]$Output,
  [switch]$WorkingCopy
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$runtime = (Resolve-Path -LiteralPath $RuntimeDirectory).Path
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$folder = [IO.Path]::GetDirectoryName($target)
if ([IO.Path]::GetExtension($target) -ne '.zip' -or !(Test-Path -LiteralPath $folder -PathType Container)) {
  throw 'Choose a new .zip file in an existing output directory.'
}
if (Test-Path -LiteralPath $target) {throw 'The archive already exists. Choose a new filename.'}

# Pin the local Windows runtime and corresponding upstream notices. No installer,
# user profile, dependency download, environment file or Git metadata is copied.
$node = Join-Path $runtime 'node_modules\node-win-x64\bin\node.exe'
$license = Join-Path $runtime 'node-v24.24.0-LICENSE.txt'
if ((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash -ne '48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E') {
  throw 'Unexpected node.exe. Review the build and license before changing the pinned runtime.'
}
if ((Get-FileHash -LiteralPath $license -Algorithm SHA256).Hash -ne '0D3371E921EA91519C5FB046F169EB2FB3AC3A9CEE53D06A7E87604425DC491B') {
  throw 'Check node-v24.24.0-LICENSE.txt against https://raw.githubusercontent.com/nodejs/node/v24.24.0/LICENSE'
}

# Explicit file list. Do not copy entire projects, dependency trees, data, tests
# or unrelated files which might appear next to an application module.
$groups = [ordered]@{
  'scripts' = 'preview.mjs preview-data.mjs preview-suppliers.mjs preview-client.js preview-controls.js preview.css preview.cmd'
  'docs' = 'preview.md'
  'drizzle' = '0000_new_sharon_ventura.sql 0001_lush_obadiah_stane.sql 0002_tired_marvel_apes.sql 0003_supplier_snapshots.sql 0004_staff.sql 0005_supplier_status.sql 0006_staff_invitations.sql'
  'server' = 'bridge-crypto.mjs domain.mjs http.mjs launch.mjs legacy.mjs legacy-import.mjs payroll.mjs pricing-history.mjs procurement.mjs sales.mjs workspace.mjs'
  'server/portal' = 'customer-identifiers.mjs customer-orders.mjs customer-store.mjs customer.mjs storage.mjs'
  'server/self-host' = 'access.mjs auth.mjs bridge.mjs database.mjs index.mjs invitations.mjs login-page.mjs staff.mjs'
  'server/suppliers' = 'catalog.mjs liberti-html.mjs query.mjs smart48-html.mjs smart48-session.mjs smart48-status.mjs snapshots.mjs'
  'public/fonts' = 'inter-cyrillic.woff2 inter-latin-ext.woff2 inter-latin.woff2 inter-OFL.txt pt-root-medium.woff pt-root-regular.woff pt-root-bold.woff pt-root-OFL.txt'
  'public/remobile' = @"
desk.css device-picker.css fault-suggestions.js finance-layout.css form-exit.js intake-print.js intake-work.js order-footer.css overview.js payroll-layout.css
roboto-cyrillic.woff2 roboto-latin-ext.woff2 roboto-latin.woff2 roboto-OFL.txt
service-components.js service-devices.js service-lookup.js service-quote.js service-samsung-codes.js service-tariffs-data.js service-tariffs.js
stock-picker.css stock-picker.js tools-layout.css trade-layout.css work-offers.js work-offers.css work-materials.js work-picker.css work-picker.js
adaptive-search.js advertising-sources.json app.js catalog-file.js choices.js device-catalog.js device-fields.js device-model.js
device-suggestions.js device-types.js forms.js index.html intake-validation.js intake.js issue.css issue.js
launch.js legacy-ui.js linked-stock.js logo.svg management.css mobile-orders.css mobile-orders.js order-card.js
order-suggest.js order-suggest.css order-columns.js order-columns.css report-links.js report-links.css
reference.css reference-drawers.css reference-stock.css
order-filter.js order-presets.js order-return.js order-sample.css orders-desk.css orders-list.js panels.css payroll.js pricing.js
print-values.js intake-lists.css print.css print.js procurement-ui.js purchases-ui.js repair-flow.js repair-quotes.js report-data.js
reports.js sale-refund.js sale-suggest.js sale-suggest.css sales-ui.js sections.css shared.js smart48-status.js stability.css staff.css staff.js
finance-history.js finance-reversal.js finance-history.css part-comparison.js part-comparison.css
model-codes.js model-codes.apple.js model-codes.android.json model-codes.pixel.js
portal-staff.js portal-staff.css styles.css supplier-ui.js table-labels.js transfer-data.js transfer.css transfer.js ui-utils.js views.js workspace-layout.js workspace.css
"@
}
$sourcePaths = foreach ($group in $groups.Keys) {
  foreach ($name in $groups[$group] -split '\s+') {"$group/$name"}
}
# Validate the list against the actual entry point before creating any files.
# Reject missing dependencies rather than silently packaging an incomplete UI.
$index = [IO.File]::ReadAllText((Join-Path $root 'public/remobile/index.html'))
foreach ($link in [regex]::Matches($index, '(?:src|href)=["''](/(?:remobile|fonts)/[^"''?#]+)')) {
  $asset = 'public' + $link.Groups[1].Value
  if ($sourcePaths -cnotcontains $asset) {throw "Missing preview asset: $asset"}
}
$commit = git -C $root rev-parse --verify HEAD
if ($LASTEXITCODE -ne 0) {throw 'Cannot determine Git revision.'}
if (!$WorkingCopy) {
  $dirty = git -C $root status --porcelain=v1 --untracked-files=all -- $sourcePaths
  if ($LASTEXITCODE -ne 0 -or $dirty) {throw 'Commit the preview sources first. Use -WorkingCopy for an isolated development test only.'}
  $tracked = git -C $root ls-files -- $sourcePaths
  if ($LASTEXITCODE -ne 0 -or $tracked.Count -ne $sourcePaths.Count) {throw 'All preview sources must be tracked in Git.'}
}
$entries = [ordered]@{'runtime/node.exe'=$node; 'runtime/LICENSE'=$license}
foreach ($source in $sourcePaths) {
  $name = switch ($source) {
    'scripts/preview.cmd' {'Start-Remobile-Preview.cmd'}
    'docs/preview.md' {'README.md'}
    default {$source}
  }
  $file = Get-Item -LiteralPath (Join-Path $root $source)
  if ($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw "Not a regular preview file: $source"
  }
  $entries.Add($name,$file.FullName)
}
$temporary = Join-Path $folder ('.preview-' + [guid]::NewGuid().ToString('N') + '.partial')
$archive = [IO.Compression.ZipFile]::Open($temporary,[IO.Compression.ZipArchiveMode]::Create)
$hashes = [Collections.Generic.List[string]]::new()
function Add-PreviewTextEntry([string]$Name,[string]$Text) {
  $entry = $archive.CreateEntry($Name)
  $stream = $entry.Open()
  try {
    $data = [Text.Encoding]::UTF8.GetBytes($Text)
    $stream.Write($data,0,$data.Length)
    $algorithm = [Security.Cryptography.SHA256]::Create()
    try {$digest = [BitConverter]::ToString($algorithm.ComputeHash($data)).Replace('-','')}
    finally {$algorithm.Dispose()}
    $hashes.Add("$digest  $Name")
  } finally {$stream.Dispose()}
}
try {
  try {
    foreach ($name in $entries.Keys) {
      $source = $entries[$name]
      $hash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
      $hashes.Add("$hash  $name")
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$source,$name,[IO.Compression.CompressionLevel]::Fastest)
    }
    $label = if ($WorkingCopy) {'working copy'} else {'committed sources'}
    Add-PreviewTextEntry 'package.json' '{"private":true,"type":"module"}'
    Add-PreviewTextEntry 'VERSION.txt' "Remobile Preview ($label) $commit`r`nNode.js v24.24.0 win-x64`r`n"
    Add-PreviewTextEntry 'SHA256SUMS.txt' (($hashes -join "`r`n")+"`r`n")
  } finally {$archive.Dispose()}
  [IO.File]::Move($temporary,$target)
} finally {
  if (Test-Path -LiteralPath $temporary -PathType Leaf) {Remove-Item -LiteralPath $temporary}
}
Get-FileHash -LiteralPath $target -Algorithm SHA256
