<#
.SYNOPSIS
  Idempotent deployment script for SATVIK Winter Relief AWS backend (ap-south-1).

.DESCRIPTION
  Creates or updates:
    - DynamoDB tables: satvik-donations, satvik-requests (on-demand, PK: id String)
    - IAM role: satvik-api-role (Lambda basic execution + scoped DynamoDB access)
    - Lambda function: satvik-api (Node.js 20.x, AWS SDK v3)
    - API Gateway HTTP API: satvik-api-gw (CORS enabled, auto-deploy $default stage)
    - Seeds 8 realistic Indian-city donations (+ 4 linked requests) safely if absent
    - Prints the live API URL
#>

$ErrorActionPreference = "Stop"

$Region = "ap-south-1"
$DonationsTable = "satvik-donations"
$RequestsTable = "satvik-requests"
$RoleName = "satvik-api-role"
$PolicyName = "satvik-dynamodb-access"
$LambdaName = "satvik-api"
$ApiName = "satvik-api-gw"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$LambdaFile = Join-Path $ScriptDir "lambda\index.mjs"
$TempDir = Join-Path $env:TEMP "satvik-deploy"

if (-not (Test-Path $LambdaFile)) {
  throw "Lambda handler not found at $LambdaFile"
}

if (Test-Path $TempDir) {
  Remove-Item -Path $TempDir -Recurse -Force
}
New-Item -ItemType Directory -Path $TempDir | Out-Null

function Write-JsonFile {
  param([string]$Path, [object]$Object)
  $json = $Object | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText($Path, $json, (New-Object System.Text.UTF8Encoding($false)))
}

function Invoke-AwsRaw {
  param([string[]]$AwsArgs)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & aws @AwsArgs 2>&1
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $prev
  }
  return @{
    Code   = $code
    Output = ($output | Out-String).Trim()
  }
}

function Invoke-Aws {
  param([string[]]$AwsArgs)
  $res = Invoke-AwsRaw $AwsArgs
  if ($res.Code -ne 0) {
    throw "AWS CLI failed ($($AwsArgs -join ' ')): $($res.Output)"
  }
  return $res.Output
}

try {
  Write-Host "1/6 Checking AWS identity..." -ForegroundColor Cyan
  $AccountId = Invoke-Aws @("sts", "get-caller-identity", "--region", $Region, "--query", "Account", "--output", "text")
  Write-Host "    Account: $AccountId | Region: $Region" -ForegroundColor DarkGray

  # ---------------------------------------------------------------
  # 2. DynamoDB Tables
  # ---------------------------------------------------------------
  Write-Host "2/6 Ensuring DynamoDB tables..." -ForegroundColor Cyan
  foreach ($TableName in @($DonationsTable, $RequestsTable)) {
    $exists = Invoke-AwsRaw @("dynamodb", "describe-table", "--table-name", $TableName, "--region", $Region)
    if ($exists.Code -ne 0) {
      Write-Host "    Creating table $TableName..."
      Invoke-Aws @(
        "dynamodb", "create-table",
        "--table-name", $TableName,
        "--attribute-definitions", "AttributeName=id,AttributeType=S",
        "--key-schema", "AttributeName=id,KeyType=HASH",
        "--billing-mode", "PAY_PER_REQUEST",
        "--region", $Region
      ) | Out-Null
      Invoke-Aws @("dynamodb", "wait", "table-exists", "--table-name", $TableName, "--region", $Region) | Out-Null
    } else {
      Write-Host "    Table $TableName already exists." -ForegroundColor DarkGray
    }
  }

  # ---------------------------------------------------------------
  # 3. IAM Role for Lambda
  # ---------------------------------------------------------------
  Write-Host "3/6 Ensuring IAM role $RoleName..." -ForegroundColor Cyan
  $RoleCreated = $false
  $RoleCheck = Invoke-AwsRaw @("iam", "get-role", "--role-name", $RoleName, "--query", "Role.Arn", "--output", "text")
  if ($RoleCheck.Code -ne 0) {
    Write-Host "    Creating IAM role $RoleName..."
    $TrustPolicyPath = Join-Path $TempDir "trust-policy.json"
    Write-JsonFile $TrustPolicyPath @{
      Version = "2012-10-17"
      Statement = @(
        @{
          Effect = "Allow"
          Principal = @{ Service = "lambda.amazonaws.com" }
          Action = "sts:AssumeRole"
        }
      )
    }
    $RoleArn = Invoke-Aws @(
      "iam", "create-role",
      "--role-name", $RoleName,
      "--assume-role-policy-document", "file://$TrustPolicyPath",
      "--query", "Role.Arn",
      "--output", "text"
    )
    $RoleCreated = $true
  } else {
    $RoleArn = $RoleCheck.Output
    Write-Host "    IAM role $RoleName already exists." -ForegroundColor DarkGray
  }

  Invoke-Aws @(
    "iam", "attach-role-policy",
    "--role-name", $RoleName,
    "--policy-arn", "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
  ) | Out-Null

  $DbPolicyPath = Join-Path $TempDir "dynamodb-policy.json"
  Write-JsonFile $DbPolicyPath @{
    Version = "2012-10-17"
    Statement = @(
      @{
        Effect = "Allow"
        Action = @(
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Scan",
          "dynamodb:Query"
        )
        Resource = @(
          "arn:aws:dynamodb:${Region}:${AccountId}:table/${DonationsTable}",
          "arn:aws:dynamodb:${Region}:${AccountId}:table/${RequestsTable}"
        )
      }
    )
  }
  Invoke-Aws @(
    "iam", "put-role-policy",
    "--role-name", $RoleName,
    "--policy-name", $PolicyName,
    "--policy-document", "file://$DbPolicyPath"
  ) | Out-Null

  if ($RoleCreated) {
    Write-Host "    Waiting for IAM role propagation..." -ForegroundColor DarkGray
    Start-Sleep -Seconds 10
  }

  # ---------------------------------------------------------------
  # 4. Lambda Function
  # ---------------------------------------------------------------
  Write-Host "4/6 Packaging & deploying Lambda $LambdaName..." -ForegroundColor Cyan
  $ZipPath = Join-Path $TempDir "lambda.zip"
  Compress-Archive -Path $LambdaFile -DestinationPath $ZipPath -Force

  $EnvPath = Join-Path $TempDir "env.json"
  Write-JsonFile $EnvPath @{
    Variables = @{
      DONATIONS_TABLE = $DonationsTable
      REQUESTS_TABLE  = $RequestsTable
    }
  }

  $LambdaCheck = Invoke-AwsRaw @("lambda", "get-function", "--function-name", $LambdaName, "--region", $Region)
  if ($LambdaCheck.Code -ne 0) {
    Write-Host "    Creating Lambda function $LambdaName..."
    $Created = $false
    for ($i = 1; $i -le 4; $i++) {
      $createRes = Invoke-AwsRaw @(
        "lambda", "create-function",
        "--function-name", $LambdaName,
        "--runtime", "nodejs20.x",
        "--role", $RoleArn,
        "--handler", "index.handler",
        "--zip-file", "fileb://$ZipPath",
        "--timeout", "15",
        "--memory-size", "256",
        "--environment", "file://$EnvPath",
        "--region", $Region
      )
      if ($createRes.Code -eq 0) {
        $Created = $true
        break
      }
      if ($i -lt 4 -and $createRes.Output -match "cannot be assumed") {
        Write-Host "    IAM still propagating, retrying in 5s..." -ForegroundColor DarkGray
        Start-Sleep -Seconds 5
      } else {
        throw "Failed to create Lambda function: $($createRes.Output)"
      }
    }
    if (-not $Created) {
      throw "Failed to create Lambda function after retries."
    }
    Invoke-Aws @("lambda", "wait", "function-active-v2", "--function-name", $LambdaName, "--region", $Region) | Out-Null
  } else {
    Write-Host "    Updating Lambda function $LambdaName..."
    Invoke-Aws @(
      "lambda", "update-function-code",
      "--function-name", $LambdaName,
      "--zip-file", "fileb://$ZipPath",
      "--region", $Region
    ) | Out-Null
    Invoke-Aws @("lambda", "wait", "function-updated-v2", "--function-name", $LambdaName, "--region", $Region) | Out-Null
    Invoke-Aws @(
      "lambda", "update-function-configuration",
      "--function-name", $LambdaName,
      "--runtime", "nodejs20.x",
      "--handler", "index.handler",
      "--timeout", "15",
      "--memory-size", "256",
      "--environment", "file://$EnvPath",
      "--region", $Region
    ) | Out-Null
    Invoke-Aws @("lambda", "wait", "function-updated-v2", "--function-name", $LambdaName, "--region", $Region) | Out-Null
  }

  $LambdaArn = Invoke-Aws @("lambda", "get-function", "--function-name", $LambdaName, "--region", $Region, "--query", "Configuration.FunctionArn", "--output", "text")

  # ---------------------------------------------------------------
  # 5. API Gateway HTTP API
  # ---------------------------------------------------------------
  Write-Host "5/6 Ensuring API Gateway HTTP API $ApiName..." -ForegroundColor Cyan
  $CorsPath = Join-Path $TempDir "cors.json"
  Write-JsonFile $CorsPath @{
    AllowOrigins = @("*")
    AllowMethods = @("GET", "POST", "PATCH", "OPTIONS")
    AllowHeaders = @("Content-Type", "Authorization")
    MaxAge       = 86400
  }

  $ExistingApiId = Invoke-Aws @(
    "apigatewayv2", "get-apis",
    "--region", $Region,
    "--query", "Items[?Name=='$ApiName'].ApiId | [0]",
    "--output", "text"
  )

  if ([string]::IsNullOrWhiteSpace($ExistingApiId) -or $ExistingApiId -eq "None") {
    Write-Host "    Creating HTTP API $ApiName..."
    $ApiId = Invoke-Aws @(
      "apigatewayv2", "create-api",
      "--name", $ApiName,
      "--protocol-type", "HTTP",
      "--cors-configuration", "file://$CorsPath",
      "--region", $Region,
      "--query", "ApiId",
      "--output", "text"
    )
  } else {
    $ApiId = $ExistingApiId
    Write-Host "    HTTP API $ApiName already exists ($ApiId). Updating CORS..." -ForegroundColor DarkGray
    Invoke-Aws @(
      "apigatewayv2", "update-api",
      "--api-id", $ApiId,
      "--cors-configuration", "file://$CorsPath",
      "--region", $Region
    ) | Out-Null
  }

  $IntegrationId = Invoke-Aws @(
    "apigatewayv2", "get-integrations",
    "--api-id", $ApiId,
    "--region", $Region,
    "--query", "Items[?IntegrationUri=='$LambdaArn'].IntegrationId | [0]",
    "--output", "text"
  )

  if ([string]::IsNullOrWhiteSpace($IntegrationId) -or $IntegrationId -eq "None") {
    $IntegrationId = Invoke-Aws @(
      "apigatewayv2", "create-integration",
      "--api-id", $ApiId,
      "--integration-type", "AWS_PROXY",
      "--integration-uri", $LambdaArn,
      "--payload-format-version", "2.0",
      "--region", $Region,
      "--query", "IntegrationId",
      "--output", "text"
    )
  }

  $Target = "integrations/$IntegrationId"
  $RouteKeys = @(
    "GET /donations",
    "POST /donations",
    "GET /requests",
    "POST /requests",
    "PATCH /donations/{id}/status",
    "PATCH /requests/{id}/status",
    "GET /stats",
    "OPTIONS /{proxy+}"
  )

  $ExistingRoutesJson = Invoke-Aws @("apigatewayv2", "get-routes", "--api-id", $ApiId, "--region", $Region, "--query", "Items[].RouteKey", "--output", "json")
  $ExistingRoutes = @($ExistingRoutesJson | ConvertFrom-Json)

  foreach ($RouteKey in $RouteKeys) {
    if ($ExistingRoutes -notcontains $RouteKey) {
      Write-Host "    Adding route: $RouteKey"
      Invoke-Aws @(
        "apigatewayv2", "create-route",
        "--api-id", $ApiId,
        "--route-key", $RouteKey,
        "--target", $Target,
        "--region", $Region
      ) | Out-Null
    }
  }

  $StageCheck = Invoke-AwsRaw @("apigatewayv2", "get-stage", "--api-id", $ApiId, "--stage-name", '$default', "--region", $Region)
  if ($StageCheck.Code -ne 0) {
    Invoke-Aws @(
      "apigatewayv2", "create-stage",
      "--api-id", $ApiId,
      "--stage-name", '$default',
      "--auto-deploy",
      "--region", $Region
    ) | Out-Null
  }

  $SourceArn = "arn:aws:execute-api:${Region}:${AccountId}:${ApiId}/*/*"
  $PermRes = Invoke-AwsRaw @(
    "lambda", "add-permission",
    "--function-name", $LambdaName,
    "--statement-id", "satvik-apigw-invoke",
    "--action", "lambda:InvokeFunction",
    "--principal", "apigateway.amazonaws.com",
    "--source-arn", $SourceArn,
    "--region", $Region
  )
  if ($PermRes.Code -ne 0 -and $PermRes.Output -notmatch "ResourceConflictException") {
    throw "Failed to add Lambda invoke permission: $($PermRes.Output)"
  }

  $ApiUrl = Invoke-Aws @(
    "apigatewayv2", "get-api",
    "--api-id", $ApiId,
    "--region", $Region,
    "--query", "ApiEndpoint",
    "--output", "text"
  )

  # ---------------------------------------------------------------
  # 6. Seed Sample Indian-City Data (only if absent)
  # ---------------------------------------------------------------
  Write-Host "6/6 Seeding sample data (skipping existing IDs)..." -ForegroundColor Cyan

  $SeedDonations = @(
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

  $SeedRequests = @(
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

  $ItemPath = Join-Path $TempDir "seed-item.json"
  foreach ($d in $SeedDonations) {
    Write-JsonFile $ItemPath $d
    $seedRes = Invoke-AwsRaw @(
      "dynamodb", "put-item",
      "--table-name", $DonationsTable,
      "--item", "file://$ItemPath",
      "--condition-expression", "attribute_not_exists(id)",
      "--region", $Region
    )
    if ($seedRes.Code -ne 0 -and $seedRes.Output -notmatch "ConditionalCheckFailedException") {
      throw "Seed donation failed: $($seedRes.Output)"
    }
  }
  foreach ($r in $SeedRequests) {
    Write-JsonFile $ItemPath $r
    $seedRes = Invoke-AwsRaw @(
      "dynamodb", "put-item",
      "--table-name", $RequestsTable,
      "--item", "file://$ItemPath",
      "--condition-expression", "attribute_not_exists(id)",
      "--region", $Region
    )
    if ($seedRes.Code -ne 0 -and $seedRes.Output -notmatch "ConditionalCheckFailedException") {
      throw "Seed request failed: $($seedRes.Output)"
    }
  }

  Write-Host ""
  Write-Host "=====================================================" -ForegroundColor Green
  Write-Host "SATVIK Backend Deployed Successfully!" -ForegroundColor Green
  Write-Host "Region:         $Region"
  Write-Host "DynamoDB:       $DonationsTable, $RequestsTable"
  Write-Host "IAM Role:       $RoleName"
  Write-Host "Lambda:         $LambdaName"
  Write-Host "API Gateway ID: $ApiId"
  Write-Host "API URL:        $ApiUrl" -ForegroundColor Yellow
  Write-Host "=====================================================" -ForegroundColor Green
}
finally {
  if (Test-Path $TempDir) {
    Remove-Item -Path $TempDir -Recurse -Force
  }
}
