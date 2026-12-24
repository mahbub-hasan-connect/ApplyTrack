# Fills a demo account with example applications, so every page has something to show.
# All companies are made up. Dates count back from today, so the demo never gets old.
#
#   powershell -ExecutionPolicy Bypass -File .\tools\seed-demo.ps1
#
# The API must be running (.\start.ps1). The script asks for a password; it is not saved anywhere.
# It creates the account, or signs in when it already exists. It never changes what the account already has:
# without -MoreSamples it stops when there are applications.

param(
    [string]$Email = 'demo@example.com',
    [SecureString]$Password,
    # One more application with an offer, so the Offers page has two to compare.
    [switch]$SecondOffer,
    # 18 more applications: every status, area of work, offer answer and kind of interview.
    # Can be added to an account that already has the first set.
    [switch]$MoreSamples,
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
function Get-Time([int]$Offset, [double]$Hour) { $today.AddDays($Offset).AddHours($Hour - 6).ToString("yyyy-MM-dd'T'HH:mm:ss'Z'") }
function Add-Interview($Application, [hashtable]$Fields) { Invoke-Api POST "/applications/$($Application.id)/interviews" $Fields }
function Set-InterviewStatus($Interview, [string]$Status, [string]$Result) {
    $null = Invoke-Api POST "/interviews/$($Interview.id)/status" @{ status = $Status; resultNotes = $Result }
}
function Set-Offer($Application, [hashtable]$Fields, [string]$Answer) {
    $null = Invoke-Api PUT "/applications/$($Application.id)/offer" $Fields
    if ($Answer) { $null = Invoke-Api POST "/applications/$($Application.id)/offer/answer" @{ answer = $Answer } }
}

function Add-FirstSet {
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
}

function Add-MoreSamples {
    $salesCv = Invoke-Api POST '/cv-versions' @{ name = 'Sales CV'; note = 'For business development and marketing.' }
    $officeCv = Invoke-Api POST '/cv-versions' @{ name = 'HR and Admin CV' }
    $oldCv = Invoke-Api POST '/cv-versions' @{ name = 'Old CV 2025'; note = 'Not used any more.' }

    # Saved: closing tomorrow, already closed, and no date at all.
    $null = Add-Application @{ company = 'Shapla Retail'; role = 'HR Intern'; roleArea = 'HumanResources'; source = 'Bdjobs'; status = 'Saved'; deadlineOn = (Get-Day 1); location = 'Banani, Dhaka'; jobType = 'Internship'; workModel = 'Onsite'; cvVersionId = $officeCv.id; salaryMin = 10000; salaryMax = 12000; jobUrl = 'https://example.com/jobs/hr-intern'; notes = 'Ask a friend to check the CV first.' }
    $null = Add-Application @{ company = 'Papermoon Media'; role = 'Content Writer'; roleArea = 'Marketing'; source = 'Facebook'; status = 'Saved'; deadlineOn = (Get-Day -2); jobType = 'Contract'; workModel = 'Remote'; notes = 'The deadline has passed. Ask if they still take applications.' }
    $null = Add-Application @{ company = 'নকশিকাঁথা ফাউন্ডেশন'; role = 'প্রোগ্রাম অফিসার'; roleArea = 'Other'; source = 'Other'; status = 'Saved'; location = 'রাজশাহী'; notes = 'বাংলা লেখা ঠিকমতো দেখা যায় কি না, তার উদাহরণ।' }

    # Applied: yesterday, a week ago, and long ago with no answer.
    $a = Add-Application @{ company = 'Meghla Foods'; role = 'Business Development Executive'; roleArea = 'BusinessSales'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -1); deadlineOn = (Get-Day 12); location = 'Gulshan, Dhaka'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $salesCv.id; salaryMin = 25000; salaryMax = 35000 }
    Add-FollowUp $a 'Call Meghla Foods' 6
    $null = Add-Application @{ company = 'Cloudberry Systems'; role = 'Data Analyst'; roleArea = 'AiData'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -7); jobType = 'FullTime'; workModel = 'Remote'; salaryMin = 700; salaryMax = 900; currency = 'USD' }
    $b = Add-Application @{ company = 'Bluekite Travels'; role = 'Customer Support (Evening)'; roleArea = 'Operations'; source = 'Email'; status = 'Applied'; appliedOn = (Get-Day -36); location = 'Uttara, Dhaka'; jobType = 'PartTime'; workModel = 'Onsite'; recruiterName = 'Demo Contact'; recruiterEmail = 'jobs@example.com'; recruiterPhone = '+880 1000-000000' }
    Add-FollowUp $b 'Ask Bluekite Travels for an answer' -4

    # Assessment: due today, and handed in.
    $c = Add-Application @{ company = 'Pixel Mango'; role = 'UI Designer'; roleArea = 'Design'; source = 'CompanyWebsite'; status = 'Applied'; appliedOn = (Get-Day -10); location = 'Dhanmondi, Dhaka'; jobType = 'FullTime'; workModel = 'Hybrid'; notes = 'Design task: one checkout page.' }
    Move-Application $c 'Assessment' -3
    Add-FollowUp $c 'Send the design task' 0
    $d = Add-Application @{ company = 'Harbour Ledger'; role = 'Junior Accountant'; roleArea = 'Finance'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -18); location = 'Chattogram'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $officeCv.id; salaryMin = 22000; salaryMax = 28000 }
    Move-Application $d 'Assessment' -12
    $done = Invoke-Api POST "/applications/$($d.id)/follow-ups" @{ title = 'Hand in the Excel test'; dueOn = (Get-Day -9) }
    $null = Invoke-Api POST "/follow-ups/$($done.id)/done" $null

    # Interview: every round, way to meet and state.
    $e = Add-Application @{ company = 'Greenfield Agro'; role = 'Business Development Executive'; roleArea = 'BusinessSales'; source = 'Referral'; status = 'Applied'; appliedOn = (Get-Day -20); location = 'Tejgaon, Dhaka'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $salesCv.id; salaryMin = 30000; salaryMax = 40000 }
    Move-Application $e 'Interview' -11
    $i = Add-Interview $e @{ round = 'HrScreen'; startsAtUtc = (Get-Time -8 11); durationMinutes = 20; mode = 'Phone' }
    Set-InterviewStatus $i 'Completed' 'Went well. They asked about sales targets.'
    $null = Add-Interview $e @{ round = 'HiringManager'; startsAtUtc = (Get-Time 1 14.5); durationMinutes = 45; mode = 'Onsite'; location = 'Head office, Tejgaon, Dhaka'; prepNotes = 'Take two printed CVs.'; likelyQuestions = "How do you find a new client?`nTell us about a target you reached." }
    $f = Add-Application @{ company = 'Orbit Analytics'; role = 'Machine Learning Engineer'; roleArea = 'AiData'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -30); jobType = 'FullTime'; workModel = 'Remote'; salaryMin = 80000; salaryMax = 120000 }
    Move-Application $f 'Assessment' -24
    Move-Application $f 'Interview' -17
    $i = Add-Interview $f @{ round = 'SystemDesign'; startsAtUtc = (Get-Time -10 16); durationMinutes = 90; mode = 'Online'; meetingUrl = 'https://example.com/meeting' }
    Set-InterviewStatus $i 'Completed' 'Hard, but fine. Read more about caching.'
    $null = Add-Interview $f @{ round = 'Final'; startsAtUtc = (Get-Time 5 17); durationMinutes = 60; mode = 'Online'; meetingUrl = 'https://example.com/meeting' }
    $g = Add-Application @{ company = 'Safe Harbor IT'; role = 'Network Support Intern'; roleArea = 'ItSecurity'; source = 'Facebook'; status = 'Applied'; appliedOn = (Get-Day -14); location = 'Sylhet'; jobType = 'Internship'; workModel = 'Onsite' }
    Move-Application $g 'Interview' -6
    $i = Add-Interview $g @{ round = 'Other'; startsAtUtc = (Get-Time 3 10); durationMinutes = 30; mode = 'Phone' }
    Set-InterviewStatus $i 'Cancelled' 'They will send a new time.'
    # Over, but not marked yet.
    $null = Add-Interview $g @{ round = 'Technical'; startsAtUtc = (Get-Time -1 12); durationMinutes = 60; mode = 'Onsite'; location = 'Zindabazar, Sylhet' }

    # Offer: waiting, accepted and declined.
    $h = Add-Application @{ company = 'Kingfisher Apps'; role = 'Product Data Analyst'; roleArea = 'AiData'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -34); jobType = 'Contract'; workModel = 'Remote'; salaryMin = 800; salaryMax = 1000; currency = 'USD' }
    Move-Application $h 'Interview' -25
    Move-Application $h 'Offer' -4
    Set-Offer $h @{ monthlySalary = 950; currency = 'USD'; yearlyBonus = 0; startsOn = (Get-Day 21); decideBy = (Get-Day 1); hasFlexibleHours = $true; hasTrainingBudget = $true; pros = 'Good pay, work from home'; cons = 'Contract for one year' }
    $j = Add-Application @{ company = 'Lotus Garments'; role = 'HR Executive'; roleArea = 'HumanResources'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -48); location = 'Gazipur'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $officeCv.id; salaryMin = 28000; salaryMax = 35000 }
    Move-Application $j 'Interview' -39
    Move-Application $j 'Offer' -28
    Set-Offer $j @{ monthlySalary = 34000; currency = 'BDT'; yearlyBonus = 68000; startsOn = (Get-Day 8); decideBy = (Get-Day -20); hasProvidentFund = $true; hasTransport = $true; hasLunch = $true; hasHealthInsurance = $true; pros = 'Transport from home'; cons = 'Six days a week' } 'Accepted'
    $k = Add-Application @{ company = 'Quickcart'; role = 'Marketing Executive'; roleArea = 'Marketing'; source = 'CompanyWebsite'; status = 'Applied'; appliedOn = (Get-Day -52); location = 'Mirpur, Dhaka'; jobType = 'FullTime'; workModel = 'Hybrid'; cvVersionId = $salesCv.id }
    Move-Application $k 'Interview' -45
    Move-Application $k 'Offer' -35
    Set-Offer $k @{ monthlySalary = 22000; currency = 'BDT'; yearlyBonus = 22000; decideBy = (Get-Day -30); cons = 'Low pay' } 'Declined'

    # Rejected: straight away, after a test, and after the interviews.
    $l = Add-Application @{ company = 'Summit Tiles'; role = 'Sales Officer'; roleArea = 'BusinessSales'; source = 'Bdjobs'; status = 'Applied'; appliedOn = (Get-Day -28); location = 'Bogura'; jobType = 'FullTime'; workModel = 'Onsite'; cvVersionId = $oldCv.id }
    $null = Invoke-Api POST "/applications/$($l.id)/status" @{ status = 'Rejected'; occurredOn = (Get-Day -21); note = 'They wanted three years of experience.' }
    $m = Add-Application @{ company = 'Firefly Security'; role = 'Cyber Security Intern'; roleArea = 'ItSecurity'; source = 'LinkedIn'; status = 'Applied'; appliedOn = (Get-Day -40); jobType = 'Internship'; workModel = 'Hybrid' }
    Move-Application $m 'Assessment' -33
    Move-Application $m 'Rejected' -26

    # Withdrawn: after applying, and after an interview was cancelled.
    $n = Add-Application @{ company = 'Riverbend Logistics'; role = 'Operations Executive'; roleArea = 'Operations'; source = 'Referral'; status = 'Applied'; appliedOn = (Get-Day -16); location = 'Narayanganj'; jobType = 'FullTime'; workModel = 'Onsite' }
    $null = Invoke-Api POST "/applications/$($n.id)/status" @{ status = 'Withdrawn'; occurredOn = (Get-Day -9); note = 'Too far from home.' }
    $o = Add-Application @{ company = 'Studio Kodom'; role = 'Graphic Designer'; roleArea = 'Design'; source = 'Email'; status = 'Applied'; appliedOn = (Get-Day -26); location = 'Dhaka'; jobType = 'PartTime'; workModel = 'Remote' }
    Move-Application $o 'Interview' -19
    $i = Add-Interview $o @{ round = 'HrScreen'; startsAtUtc = (Get-Time -13 18); durationMinutes = 30; mode = 'Online'; meetingUrl = 'https://example.com/meeting' }
    Set-InterviewStatus $i 'Cancelled' 'I told them I am not free any more.'
    Move-Application $o 'Withdrawn' -14

    $null = Invoke-Api POST "/cv-versions/$($oldCv.id)/archive" $null
    $null = Invoke-Api POST '/star-stories' @{ title = 'Example: an unhappy customer'; situation = 'A customer got the wrong order twice.'; task = 'Keep the customer.'; action = 'Called, said sorry, and brought the right order the same day.'; result = 'The customer stayed and ordered again.' }
    $null = Invoke-Api POST '/star-stories' @{ title = 'Example: a late team project'; situation = 'Our group was one week behind.'; task = 'Hand it in on time.'; action = 'Split the work into small parts and met every evening.'; result = 'We handed it in one day early.' }
}

$companies = @((Invoke-Api GET '/applications?pageSize=100').items | ForEach-Object { $_.company })
if ($companies.Count -gt 0 -and -not $MoreSamples) { throw "$Email already has applications. Nothing was changed." }
if ($companies -contains 'Meghla Foods') { throw "$Email already has the extra samples. Nothing was changed." }
if ($companies.Count -eq 0) { Add-FirstSet }
if ($MoreSamples) { Add-MoreSamples }

Write-Host "Done. Sign in at http://localhost:5273 as $Email." -ForegroundColor Green
