#!/usr/bin/env python3
"""Deterministic fixture generator for the four Innsbruck tracks.

Run from the repo root (or anywhere):  python3 fixtures/generate.py
Writes CSV (primary, Excel-friendly) plus a JSON mirror per table into
fixtures/<track>/. Same seed -> byte-identical output; both the script and
the generated files are checked in.

ALL DATA IS FICTIONAL. Names are deliberately obvious fakes ("Test Donor 07",
"Demo Creator Anna"), emails are @example.org only, IBANs use the reserved
NL00TEST... pattern (check digits 00 are never valid), phone numbers are the
+31 6 00000xxx null series. No real person, organisation, or address appears.

FENCE (Track 3, offline-proof): NO biometric fields of any kind — no photos
of faces, fingerprints, iris scans, or voice data. The deck's Track 3 fence
forbids biometric identification, so delivery events identify people only by
opaque agent IDs and countersign initials, never by biometric attributes.
"""

import csv
import json
import random
from datetime import datetime, timedelta
from pathlib import Path

SEED = 20261008  # first Innsbruck lecture date; do not change (determinism)
ROOT = Path(__file__).resolve().parent

FIRST_NAMES = [
    "Anna", "Bram", "Clara", "Daan", "Emma", "Finn", "Greta", "Hugo",
    "Iris", "Jonas", "Katja", "Lars", "Mila", "Nico", "Olga", "Pieter",
    "Quinn", "Rosa", "Sven", "Tessa", "Udo", "Vera", "Wim", "Xenia",
    "Yara", "Zeno",
]

CAUSES = ["water", "education", "health", "emergency_relief", "food_security"]


def ts(rng, start="2026-10-01", end="2027-01-31"):
    """Random timestamp between start and end, Excel-friendly format."""
    a = datetime.fromisoformat(start)
    b = datetime.fromisoformat(end + "T23:59:59")
    t = a + timedelta(seconds=rng.randint(0, int((b - a).total_seconds())))
    return t.strftime("%Y-%m-%d %H:%M:%S")


def iban(n):
    return f"NL00TEST{n:010d}"  # reserved test pattern, never a valid checksum


def phone(n):
    return f"+31 6 00000{n:03d}"


def write_table(folder, name, fieldnames, rows):
    out = ROOT / folder
    out.mkdir(parents=True, exist_ok=True)
    with open(out / f"{name}.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)
    with open(out / f"{name}.json", "w") as f:
        json.dump(rows, f, indent=2)
        f.write("\n")


# ---------------------------------------------------------------- influencers
def gen_influencers():
    rng = random.Random(SEED + 1)
    platforms = ["Instagram", "TikTok", "YouTube", "Twitch", "Podcast"]
    campaigns = [
        "Demo Campaign Clean Water Sprint", "Demo Campaign Winter Warmth",
        "Demo Campaign School Kits 2026", "Demo Campaign Vaccine Run",
        "Demo Campaign Harvest Boost", "Demo Campaign Borehole Build",
    ]
    creators = []
    for i in range(1, 31):
        fn = FIRST_NAMES[(i - 1) % len(FIRST_NAMES)]
        creators.append({
            "creator_id": f"CRE-{i:03d}",
            "display_name": f"Demo Creator {fn}",
            "handle": f"@demo_{fn.lower()}_{i:02d}",
            "platform": rng.choice(platforms),
            "follower_count": rng.randrange(2000, 900001, 500),
            "campaign_name": rng.choice(campaigns),
            "joined_date": ts(rng, "2026-10-01", "2026-11-15")[:10],
        })
    donors = []
    for i in range(1, 41):
        donors.append({
            "donor_id": f"DON-{i:03d}",
            "name": f"Test Donor {i:02d}",
            "email": f"test.donor.{i:02d}@example.org",
            "country": rng.choice(["NL", "AT", "DE", "BE"]),
            "iban": iban(i),
            "phone": phone(i),
        })
    donations = []
    for i in range(1, 61):
        donations.append({
            "donation_id": f"GIF-{i:04d}",
            "timestamp": ts(rng),
            "donor_id": rng.choice(donors)["donor_id"],
            "creator_id": rng.choice(creators)["creator_id"],
            "campaign_name": rng.choice(campaigns),
            "amount_eur": round(rng.uniform(5, 250), 2),
            "status": rng.choice(
                ["settled"] * 7 + ["pending"] * 2 + ["refunded"]),
        })
    donations.sort(key=lambda r: r["timestamp"])
    write_table("influencers", "creators", list(creators[0]), creators)
    write_table("influencers", "donors", list(donors[0]), donors)
    write_table("influencers", "donations", list(donations[0]), donations)
    return {"creators": len(creators), "donors": len(donors),
            "donations": len(donations)}


# ----------------------------------------------------------- aid-distribution
def gen_aid_distribution():
    rng = random.Random(SEED + 2)
    words = ["Aurora", "Baobab", "Cedar", "Dune", "Ember", "Fjord", "Grove",
             "Harbor", "Inlet", "Juniper", "Karoo", "Lagoon", "Mesa",
             "Nimbus", "Oasis", "Prairie", "Quarry", "Reef", "Savanna",
             "Tundra", "Umber", "Vale", "Willow", "Xylem", "Yonder"]
    regions = ["Kavango East", "Otjozondjupa", "Erongo", "Khomas", "Zambezi",
               "Omaheke", "Oshana", "Kunene"]
    channels = ["mobile_money", "bank_transfer", "cash_pickup", "voucher"]
    ngos = []
    for i in range(1, 26):
        ngos.append({
            "ngo_id": f"NGO-{i:03d}",
            "name": f"Test NGO {words[i - 1]} Relief",
            "country": rng.choice(["Namibia", "Malawi", "Zambia"]),
            "kyb_status": rng.choice(
                ["approved"] * 6 + ["in_review"] * 3 + ["submitted"]),
            "contact_email": f"test.ngo.{i:02d}@example.org",
            "iban": iban(100 + i),
        })
    recipients = []
    for i in range(1, 51):
        recipients.append({
            "recipient_id": f"REC-{i:03d}",
            "name": f"Test Recipient {i:02d}",
            "region": rng.choice(regions),
            "cash_out_channel": rng.choice(channels),
            "phone": phone(100 + i),
        })
    batches = []
    for i in range(1, 31):
        n = rng.randint(5, 50)
        batches.append({
            "batch_id": f"BAT-{i:04d}",
            "ngo_id": rng.choice(ngos)["ngo_id"],
            "planned_date": ts(rng)[:10],
            "num_payouts": n,
            "total_eur": round(n * rng.uniform(8, 45), 2),
            "cash_out_channel": rng.choice(channels),
            "status": rng.choice(
                ["planned"] * 2 + ["scheduled"] * 2 + ["in_progress"] * 2 +
                ["completed"] * 2 + ["reconciling", "failed"]),
        })
    batches.sort(key=lambda r: r["planned_date"])
    write_table("aid-distribution", "ngos", list(ngos[0]), ngos)
    write_table("aid-distribution", "recipients", list(recipients[0]),
                recipients)
    write_table("aid-distribution", "disbursement_batches", list(batches[0]),
                batches)
    return {"ngos": len(ngos), "recipients": len(recipients),
            "disbursement_batches": len(batches)}


# -------------------------------------------------------------- offline-proof
def gen_offline_proof():
    # FENCE: no biometric fields — see module docstring.
    rng = random.Random(SEED + 3)
    regions = ["Kavango East", "Otjozondjupa", "Erongo", "Khomas", "Zambezi"]
    items = ["ITM-BLANKET-01", "ITM-WATERKIT-02", "ITM-SCHOOLKIT-03",
             "ITM-SEEDPACK-04", "ITM-MEDKIT-05", "ITM-TRAINING-06",
             "ITM-SOLARLAMP-07", "ITM-FOODPARCEL-08"]
    agents = []
    for i in range(1, 26):
        fn = FIRST_NAMES[(i + 4) % len(FIRST_NAMES)]
        agents.append({
            "agent_id": f"AGT-{i:03d}",
            "name": f"Demo Agent {fn}",
            "role": rng.choice(["field_nurse", "distribution_lead",
                                "logistics", "community_liaison"]),
            "region": rng.choice(regions),
            "phone": phone(200 + i),
        })
    events = []
    for i in range(1, 61):
        captured = ts(rng)
        cap_dt = datetime.strptime(captured, "%Y-%m-%d %H:%M:%S")
        sync_dt = cap_dt + timedelta(hours=rng.randint(1, 168))
        synced = sync_dt.strftime("%Y-%m-%d %H:%M:%S")
        agent = rng.choice(agents)
        events.append({
            "event_id": f"EVT-{i:04d}",
            "agent_id": agent["agent_id"],
            # Plausible-region coordinates (northern/central Namibia box);
            # jittered, they point at no real address or household.
            "lat": round(rng.uniform(-19.5, -17.5), 5),
            "lon": round(rng.uniform(15.5, 19.5), 5),
            "captured_at": captured,
            "synced_at": synced,
            "sync_delay_hours": round((sync_dt - cap_dt).total_seconds()
                                      / 3600, 1),
            "item_code": rng.choice(items),
            "quantity": rng.randint(1, 40),
            "countersign_initials": f"{rng.choice('ABCDEFGHJKLMNPRSTVW')}."
                                    f"{rng.choice('ABCDEFGHJKLMNPRSTVW')}.",
            "sync_status": rng.choice(
                ["synced"] * 7 + ["queued"] * 2 + ["conflict"]),
        })
    events.sort(key=lambda r: r["captured_at"])
    write_table("offline-proof", "field_agents", list(agents[0]), agents)
    write_table("offline-proof", "delivery_events", list(events[0]), events)
    return {"field_agents": len(agents), "delivery_events": len(events)}


if __name__ == "__main__":
    counts = {}
    # Influencers is not a student track (2026-11-04); its pack is parked in archive/fixtures/.
    # counts["influencers"] = gen_influencers()
    counts["aid-distribution"] = gen_aid_distribution()
    counts["offline-proof"] = gen_offline_proof()
    for track, tables in counts.items():
        for table, n in tables.items():
            print(f"{track}/{table}: {n} rows")
