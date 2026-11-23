# Employee-giving demo preconditions

`demo.json` contains 20 generated opaque voters, five fictional proposal records and one upcoming round with EUR 100,000 simulated funding. No real people or money are represented. The seed is deterministic, has zero staged ballots and can be reloaded for future demos.

The round uses the sandbox GivingRound shape. Voters and proposals are local domain records because the sandbox has no matching catalogue/create endpoints. Proposal `copyKey` values select English/Dutch text in messages; NGO IDs illustrate intended API associations, not approval or completed payouts. Do not mix this seed with remote sandbox rounds.

Read through the giving-rounds provider layer. Editing this new track's seed is separate from the supplied aid-distribution and offline-proof fixtures, which remain unchanged.



Current application: these records are offline reference data only. The product no longer renders them or preloads accounts. Users register and create projects through the application; no demo:seed command is available.
