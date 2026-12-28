# ApplyTrack

**Live:** https://applytrack.runasp.net

A private job application tracker. It keeps every job you save or apply for in one place, and shows what to do today:
follow-ups, interviews, deadlines and offers to answer.

![Home page](docs/screenshots/home.png)

## What it does

- **Applications** with search, filters, role types, sort, notes, recruiter details and the CV version you sent. A half-filled form is kept as a draft on the device.
- **My Profile** with work experience, education, skills, projects, certifications and references. Details such as a home address or parents' names are optional and stay off a CV until you turn them on.
- **CV versions** made from the profile or uploaded as PDF or Word. The page is shown while you edit it, and the browser saves it as PDF.
- **A CV for each job**, copied from a version or the profile. It never changes them, and it is locked once you apply.
- **Board** with a column for each status. Drag a card to another column, or use "Move to". Every move can be undone.
- **Timeline** of every status change, with dates and notes.
- **Interviews** with prep notes, likely questions, results and a calendar file. **STAR stories** to prepare answers.
- **Follow-ups**, with a reminder offered after you apply. Reminders show inside the app only; it sends no email.
- **Calendar** with interviews, job deadlines, offer answers and follow-ups in one month.
- **Notifications** made from the dates you enter. You choose which ones, and how many days before.
- **Offers** compared side by side, with the yearly total. Different currencies are never compared.
- **Dashboard and insights**: response, interview and offer rate, applications per week, and which source works best.
- **Export** of the filtered list to Excel or CSV.
- **Settings**: name, profile photo, password, reminders and theme.
- A public home page, a light and a dark theme, and a layout for phones.

| | |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Board](docs/screenshots/board.png) |
| ![Applications](docs/screenshots/applications.png) | ![Details](docs/screenshots/details.png) |
| ![Interviews](docs/screenshots/interviews.png) | ![Offers](docs/screenshots/offers.png) |
| ![Insights](docs/screenshots/insights.png) | ![Calendar](docs/screenshots/calendar.png) |

<img src="docs/screenshots/phone-dark.png" alt="Dashboard on a phone in the dark theme" width="280">

The companies and numbers in the pictures are made up.

## Built with

- **Server:** .NET 10, ASP.NET Core, EF Core, SQL Server, ASP.NET Core Identity with JWT, ClosedXML
- **Client:** React, TypeScript, Vite, MUI, dnd-kit
- **Tests:** xUnit

## How it is organised

```
src/ApplyTrack.Domain          entities and rules: status changes, dates, how the rates are calculated
src/ApplyTrack.Application     use cases, one folder per feature
src/ApplyTrack.Infrastructure  database, accounts, tokens, Excel
src/ApplyTrack.Api             controllers and error responses
client                         the website
tests                          unit tests, and integration tests on a real SQL Server
```

Each layer only knows the ones above it in this list, except the API, which starts everything. The rules live in the
domain, so they hold for every caller and are tested without a database.

**Privacy:** every query is limited to the signed-in user. Asking for someone else's data gives 404, the same answer as
for data that does not exist. The integration tests check this with two users.

**CV files:** a file is accepted by its content, not its name: PDF or Word, 5 MB each and 25 MB per user. Files are kept in
the database, and only their owner can download them.

**Sign-in:** a token works for seven days, but only with the password it was made with. Changing the password signs out
every other device.

**Two tabs or devices:** an edit that started before another change is not saved in silence. The form says so, and the user
chooses which version stays.

**Dates:** "today" is always the day in Bangladesh (UTC+6). Times are stored in UTC.

## Run it

You need the .NET 10 SDK, Node.js 24, SQL Server on this computer, and the EF tool
(`dotnet tool install --global dotnet-ef`).

Once, in PowerShell from the project folder:

```powershell
cd src\ApplyTrack.Api
dotnet user-secrets set "ConnectionStrings:Default" "Server=.;Database=ApplyTrackDb;Trusted_Connection=True;TrustServerCertificate=True"
dotnet user-secrets set "Jwt:Key" ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))
cd ..\..
```

Then, every time:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

It updates the database, opens the API (http://localhost:5261) and the website (http://localhost:5273) in two windows,
and opens the browser. `.\stop.ps1` stops both.

To see it with example data, run `powershell -ExecutionPolicy Bypass -File .\tools\seed-demo.ps1` while the app is
running. It asks for a password and makes a demo account.
Add `-SecondOffer -MoreSamples` for 27 made-up applications in every status, with interviews, offers and follow-ups.

## Test it

```powershell
dotnet test
```

191 tests: 130 unit and 61 integration. The integration tests create a database named `ApplyTrackTestDb` and drop it at
the end. Set `APPLYTRACK_TEST_DB` to use another server; the database name must end in `TestDb`.

For the client, in `client`: `npm test` (18 tests), `npm run build` and `npm run lint`.

## Put it on a server

`powershell -ExecutionPolicy Bypass -File .\publish.ps1` builds the API and the website into one folder, `publish`.
The host needs .NET 10 and SQL Server. Give the server these settings, as environment variables or in an
`appsettings.Production.json` that never goes into git:

| Setting | Value |
| --- | --- |
| `ConnectionStrings__Default` | the database of the host |
| `Jwt__Key` | a new random text of 32 characters or more, not the one from your computer |
| `Database__MigrateOnStart` | `true`, so the app creates and updates its own tables |
| `RequireHttps` | leave it out. Only `false` while the host has no certificate yet |

If a setting is missing or wrong, or the database does not answer at the start, every address shows a page that says
what to correct. The start log is in the `logs` folder of the site.

Sign-in is limited to 10 attempts a minute and sign-up to 10 accounts an hour from one address. Five wrong passwords lock
an account for 15 minutes. Swagger and the demo account are not part of a public site.

## Not done yet

- Installing it as an app on a phone or computer
- Reset of a forgotten password by email
- Email or push reminders
