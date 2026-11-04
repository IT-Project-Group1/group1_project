# Fixtures

All data here is fictional: generated, obviously fake test data. Names look like "Test NGO ..." and "Demo Agent ...", emails are `@example.org`, IBANs use the reserved `NL00TEST...` pattern, phone numbers sit in the `+31 6 00000xxx` null series. No real person or organisation appears.

- [`aid-distribution/`](aid-distribution/README.md): NGOs, recipients, payout batches
- [`offline-proof/`](offline-proof/README.md): field agents, delivery events (no biometric fields, on purpose)

Every table is a CSV plus an identical JSON mirror. Do not edit these files; copy them if you need variants. The sandbox API serves the same shapes, so code written against the fixtures keeps working against the API.
