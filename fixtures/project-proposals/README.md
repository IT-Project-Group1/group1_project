# Temporary proposal testing data

`demo.json` contains four explicitly labelled sample proposals for the organiser's temporary testing button. These use the local proposal domain shape; the sandbox API has no equivalent persistent student-proposal endpoint. They are never loaded automatically. The authenticated organiser action publishes them into the current open submission round, with deterministic IDs to avoid duplicates. No accounts, ballots or real user records are generated or replaced. Remove this fixture and the `demo-proposals` action/UI when the user requests removal.
