# Fills a demo account with example applications, so every page has something to show.
# All companies are made up. Dates count back from today, so the demo never gets old.
#
#   powershell -ExecutionPolicy Bypass -File .\tools\seed-demo.ps1
#
# The API must be running (.\start.ps1). The script asks for a password; it is not saved anywhere.
# It creates the account, or signs in when it already exists, and stops when that account has applications.

param(
    [string]$Email = 'demo@example.com',
    [SecureString]$Password,
    # One more application with an offer, so the Offers page has two to compare.
    [switch]$SecondOffer,
    [string]$Api = 'http://localhost:5261/api'
)

$ErrorActionPreference = 'Stop'
if (-not $Password) { $Password = Read-Host "Password for $Email (8 or more characters, with A-Z, a-z and 0-9)" -AsSecureString }
$plainPassword = (New-Object System.Management.Automation.PSCredential('demo', $Password)).GetNetworkCredential().Password
$headers = @{}

function Invoke-Api([string]$Method, [string]$Path, $Body) {
    $request = @{ Method = $Method; Uri = "$Api$Path"; Headers = $headers; ContentType = 'application/json' }
    if ($null -ne $Body) { $request.Body = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json)) }
    Invoke-RestMethod @request
}

# Today in Bangladesh, plus or minus some days.
$today = [DateTime]::UtcNow.AddHours(6).Date
function Get-Day([int]$Offset) { $today.AddDays($Offset).ToString('yyyy-MM-dd') }

function Add-Application([hashtable]$Fields) { Invoke-Api POST '/applications' $Fields }
function Move-Application($Application, [string]$Status, [int]$Offset) {
    $null = Invoke-Api POST "/applications/$($Application.id)/status" @{ status = $Status; occurredOn = (Get-Day $Offset) }
}
function Add-FollowUp($Application, [string]$Title, [int]$Offset) {
    $null = Invoke-Api POST "/applications/$($Application.id)/follow-ups" @{ title = $Title; dueOn = (Get-Day $Offset) }
}

try {
    $session = Invoke-Api POST '/auth/signup' @{ fullName = 'Demo User'; email = $Email; password = $plainPassword }
}
catch {
    # The account is probably there already. A wrong password stops the script here.
    $session = Invoke-Api POST '/auth/login' @{ email = $Email; password = $plainPassword }
}
$headers.Authorization = "Bearer $($session.token)"
if ((Invoke-Api GET '/applications').total -gt 0) { throw "$Email already has applications. Nothing was changed." }

$cv = Invoke-Api POST '/cv-versions' @{ name = 'Backend CV' }
$fullStackCv = Invoke-Api POST '/cv-versions' @{ name = 'Full-stack CV' }

$null = Add-Application @{ company = 'Mohona Digital'; role = 'Full-stack Developer'; source = 'LinkedIn'; status = 'Saved'; deadlineOn = (Get-Day 3); location = 'Dhaka'; jobType = 'FullTime'; workModel = 'Hybrid'; cvVersionId = $fullStackCv.id; salaryMin = 40000; salaryMax = 55000 }

$b = Add-Application @{ company = 'Brightloom'; role = 'Associate Software Engineer'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -2); location = 'Dhaka'; jobType = 'FullTime'; workModel = 'Remote'; cvVersionId = $cv.id }
Add-FollowUp $b 'Follow up with Brightloom' 5

$c = Add-Application @{ company = 'Kagoj Works'; role = 'Junior .NET Developer'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -8); location = 'Dhaka'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $cv.id; notes = 'Take-home task: a small REST API.' }
Move-Application $c 'Assessment' -5
Add-FollowUp $c 'Follow up with Kagoj Works' -1

$d = Add-Application @{ company = 'Northpier Labs'; role = 'Backend Developer'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -15); jobType = 'FullTime'; workModel = 'Remote'; cvVersionId = $cv.id; recruiterName = 'Demo Recruiter'; recruiterEmail = 'recruiter@example.com' }
Move-Application $d 'Interview' -7
$startsAt = $today.AddHours(15.5 - 6).ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
$null = Invoke-Api POST "/applications/$($d.id)/interviews" @{ round = 'Technical'; startsAtUtc = $startsAt; durationMinutes = 60; mode = 'Online'; meetingUrl = 'https://example.com/meeting'; prepNotes = 'Read the job post again. Prepare to explain one project.'; likelyQuestions = "How do you find a slow query?`nWhat is dependency injection for?" }
$startsAt = $today.AddDays(2).AddHours(11 - 6).ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
$null = Invoke-Api POST "/applications/$($d.id)/interviews" @{ round = 'HiringManager'; startsAtUtc = $startsAt; durationMinutes = 45; mode = 'Online'; meetingUrl = 'https://example.com/meeting'; prepNotes = 'Prepare questions about the team.'; likelyQuestions = "Why this company?`nWhat do you want to learn next?" }

$e = Add-Application @{ company = 'Tidewell'; role = 'Software Engineer'; source = 'Referral'; status = 'Applied'; appliedOn = (Get-Day -22); location = 'Chattogram'; jobType = 'FullTime'; workModel = 'Hybrid'; cvVersionId = $fullStackCv.id }
Move-Application $e 'Interview' -16
Move-Application $e 'Offer' -9
$null = Invoke-Api PUT "/applications/$($e.id)/offer" @{ monthlySalary = 65000; currency = 'BDT'; yearlyBonus = 130000; startsOn = (Get-Day 30); decideBy = (Get-Day 7); hasPaidLeave = $true; hasLunch = $true; pros = 'Friendly team'; cons = 'Long commute' }
Add-FollowUp $e 'Ask about the joining date' 0

$f = Add-Application @{ company = 'Ruposhi Tech'; role = '.NET Developer'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -21); jobType = 'Contract'; workModel = 'Onsite'; cvVersionId = $cv.id }
Move-Application $f 'Rejected' -13

$g = Add-Application @{ company = 'Lanternway'; role = 'Backend Engineer'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -23); jobType = 'FullTime'; workModel = 'Remote'; cvVersionId = $cv.id }
Move-Application $g 'Interview' -17
Move-Application $g 'Rejected' -11

$h = Add-Application @{ company = 'Oakmere'; role = 'Support Engineer'; source = 'Other'; status = 'Saved' }
Move-Application $h 'Withdrawn' -3

if ($SecondOffer) {
    $i = Add-Application @{ company = 'Fernbridge'; role = 'Software Engineer'; source = 'CompanyWebsite'; status = 'Applied'; appliedOn = (Get-Day -25); location = 'Dhaka'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $cv.id }
    Move-Application $i 'Interview' -18
    Move-Application $i 'Offer' -6
    $null = Invoke-Api PUT "/applications/$($i.id)/offer" @{ monthlySalary = 60000; currency = 'BDT'; yearlyBonus = 120000; startsOn = (Get-Day 20); decideBy = (Get-Day 10); hasPaidLeave = $true; hasProvidentFund = $true; hasTransport = $true; pros = 'Close to home'; cons = 'Older tools' }
}

$null = Invoke-Api POST '/star-stories' @{ title = 'Example: fixed a slow page'; situation = 'A list page was slow.'; task = 'Find out why and make it faster.'; action = 'Looked at the queries and loaded only what the page shows.'; result = 'The page opened without a wait.' }

Write-Host "Done. Sign in at http://localhost:5273 as $Email." -ForegroundColor Green
