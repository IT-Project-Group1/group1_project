# OpenCharities Innsbruck — Setup And Testing

## Current setup: local development and optional online testing

For the current architecture, Elias/team setup, account recovery and deployment workflow, read [FINAL-HANDOVER.md](docs/cloud/FINAL-HANDOVER.md). The existing application is deployed at https://group1-project-pi.vercel.app/en. New corrections still require approval before commit/push/deployment. Public source-release permissions are a separate issue.

Local development remains the default: Node.js 24, Java 21, `npm ci`, `npm run emulators`, then `npm run dev` in a second VS Code terminal. Existing `.env.local` and `.firebase/local-data` remain private and unchanged.

Online testing is a separate, explicitly configured environment for demonstrations until approximately **14–21 January 2027**. It uses Firebase Authentication/Firestore `group1-testing`, private Supabase Storage and the existing Vercel deployment. Intended plans are Spark/Free/Hobby; confirm actual usage and subscription status in the dashboards. No cloud policies or deployment are applied by installing this code.

Read these current guides before online setup or team handover:

- [Cloud architecture and protected configuration](docs/cloud/SETUP.md)
- [Organiser invitations, approvals and recovery](docs/cloud/ORGANISERS.md)
- [Vercel deployment and remaining platform checks](docs/cloud/VERCEL-AUTOMATIC-DEPLOYMENTS.md)
- [Team development and repository ownership](CONTRIBUTING.md)
- [Backups, retention and January shutdown](docs/cloud/BACKUP-AND-SHUTDOWN.md)
- [Implementation report and verification status](docs/cloud/IMPLEMENTATION-REPORT.md)

To prepare online settings, copy `.env.online-test.example` to `.env.online-test.local` and enter values locally. Never paste secrets into chat. After cloud setup is separately authorised, use `npm run dev:online-test` on port 3002, or `npm run build:online-test` followed by `npm run start:online-test`. These commands use `.next-online-test`, separate from local output and browser sessions.

Student test accounts do not require mailbox verification. Organisers use reusable email-bound, expiring, single-use invitations, or apply for approval by an existing organiser. Invitation-controlled initial bootstrap remains separate. Organiser-looking addresses alone never grant organiser permissions. Existing local organiser accounts remain valid. See the handover guide before using a fresh emulator installation.

The installation instructions below cover local development. Use the handover guide for the separate cloud environment and secure organiser workflow.

This guide explains how to install and run the university giving prototype from the supplied source-code ZIP. It covers the actual application and its setup, without sample accounts, sample projects or walkthrough examples.

The application runs on your own computer using Next.js and the local Firebase Emulator Suite. Funding is simulated. No real money is transferred.

The navigation language dropdown offers English (EN), Dutch (NL) and German for Austria (DE). Selecting a language keeps the current page and saves the preference in the browser. Project descriptions and round names entered by users are not automatically translated.

## 1. What is included

The ZIP contains the website source code, project images, dependency lockfile, Firebase emulator rules and configuration. It does not contain installed dependencies, Git history, private credentials, existing user accounts, proposals, votes or local database exports.

Your installation has its own accounts and data. It does not connect to another person's running workspace. Access to the original GitHub repository is not required to run the ZIP.

## 2. Install Visual Studio Code first

Use Visual Studio Code, also called VS Code. This is the editor used for this setup; the full Microsoft Visual Studio application is not required.

1. Download the current stable release from [Visual Studio Code](https://code.visualstudio.com/download).
2. Choose the installer matching your operating system and processor.
3. Run the installer and finish installation.
4. Open Visual Studio Code.

No VS Code extensions or paid AI tools are required to run this project. The terminal included in VS Code is where you will install project dependencies and start both services.

VS Code does not replace Node.js or Java. Those are computer-level runtimes: Node.js runs the website and Java runs Firebase. Install them once as described in section 4, then do the remaining project work inside VS Code.

Git, a GitHub account, a cloud Firebase project and a separate global Firebase CLI installation are not required for this ZIP.

## 3. Extract and open the project

1. Extract the ZIP completely. Do not run the application inside the compressed archive.
2. Open Visual Studio Code.
3. Select File > Open Folder.
4. Select the extracted group-01 folder containing package.json, package-lock.json and firebase.json. Do not select the outer download folder.
5. Select Terminal > New Terminal. The terminal must be inside this project folder.
6. On Windows, use PowerShell for the commands in the following sections. The terminal profile selector is beside the plus button in the terminal panel.
7. Use the Explorer sidebar to confirm that package.json is visible in the opened folder. Leave this folder open for every command in the guide.

## 4. Install Node.js and Java, then verify them inside VS Code

If the required versions are already installed, you can skip their installers and verify them in the VS Code terminal.

| Software | Required version | Purpose | Official download |
| --- | --- | --- | --- |
| Node.js | 24 | Runs the website and project tools | [Download Node.js](https://nodejs.org/en/download) |
| npm | 11 | Installs project dependencies | Included with the Node.js 24 installation |
| Java Development Kit | 21 | Runs the Firebase emulators | [Download OpenJDK](https://learn.microsoft.com/en-us/java/openjdk/download) |

### Install Node.js once

1. Open the official Node.js download page.
2. Select version 24 and the installer matching your operating system and processor.
3. Run the installer and keep the npm and PATH options enabled.
4. Complete installation. Keep this project on Node.js 24.

### Install Java once

1. Open the Microsoft OpenJDK download page.
2. Find OpenJDK 21 and download the installer matching your operating system and processor.
3. Run the installer. On Windows, enable the options to add Java to PATH and set JAVA_HOME when offered.
4. Complete installation.

### Return to VS Code

1. Close VS Code completely after installing Node.js or Java so it can pick up the updated PATH.
2. Reopen VS Code and the extracted group-01 project folder.
3. Select Terminal > New Terminal.
4. Run the following installation checks:

```powershell
node --version
npm.cmd --version
java -version
```

Confirm that Node.js reports major version 24, npm reports major version 11, and Java reports version 21. Correct any missing installation or wrong version before continuing.

For details about the editor/runtime distinction, see the official [VS Code Node.js guide](https://code.visualstudio.com/docs/nodejs/nodejs-tutorial) and [VS Code Java guide](https://code.visualstudio.com/docs/java/java-tutorial). Installing an editor extension alone does not provide the runtime required by this project.

Internet access is required for the installers, npm dependencies and emulator binaries on first startup. Use your existing Chrome, Edge or Firefox browser to open the website.

## 5. Install the project dependencies inside VS Code

Use the terminal already open at the bottom of VS Code. Run this once in the project folder:

```powershell
npm.cmd ci
```

Wait for the command to finish successfully. This installs the versions recorded in package-lock.json and creates node_modules. Keep package-lock.json; do not replace it or change dependency versions during setup.

Run npm.cmd ci again after receiving an updated package-lock.json in a later project copy.

## 6. Create the local configuration

For the first setup, run:

```powershell
Copy-Item .env.example .env.local
```

Do this only if .env.local does not already exist. Do not overwrite an existing local configuration when updating the project.

For the university giving website, leave the supplied local defaults in place:

- NEXT_PUBLIC_FIREBASE_EMULATORS must remain true.
- OC_DATA_SOURCE remains fixture.
- NEXT_PUBLIC_APP_URL remains http://localhost:3001.
- Leave the group key and Stripe keys empty. The unused optional wallet demo and its SDKs have been removed.

The accounts, proposals, voting and results features do not require external service credentials. Environment values belong only in .env.local. Never send that file with a project copy or commit it to GitHub. Restart the website after changing local configuration.

## 7. Start Firebase in the first VS Code terminal

Keep using the terminal in the project folder. You can rename this terminal Firebase using its tab menu. Run:

```powershell
npm.cmd run emulators
```

Wait until the terminal reports that the emulators are ready. The first run may take longer because Firebase downloads emulator binaries.

Keep this terminal open and running. It provides authentication, the database and picture storage. Opening the website alone does not start these services.

The application uses the local demo project demo-oc-innsbruck. Do not create a cloud Firebase project or run Firebase deployment commands for this setup.

## 8. Start the website in a second VS Code terminal

Select Terminal > New Terminal or use the plus button in the terminal panel. This creates a second terminal in the same project folder. You can rename it Website. Keep the first Firebase terminal running; do not stop it to start the website.

Run:

```powershell
npm.cmd run dev
```

Wait for the website to report that it is ready, then open:

http://localhost:3001

Use the terminal tabs to switch between Firebase and Website. Both terminals must remain running while you use the application. localhost refers to your own computer; sending this address to another person does not share your running website.

## 9. Local addresses and ports

| Service | Address or port |
| --- | --- |
| Website | http://localhost:3001 |
| Firebase Emulator UI | http://localhost:4000 |
| Authentication emulator | 127.0.0.1:9099 |
| Firestore emulator | 127.0.0.1:8080 |
| Storage emulator | 127.0.0.1:9199 |

Use the website to create and manage application records. The Emulator UI is for inspecting the local services. Do not change only one port in the configuration: the application expects the ports listed above.

## 10. Create accounts

The initial installation has no predefined login details or application records.

1. Open Sign in in the website navigation.
2. Select the option to create an account.
3. Choose the student or organiser account type.
4. Enter first name, last name, the eligible email address, password and password confirmation.
5. Accept the account-data consent and submit the form.

Student email addresses must end with @student.uibk.ac.at. Organiser applicants use @organisors.uibk.ac.at, with exactly that spelling. The domain selects the registration category; organiser privileges additionally require an authorised invitation or approval.

Passwords must contain between 8 and 128 characters. Use your own credentials; there are no shared passwords. These registrations belong to the local emulator installation and do not create university mailboxes.

Student registration has no application account cap. At most three organisers can be active. Deletion, suspension or removal of privileges can free a position; reactivation and replacement must pass the server's capacity checks. Signing out does not free a position.

Each browser session has one active signed-in account. Use a separate browser profile or private browsing window if you need the student and organiser views open at the same time.

## 11. Organiser workflow

Manage Funding Round opens two cards: Create Round and Browse Rounds. Browse Rounds combines every round, its details, direct published results links and eligible deletion controls. Choose Another Round returns organisers to this combined list. Current Round Actions appear separately while a round is in progress, with proposal preparation, settings, opening or closing voting, counting and reviewing, and separate result publication available as appropriate. Public QR sharing appears only while voting is open, including on bookmarked sharing screens. Existing public links cannot accept votes after closure. Completed rounds and the empty current draft can be deleted from Browse Rounds after confirmation. The current round must be completed before another is created.

1. Sign in as an organiser and open Manage Funding Round.
2. Create the round and enter its title and optional description.
3. Choose University voting or Public voting first. In University voting, choose whether student proposals are allowed. Public voting always uses organiser-added proposals. Voting access and proposal source stay fixed after creation.
4. Choose the voting method: single choice, multiple selection or ranked voting.
5. If student proposals are allowed, open submissions, receive proposals, then close submissions.
6. If student proposals are not allowed, add the projects as an organiser, then finish project preparation.
7. Review projects and publish the projects that should appear in voting. Published projects are locked.
8. Use Continue to voting setup to return to the round controls.
9. Finish submissions or project preparation before opening voting. At least one project must be published.
10. Open voting. Eligible students sign in for University voting. For Public voting, share the generated QR code or public link; visitors vote without signing in.
11. Close voting when participation is finished.
12. Select Count votes and privately review the scores and funding.
13. Continue to publication and use the separate Publish results action to make the reviewed results public.

Counting does not publish the results. Students and visitors cannot see the private count before publication. Do not use any temporary testing tools if you want to keep the workspace limited to manually created projects.

Public voting records one ballot per browser per round using an HttpOnly cookie. Cookies must be enabled. Clearing cookies, using private browsing or switching browsers or devices can allow another vote; this mode does not verify one vote per person. Public voting does not create accounts or replace an existing login. Guests can see results at the same link after publication.

For a QR code to work on a phone, the phone must be able to reach the running website. On the same local network, open the organiser page using the computer's Network address shown by Next.js before sharing the QR code. Keep the website and Firebase services running on that computer and allow the website port through its firewall if needed. A localhost or 127.0.0.1 QR link points to the scanning device itself and cannot share this computer's website. Public voting and its project pictures use the website server, so phones do not need direct access to Firebase emulator ports. This local setup does not publish the app on the internet.

## 12. Student workflow

Students can read the ground rules, browse published projects and vote when the organiser opens voting. They can submit proposals only when the round allows student proposals and submissions are open. A proposal can include an optional JPEG, PNG or WebP picture. Optional supporting evidence can include a website link and one PDF, JPEG, PNG or WebP attachment up to 5 MB. Supporting evidence remains private to organisers, including after publication; it is separate from the public project picture.

Browse Projects provides a direct action beside each funding round: vote while voting is open, view results after publication, or a pending status while results are unavailable. Public rounds open their guest ballot directly. University guests go straight to student sign-in and return to the selected round after signing in or creating an account. Published results also appear immediately when students open the voting page for that round.

An eligible student can submit one final ballot per round. Submitted ballots cannot be edited or submitted again. Results become visible after the organiser publishes them.

## 13. Funding and results

The simulated round budget is EUR 100,000. Single-choice and multiple-selection votes give one point per selected project. Ranked voting awards points from the number of projects down to one according to each position.

Funding follows each project's proportion of the total points, rounded to cents. A project never receives more than its requested amount. Excess funding remains unallocated; it is not automatically redistributed. Projects without points receive no funding. With no points, the whole budget remains unallocated.

Results display numbered places and the funding allocated to each project. Remaining budget appears beside Round budget in the results summary. No payment or transfer takes place.

## 14. Stop and save your work

1. In the website terminal, press Ctrl+C to stop the Next.js server.
2. In the emulator terminal, press Ctrl+C once.
3. Wait until Firebase finishes exporting local data and the terminal returns to its prompt.
4. Only then close the terminal or shut down the computer.

The startup script saves accounts, database records and stored pictures under .firebase/local-data when the emulators stop normally. On the next start it imports that saved workspace automatically.

Do not delete .firebase/local-data if you want to retain accounts and project records. Browser sign-in state is separate from the saved emulator data. Closing a browser does not replace the export step.

## 15. Start again after the first setup

Open the same project folder. In the first terminal run:

```powershell
npm.cmd run emulators
```

Wait until Firebase is ready. In the second terminal run:

```powershell
npm.cmd run dev
```

Open http://localhost:3001. You do not need to reinstall dependencies or recreate .env.local for each session.

## 16. Troubleshooting

### Java cannot be found

If Firebase reports that it cannot spawn java -version, ensure JDK 21 is installed and available on PATH. Close and reopen VS Code, then run java -version again. If another Java version is selected, correct PATH and JAVA_HOME so they point to the installed JDK 21.

### Node.js has the wrong version

Install or switch to Node.js 24. Restart VS Code, verify node --version, and run npm.cmd ci again before starting the services.

### PowerShell blocks npm.ps1

Use npm.cmd exactly as shown in this guide. Changing the system's PowerShell execution policy is not necessary for these commands.

### package.json cannot be found

The terminal is in the wrong folder. Open the extracted folder containing package.json in VS Code and create a new terminal there.

### A port is already in use

Check for another copy of this project or Firebase running in another terminal. Stop that copy normally before starting a new one. Do not run two copies on the same ports or change the project's port numbers independently.

### Accounts, proposals or pictures fail to load

Confirm that all three Firebase emulators started successfully and remain running. Confirm the website is running on port 3001. Connection refused errors on 9099, 8080 or 9199 indicate the corresponding local service is unavailable.

### A picture upload reports connection refused on port 9199

Storage is not running. Stop the emulators normally, wait for their export, and restart them with npm.cmd run emulators. Do not delete the saved data.

### Count votes reports that the request could not be accepted

Restart the website terminal with Ctrl+C followed by npm.cmd run dev, then refresh the browser. The browser and running API must use the same project version. Keep Firebase running; resetting the database is not a fix for a stale app process.

### Authentication reports an invalid refresh token

Sign out and sign in again. If the browser is retaining a session from an older emulator workspace, clear site data for localhost:3001 and sign in again. Do not delete .firebase/local-data to clear a browser session.

### A hydration warning mentions attributes added by an extension

Retry in a browser window with writing or grammar extensions disabled. Extensions can modify page attributes before React loads.

### The workspace appears empty

A clean ZIP does not include another person's accounts, proposals, ballots or stored uploads. Ensure you reopened the same project folder and allowed a previous emulator session to export normally. Create accounts and round content through this installation's website.

## 17. macOS and Linux terminal commands

Install Node.js 24, npm 11 and JDK 21 for your operating system, then open the extracted project folder. Use npm instead of npm.cmd. The first-time commands are:

```bash
npm ci
cp .env.example .env.local
npm run emulators
```

After Firebase is ready, run this in another terminal in the same folder:

```bash
npm run dev
```

Use Ctrl+C and wait for the export when stopping Firebase. The same addresses, email rules and data-persistence behaviour apply.

## 18. Optional code checks

From the project folder, these commands verify the code:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

They are not needed just to browse the running site. For normal local development, use npm.cmd run dev as described above.

## 19. Sharing and updates

A source-code ZIP contains no Git repository configuration or original repository access. Do not include .env.local, .firebase, node_modules or .next when preparing a source-only copy.

Keep your existing .env.local and .firebase/local-data when updating your own installation. Stop both services normally before replacing source files, then reinstall dependencies if the lockfile changed. Do not replace your saved workspace with another person's local export.

## 20. Project guidance and usage

Read INTEGRATION.md before changing features and BRAND.md before changing the interface. Use the existing project structure and brand components. The project is supplied for the University of Innsbruck course; see LICENSE-NOTICE for usage restrictions.

The installation sections describe local development. The handover guide documents the existing cloud deployment. Funding remains simulated; there are no real payments or automatic email-result notifications.

## Account lifecycle and presentation recovery

Personal controls: `/en/account/edit`. Organiser controls: `/en/account/users`, available from the organiser profile menu. Account-independent recovery: `/en/owner-recovery`. See [the lifecycle implementation and activation guide](docs/cloud/ACCOUNT-LIFECYCLE.md) before resetting any accounts. Existing cloud activation and destructive tests require explicit owner approval.

Run `npm run test:account-lifecycle` with Node.js 24 and Java installed to test against fresh verification emulators on ports 9599, 8588 and 9299. It refuses occupied ports and existing data, imports/exports nothing and stops only its own services. Normal `npm test` deliberately skips that separate acceptance suite.

On a fresh local installation only, `npm run owner:local-key` creates a protected offline bootstrap key in `.secrets/local-owner-recovery.json` and adds its hash to `.env.local`; restart the local server afterwards. Keep that file private. Existing owners should enrol or rotate recovery through User Management instead. This command never configures the online environment.
