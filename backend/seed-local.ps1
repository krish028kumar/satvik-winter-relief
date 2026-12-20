<#
.SYNOPSIS
  Idempotently seeds realistic Indian-city sample data into DynamoDB Local.
  Safe to re-run: existing IDs are never overwritten.
#>

param(
  [string]$Endpoint = "http://localhost:8000",
  [string]$Region = "ap-south-1"
)

$ErrorActionPreference = "Stop"
$DonationsTable = "satvik-donations"
$RequestsTable = "satvik-requests"
$TempDir = Join-Path $env:TEMP "satvik-seed-local"

if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
New-Item -ItemType Directory -Path $TempDir | Out-Null

function Write-JsonFile {
  param([string]$Path, [object]$Object)
  $json = $Object | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText($Path, $json, (New-Object System.Text.UTF8Encoding($false)))
}

function Put-IfMissing {
  param([string]$TableName, [hashtable]$Item, [string]$ItemPath)
  Write-JsonFile $ItemPath $Item
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $out = & aws dynamodb put-item `
      --table-name $TableName `
      --item "file://$ItemPath" `
      --condition-expression "attribute_not_exists(id)" `
      --endpoint-url $Endpoint `
      --region $Region 2>&1
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $prev
  }
  if ($code -ne 0 -and ($out | Out-String) -notmatch "ConditionalCheckFailedException") {
    throw "Failed to seed $TableName/$($Item.id.S): $out"
  }
}

try {
  $ItemPath = Join-Path $TempDir "item.json"

  $Donations = @(
    @{
      id = @{ S = "d1" }; donorName = @{ S = "Aarav Sharma" }; donorCity = @{ S = "Bengaluru" }
      donorContact = @{ S = "+91 98765 43210" }; itemType = @{ S = "Blanket" }; quantity = @{ N = "50" }
      notes = @{ S = "Wool blankets, gently used, freshly laundered" }; status = @{ S = "Delivered" }
      shelterName = @{ S = "Asha Shelter" }; volunteerName = @{ S = "Rohan Mehta" }
      createdAt = @{ S = "2026-12-10T10:00:00Z" }; updatedAt = @{ S = "2026-12-15T14:30:00Z" }
    },
    @{
      id = @{ S = "d2" }; donorName = @{ S = "Vivaan Verma" }; donorCity = @{ S = "Delhi" }
      donorContact = @{ S = "+91 91234 56789" }; itemType = @{ S = "Jacket" }; quantity = @{ N = "30" }
      notes = @{ S = "Padded winter jackets, mixed adult sizes" }; status = @{ S = "In Transit" }
      shelterName = @{ S = "Hope Foundation" }; volunteerName = @{ S = "Sneha Rao" }
      createdAt = @{ S = "2026-12-12T09:15:00Z" }; updatedAt = @{ S = "2026-12-18T11:00:00Z" }
    },
    @{
      id = @{ S = "d3" }; donorName = @{ S = "Aditya Reddy" }; donorCity = @{ S = "Hyderabad" }
      donorContact = @{ S = "+91 99887 76655" }; itemType = @{ S = "Sweater" }; quantity = @{ N = "40" }
      notes = @{ S = "Woolen sweaters for children ages 5-12" }; status = @{ S = "Available" }
      createdAt = @{ S = "2026-12-14T14:20:00Z" }; updatedAt = @{ S = "2026-12-14T14:20:00Z" }
    },
    @{
      id = @{ S = "d4" }; donorName = @{ S = "Vihaan Nair" }; donorCity = @{ S = "Chennai" }
      donorContact = @{ S = "+91 98765 12345" }; itemType = @{ S = "Winter Clothes" }; quantity = @{ N = "25" }
      notes = @{ S = "Mixed winter clothing bundles for families" }; status = @{ S = "Requested" }
      shelterName = @{ S = "Sunrise NGO" }
      createdAt = @{ S = "2026-12-15T16:45:00Z" }; updatedAt = @{ S = "2026-12-17T09:30:00Z" }
    },
    @{
      id = @{ S = "d5" }; donorName = @{ S = "Sai Patel" }; donorCity = @{ S = "Mumbai" }
      donorContact = @{ S = "+91 90123 45678" }; itemType = @{ S = "Supplies" }; quantity = @{ N = "100" }
      notes = @{ S = "Hygiene kits, woolen caps, and thermal wear" }; status = @{ S = "Available" }
      createdAt = @{ S = "2026-12-16T11:10:00Z" }; updatedAt = @{ S = "2026-12-16T11:10:00Z" }
    },
    @{
      id = @{ S = "d6" }; donorName = @{ S = "Diya Kumar" }; donorCity = @{ S = "Shimla" }
      donorContact = @{ S = "+91 91234 88776" }; itemType = @{ S = "Jacket" }; quantity = @{ N = "20" }
      notes = @{ S = "Sub-zero windproof jackets in good condition" }; status = @{ S = "Picked Up" }
      shelterName = @{ S = "Winter Care Trust" }; volunteerName = @{ S = "Karan Joshi" }
      createdAt = @{ S = "2026-12-17T13:30:00Z" }; updatedAt = @{ S = "2026-12-19T08:15:00Z" }
    },
    @{
      id = @{ S = "d7" }; donorName = @{ S = "Ishaan Singh" }; donorCity = @{ S = "Jaipur" }
      donorContact = @{ S = "+91 99887 11223" }; itemType = @{ S = "Sweater" }; quantity = @{ N = "35" }
      notes = @{ S = "Knit sweaters, all sizes, individually bagged" }; status = @{ S = "Requested" }
      shelterName = @{ S = "Umeed Night Shelter" }
      createdAt = @{ S = "2026-12-18T10:00:00Z" }; updatedAt = @{ S = "2026-12-19T12:00:00Z" }
    },
    @{
      id = @{ S = "d8" }; donorName = @{ S = "Kavya Das" }; donorCity = @{ S = "Kolkata" }
      donorContact = @{ S = "+91 98765 55443" }; itemType = @{ S = "Blanket" }; quantity = @{ N = "45" }
      notes = @{ S = "Warm fleece blankets and woolen shawls" }; status = @{ S = "Available" }
      createdAt = @{ S = "2026-12-19T06:15:00Z" }; updatedAt = @{ S = "2026-12-19T06:15:00Z" }
    }
  )

  $Requests = @(
    @{
      id = @{ S = "r1" }; shelterName = @{ S = "Asha Shelter" }; shelterCity = @{ S = "Bengaluru" }
      shelterContact = @{ S = "+91 80 2233 4455" }; itemType = @{ S = "Blanket" }; quantity = @{ N = "50" }
      urgency = @{ S = "High" }; address = @{ S = "123 MG Road, Bengaluru, Karnataka 560001" }
      status = @{ S = "Fulfilled" }; donationId = @{ S = "d1" }
      createdAt = @{ S = "2026-12-08T10:00:00Z" }; updatedAt = @{ S = "2026-12-15T14:30:00Z" }
    },
    @{
      id = @{ S = "r2" }; shelterName = @{ S = "Hope Foundation" }; shelterCity = @{ S = "Delhi" }
      shelterContact = @{ S = "+91 11 2233 4455" }; itemType = @{ S = "Jacket" }; quantity = @{ N = "30" }
      urgency = @{ S = "High" }; address = @{ S = "45 Connaught Place, New Delhi 110001" }
      status = @{ S = "Approved" }; donationId = @{ S = "d2" }
      createdAt = @{ S = "2026-12-10T09:15:00Z" }; updatedAt = @{ S = "2026-12-18T11:00:00Z" }
    },
    @{
      id = @{ S = "r3" }; shelterName = @{ S = "Sunrise NGO" }; shelterCity = @{ S = "Chennai" }
      shelterContact = @{ S = "+91 44 2233 4455" }; itemType = @{ S = "Winter Clothes" }; quantity = @{ N = "25" }
      urgency = @{ S = "Medium" }; address = @{ S = "78 T Nagar, Chennai, Tamil Nadu 600017" }
      status = @{ S = "Pending" }; donationId = @{ S = "d4" }
      createdAt = @{ S = "2026-12-14T14:20:00Z" }; updatedAt = @{ S = "2026-12-17T09:30:00Z" }
    },
    @{
      id = @{ S = "r4" }; shelterName = @{ S = "Umeed Night Shelter" }; shelterCity = @{ S = "Jaipur" }
      shelterContact = @{ S = "+91 141 2233 4455" }; itemType = @{ S = "Sweater" }; quantity = @{ N = "35" }
      urgency = @{ S = "High" }; address = @{ S = "MI Road, Jaipur, Rajasthan 302001" }
      status = @{ S = "Pending" }; donationId = @{ S = "d7" }
      createdAt = @{ S = "2026-12-18T11:00:00Z" }; updatedAt = @{ S = "2026-12-19T12:00:00Z" }
    }
  )

  foreach ($d in $Donations) { Put-IfMissing $DonationsTable $d $ItemPath }
  foreach ($r in $Requests) { Put-IfMissing $RequestsTable $r $ItemPath }
  Write-Host "Seeded DynamoDB Local ($Endpoint): 8 donations and 4 requests ensured." -ForegroundColor Green
}
finally {
  if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
}
