// Roman-tier research review; each family repeats across three tiers, ranks sum only between tiers.
export const branches=[
  {
    "id": "economy",
    "name": "Economy",
    "art": "instant-compile",
    "weight": 1,
    "nodes": [
      {
        "id": "harvest-protocol-1",
        "family": "harvest-protocol",
        "name": "Harvest Protocol I",
        "hq": 1,
        "desc": "Signal gathering +%",
        "effect": "Signal gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 1,
        "col": 1,
        "tier": 1,
        "parents": [],
        "requirements": [],
        "future": false,
        "weight": 1
      },
      {
        "id": "deep-salvage-1",
        "family": "deep-salvage",
        "name": "Deep Salvage I",
        "hq": 2,
        "desc": "AI Salvage gathering +%",
        "effect": "AI Salvage gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 0,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "isotope-separation-1",
        "family": "isotope-separation",
        "name": "Isotope Separation I",
        "hq": 2,
        "desc": "Energy Cell gathering +%",
        "effect": "Energy Cell gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 2,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "alloy-recycling-1",
        "family": "alloy-recycling",
        "name": "Alloy Recycling I",
        "hq": 3,
        "desc": "Titanium gathering +%",
        "effect": "Titanium gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 3,
        "col": 1,
        "tier": 1,
        "parents": [
          1,
          2
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 2
          },
          {
            "index": 2,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "material-planning-1",
        "family": "material-planning",
        "name": "Material Planning I",
        "hq": 4,
        "desc": "Construction resource cost \u2212%",
        "effect": "Construction resource cost \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 4,
        "col": 0,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "recovery-ledger-1",
        "family": "recovery-ledger",
        "name": "Recovery Ledger I",
        "hq": 6,
        "desc": "Ordinary repeat battle loot +%",
        "effect": "Ordinary repeat battle loot +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 2,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "harvest-protocol-2",
        "family": "harvest-protocol",
        "name": "Harvest Protocol II",
        "hq": 7,
        "desc": "Signal gathering +%",
        "effect": "Signal gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 6,
        "col": 1,
        "tier": 2,
        "parents": [
          0,
          4,
          5
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 3
          },
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 5,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "deep-salvage-2",
        "family": "deep-salvage",
        "name": "Deep Salvage II",
        "hq": 8,
        "desc": "AI Salvage gathering +%",
        "effect": "AI Salvage gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 0,
        "tier": 2,
        "parents": [
          1,
          6
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "isotope-separation-2",
        "family": "isotope-separation",
        "name": "Isotope Separation II",
        "hq": 8,
        "desc": "Energy Cell gathering +%",
        "effect": "Energy Cell gathering +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 2,
        "tier": 2,
        "parents": [
          2,
          6
        ],
        "requirements": [
          {
            "index": 2,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "alloy-recycling-2",
        "family": "alloy-recycling",
        "name": "Alloy Recycling II",
        "hq": 9,
        "desc": "Titanium gathering +%",
        "effect": "Titanium gathering +%",
        "maxRank": 4,
        "ranks": [
          2,
          3,
          4,
          6
        ],
        "row": 8,
        "col": 1,
        "tier": 2,
        "parents": [
          3,
          7,
          8
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 3
          },
          {
            "index": 7,
            "rank": 2
          },
          {
            "index": 8,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "material-planning-2",
        "family": "material-planning",
        "name": "Material Planning II",
        "hq": 10,
        "desc": "Construction resource cost \u2212%",
        "effect": "Construction resource cost \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 9,
        "col": 0,
        "tier": 2,
        "parents": [
          4,
          9
        ],
        "requirements": [
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "recovery-ledger-2",
        "family": "recovery-ledger",
        "name": "Recovery Ledger II",
        "hq": 12,
        "desc": "Ordinary repeat battle loot +%",
        "effect": "Ordinary repeat battle loot +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 2,
        "tier": 2,
        "parents": [
          5,
          9
        ],
        "requirements": [
          {
            "index": 5,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "harvest-protocol-3",
        "family": "harvest-protocol",
        "name": "Harvest Protocol III",
        "hq": 14,
        "desc": "Signal gathering +%",
        "effect": "Signal gathering +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 11,
        "col": 1,
        "tier": 3,
        "parents": [
          6,
          10,
          11
        ],
        "requirements": [
          {
            "index": 6,
            "rank": 3
          },
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 11,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "deep-salvage-3",
        "family": "deep-salvage",
        "name": "Deep Salvage III",
        "hq": 15,
        "desc": "AI Salvage gathering +%",
        "effect": "AI Salvage gathering +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 0,
        "tier": 3,
        "parents": [
          7,
          12
        ],
        "requirements": [
          {
            "index": 7,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "isotope-separation-3",
        "family": "isotope-separation",
        "name": "Isotope Separation III",
        "hq": 15,
        "desc": "Energy Cell gathering +%",
        "effect": "Energy Cell gathering +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 2,
        "tier": 3,
        "parents": [
          8,
          12
        ],
        "requirements": [
          {
            "index": 8,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "alloy-recycling-3",
        "family": "alloy-recycling",
        "name": "Alloy Recycling III",
        "hq": 16,
        "desc": "Titanium gathering +%",
        "effect": "Titanium gathering +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 13,
        "col": 1,
        "tier": 3,
        "parents": [
          9,
          13,
          14
        ],
        "requirements": [
          {
            "index": 9,
            "rank": 4
          },
          {
            "index": 13,
            "rank": 2
          },
          {
            "index": 14,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "material-planning-3",
        "family": "material-planning",
        "name": "Material Planning III",
        "hq": 17,
        "desc": "Construction resource cost \u2212%",
        "effect": "Construction resource cost \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 14,
        "col": 0,
        "tier": 3,
        "parents": [
          10,
          15
        ],
        "requirements": [
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1
      },
      {
        "id": "recovery-ledger-3",
        "family": "recovery-ledger",
        "name": "Recovery Ledger III",
        "hq": 20,
        "desc": "Ordinary repeat battle loot +%",
        "effect": "Ordinary repeat battle loot +%",
        "maxRank": 5,
        "ranks": [
          2,
          4,
          5,
          7,
          9
        ],
        "row": 14,
        "col": 2,
        "tier": 3,
        "parents": [
          11,
          15
        ],
        "requirements": [
          {
            "index": 11,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1
      }
    ]
  },
  {
    "id": "defense",
    "name": "Fleet Engineering",
    "art": "shield-module",
    "weight": 1.6,
    "nodes": [
      {
        "id": "assembly-tools-1",
        "family": "assembly-tools",
        "name": "Assembly Tools I",
        "hq": 1,
        "desc": "Construction time \u2212%",
        "effect": "Construction time \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 1,
        "col": 1,
        "tier": 1,
        "parents": [],
        "requirements": [],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "recovery-mesh-1",
        "family": "recovery-mesh",
        "name": "Recovery Mesh I",
        "hq": 2,
        "desc": "Repair time \u2212%",
        "effect": "Repair time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 0,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "reserve-firewall-1",
        "family": "reserve-firewall",
        "name": "Reserve Firewall I",
        "hq": 2,
        "desc": "Repair material cost \u2212%",
        "effect": "Repair material cost \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 2,
        "col": 2,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "lab-calibration-1",
        "family": "lab-calibration",
        "name": "Lab Calibration I",
        "hq": 3,
        "desc": "Research time \u2212%",
        "effect": "Research time \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 3,
        "col": 1,
        "tier": 1,
        "parents": [
          1,
          2
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 2
          },
          {
            "index": 2,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "payload-expansion-1",
        "family": "payload-expansion",
        "name": "Payload Expansion I",
        "hq": 4,
        "desc": "Virus training capacity +%",
        "effect": "Virus training capacity +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 0,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "trainer-protocol-1",
        "family": "trainer-protocol",
        "name": "Trainer Protocol I",
        "hq": 6,
        "desc": "Virus training time \u2212%",
        "effect": "Virus training time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 2,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "assembly-tools-2",
        "family": "assembly-tools",
        "name": "Assembly Tools II",
        "hq": 7,
        "desc": "Construction time \u2212%",
        "effect": "Construction time \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 6,
        "col": 1,
        "tier": 2,
        "parents": [
          0,
          4,
          5
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 3
          },
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 5,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "recovery-mesh-2",
        "family": "recovery-mesh",
        "name": "Recovery Mesh II",
        "hq": 8,
        "desc": "Repair time \u2212%",
        "effect": "Repair time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 0,
        "tier": 2,
        "parents": [
          1,
          6
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "reserve-firewall-2",
        "family": "reserve-firewall",
        "name": "Reserve Firewall II",
        "hq": 8,
        "desc": "Repair material cost \u2212%",
        "effect": "Repair material cost \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 7,
        "col": 2,
        "tier": 2,
        "parents": [
          2,
          6
        ],
        "requirements": [
          {
            "index": 2,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "lab-calibration-2",
        "family": "lab-calibration",
        "name": "Lab Calibration II",
        "hq": 9,
        "desc": "Research time \u2212%",
        "effect": "Research time \u2212%",
        "maxRank": 4,
        "ranks": [
          1,
          2,
          3,
          4
        ],
        "row": 8,
        "col": 1,
        "tier": 2,
        "parents": [
          3,
          7,
          8
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 3
          },
          {
            "index": 7,
            "rank": 2
          },
          {
            "index": 8,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "payload-expansion-2",
        "family": "payload-expansion",
        "name": "Payload Expansion II",
        "hq": 10,
        "desc": "Virus training capacity +%",
        "effect": "Virus training capacity +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 0,
        "tier": 2,
        "parents": [
          4,
          9
        ],
        "requirements": [
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "trainer-protocol-2",
        "family": "trainer-protocol",
        "name": "Trainer Protocol II",
        "hq": 12,
        "desc": "Virus training time \u2212%",
        "effect": "Virus training time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 2,
        "tier": 2,
        "parents": [
          5,
          9
        ],
        "requirements": [
          {
            "index": 5,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "assembly-tools-3",
        "family": "assembly-tools",
        "name": "Assembly Tools III",
        "hq": 14,
        "desc": "Construction time \u2212%",
        "effect": "Construction time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 11,
        "col": 1,
        "tier": 3,
        "parents": [
          6,
          10,
          11
        ],
        "requirements": [
          {
            "index": 6,
            "rank": 3
          },
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 11,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "recovery-mesh-3",
        "family": "recovery-mesh",
        "name": "Recovery Mesh III",
        "hq": 15,
        "desc": "Repair time \u2212%",
        "effect": "Repair time \u2212%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 0,
        "tier": 3,
        "parents": [
          7,
          12
        ],
        "requirements": [
          {
            "index": 7,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "reserve-firewall-3",
        "family": "reserve-firewall",
        "name": "Reserve Firewall III",
        "hq": 15,
        "desc": "Repair material cost \u2212%",
        "effect": "Repair material cost \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 12,
        "col": 2,
        "tier": 3,
        "parents": [
          8,
          12
        ],
        "requirements": [
          {
            "index": 8,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "lab-calibration-3",
        "family": "lab-calibration",
        "name": "Lab Calibration III",
        "hq": 16,
        "desc": "Research time \u2212%",
        "effect": "Research time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 13,
        "col": 1,
        "tier": 3,
        "parents": [
          9,
          13,
          14
        ],
        "requirements": [
          {
            "index": 9,
            "rank": 4
          },
          {
            "index": 13,
            "rank": 2
          },
          {
            "index": 14,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "payload-expansion-3",
        "family": "payload-expansion",
        "name": "Payload Expansion III",
        "hq": 17,
        "desc": "Virus training capacity +%",
        "effect": "Virus training capacity +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 14,
        "col": 0,
        "tier": 3,
        "parents": [
          10,
          15
        ],
        "requirements": [
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.6
      },
      {
        "id": "trainer-protocol-3",
        "family": "trainer-protocol",
        "name": "Trainer Protocol III",
        "hq": 20,
        "desc": "Virus training time \u2212%",
        "effect": "Virus training time \u2212%",
        "maxRank": 5,
        "ranks": [
          2,
          4,
          5,
          7,
          9
        ],
        "row": 14,
        "col": 2,
        "tier": 3,
        "parents": [
          11,
          15
        ],
        "requirements": [
          {
            "index": 11,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.6
      }
    ]
  },
  {
    "id": "attack",
    "name": "Combat",
    "art": "hull-module",
    "weight": 2.5,
    "nodes": [
      {
        "id": "packet-pressure-1",
        "family": "packet-pressure",
        "name": "Packet Pressure I",
        "hq": 1,
        "desc": "Standard battle power +%",
        "effect": "Standard battle power +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 1,
        "col": 1,
        "tier": 1,
        "parents": [],
        "requirements": [],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hard-shell-1",
        "family": "hard-shell",
        "name": "Hard Shell I",
        "hq": 2,
        "desc": "Combat hull damage \u2212%",
        "effect": "Combat hull damage \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 2,
        "col": 0,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "capacitor-bank-1",
        "family": "capacitor-bank",
        "name": "Capacitor Bank I",
        "hq": 2,
        "desc": "Maximum shield +%",
        "effect": "Maximum shield +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 2,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hull-reserve-1",
        "family": "hull-reserve",
        "name": "Hull Reserve I",
        "hq": 3,
        "desc": "Maximum hull +%",
        "effect": "Maximum hull +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 3,
        "col": 1,
        "tier": 1,
        "parents": [
          1,
          2
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 2
          },
          {
            "index": 2,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "counterpulse-1",
        "family": "counterpulse",
        "name": "Counterpulse I",
        "hq": 4,
        "desc": "Combat shield damage \u2212%",
        "effect": "Combat shield damage \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 4,
        "col": 0,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "nova-array-1",
        "family": "nova-array",
        "name": "Nova Array I",
        "hq": 6,
        "desc": "Heart battle power +%",
        "effect": "Heart battle power +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 2,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "packet-pressure-2",
        "family": "packet-pressure",
        "name": "Packet Pressure II",
        "hq": 7,
        "desc": "Standard battle power +%",
        "effect": "Standard battle power +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 6,
        "col": 1,
        "tier": 2,
        "parents": [
          0,
          4,
          5
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 3
          },
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 5,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hard-shell-2",
        "family": "hard-shell",
        "name": "Hard Shell II",
        "hq": 8,
        "desc": "Combat hull damage \u2212%",
        "effect": "Combat hull damage \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 7,
        "col": 0,
        "tier": 2,
        "parents": [
          1,
          6
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "capacitor-bank-2",
        "family": "capacitor-bank",
        "name": "Capacitor Bank II",
        "hq": 8,
        "desc": "Maximum shield +%",
        "effect": "Maximum shield +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 2,
        "tier": 2,
        "parents": [
          2,
          6
        ],
        "requirements": [
          {
            "index": 2,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hull-reserve-2",
        "family": "hull-reserve",
        "name": "Hull Reserve II",
        "hq": 9,
        "desc": "Maximum hull +%",
        "effect": "Maximum hull +%",
        "maxRank": 4,
        "ranks": [
          2,
          3,
          4,
          6
        ],
        "row": 8,
        "col": 1,
        "tier": 2,
        "parents": [
          3,
          7,
          8
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 3
          },
          {
            "index": 7,
            "rank": 2
          },
          {
            "index": 8,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "counterpulse-2",
        "family": "counterpulse",
        "name": "Counterpulse II",
        "hq": 10,
        "desc": "Combat shield damage \u2212%",
        "effect": "Combat shield damage \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 9,
        "col": 0,
        "tier": 2,
        "parents": [
          4,
          9
        ],
        "requirements": [
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "nova-array-2",
        "family": "nova-array",
        "name": "Nova Array II",
        "hq": 12,
        "desc": "Heart battle power +%",
        "effect": "Heart battle power +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 2,
        "tier": 2,
        "parents": [
          5,
          9
        ],
        "requirements": [
          {
            "index": 5,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "packet-pressure-3",
        "family": "packet-pressure",
        "name": "Packet Pressure III",
        "hq": 14,
        "desc": "Standard battle power +%",
        "effect": "Standard battle power +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 11,
        "col": 1,
        "tier": 3,
        "parents": [
          6,
          10,
          11
        ],
        "requirements": [
          {
            "index": 6,
            "rank": 3
          },
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 11,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hard-shell-3",
        "family": "hard-shell",
        "name": "Hard Shell III",
        "hq": 15,
        "desc": "Combat hull damage \u2212%",
        "effect": "Combat hull damage \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 12,
        "col": 0,
        "tier": 3,
        "parents": [
          7,
          12
        ],
        "requirements": [
          {
            "index": 7,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "capacitor-bank-3",
        "family": "capacitor-bank",
        "name": "Capacitor Bank III",
        "hq": 15,
        "desc": "Maximum shield +%",
        "effect": "Maximum shield +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 2,
        "tier": 3,
        "parents": [
          8,
          12
        ],
        "requirements": [
          {
            "index": 8,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "hull-reserve-3",
        "family": "hull-reserve",
        "name": "Hull Reserve III",
        "hq": 16,
        "desc": "Maximum hull +%",
        "effect": "Maximum hull +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 13,
        "col": 1,
        "tier": 3,
        "parents": [
          9,
          13,
          14
        ],
        "requirements": [
          {
            "index": 9,
            "rank": 4
          },
          {
            "index": 13,
            "rank": 2
          },
          {
            "index": 14,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "counterpulse-3",
        "family": "counterpulse",
        "name": "Counterpulse III",
        "hq": 17,
        "desc": "Combat shield damage \u2212%",
        "effect": "Combat shield damage \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 14,
        "col": 0,
        "tier": 3,
        "parents": [
          10,
          15
        ],
        "requirements": [
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 2.5
      },
      {
        "id": "nova-array-3",
        "family": "nova-array",
        "name": "Nova Array III",
        "hq": 20,
        "desc": "Heart battle power +%",
        "effect": "Heart battle power +%",
        "maxRank": 5,
        "ranks": [
          2,
          4,
          5,
          7,
          9
        ],
        "row": 14,
        "col": 2,
        "tier": 3,
        "parents": [
          11,
          15
        ],
        "requirements": [
          {
            "index": 11,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 2.5
      }
    ]
  },
  {
    "id": "logistics",
    "name": "Map & Logistics",
    "art": "relay-module",
    "weight": 1.25,
    "nodes": [
      {
        "id": "lane-signal-1",
        "family": "lane-signal",
        "name": "Lane Signal I",
        "hq": 2,
        "desc": "Flight speed +%",
        "effect": "Flight speed +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 1,
        "col": 1,
        "tier": 1,
        "parents": [],
        "requirements": [],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "sensor-calibration-1",
        "family": "sensor-calibration",
        "name": "Sensor Calibration I",
        "hq": 3,
        "desc": "Scout work time \u2212%",
        "effect": "Scout work time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 0,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "cargo-compression-1",
        "family": "cargo-compression",
        "name": "Cargo Compression I",
        "hq": 3,
        "desc": "Cargo capacity +%",
        "effect": "Cargo capacity +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 2,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "relay-handoff-1",
        "family": "relay-handoff",
        "name": "Relay Handoff I",
        "hq": 4,
        "desc": "Gathering work time \u2212%",
        "effect": "Gathering work time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 3,
        "col": 1,
        "tier": 1,
        "parents": [
          1,
          2
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 2
          },
          {
            "index": 2,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "route-mapping-1",
        "family": "route-mapping",
        "name": "Route Mapping I",
        "hq": 5,
        "desc": "Fog revealed per scout +%",
        "effect": "Fog revealed per scout +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 0,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "emergency-recall-1",
        "family": "emergency-recall",
        "name": "Emergency Recall I",
        "hq": 7,
        "desc": "Recall journey time \u2212%",
        "effect": "Recall journey time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 2,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "lane-signal-2",
        "family": "lane-signal",
        "name": "Lane Signal II",
        "hq": 8,
        "desc": "Flight speed +%",
        "effect": "Flight speed +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 6,
        "col": 1,
        "tier": 2,
        "parents": [
          0,
          4,
          5
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 3
          },
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 5,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "sensor-calibration-2",
        "family": "sensor-calibration",
        "name": "Sensor Calibration II",
        "hq": 9,
        "desc": "Scout work time \u2212%",
        "effect": "Scout work time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 0,
        "tier": 2,
        "parents": [
          1,
          6
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "cargo-compression-2",
        "family": "cargo-compression",
        "name": "Cargo Compression II",
        "hq": 9,
        "desc": "Cargo capacity +%",
        "effect": "Cargo capacity +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 2,
        "tier": 2,
        "parents": [
          2,
          6
        ],
        "requirements": [
          {
            "index": 2,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "relay-handoff-2",
        "family": "relay-handoff",
        "name": "Relay Handoff II",
        "hq": 10,
        "desc": "Gathering work time \u2212%",
        "effect": "Gathering work time \u2212%",
        "maxRank": 4,
        "ranks": [
          2,
          3,
          4,
          6
        ],
        "row": 8,
        "col": 1,
        "tier": 2,
        "parents": [
          3,
          7,
          8
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 3
          },
          {
            "index": 7,
            "rank": 2
          },
          {
            "index": 8,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "route-mapping-2",
        "family": "route-mapping",
        "name": "Route Mapping II",
        "hq": 11,
        "desc": "Fog revealed per scout +%",
        "effect": "Fog revealed per scout +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 0,
        "tier": 2,
        "parents": [
          4,
          9
        ],
        "requirements": [
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "emergency-recall-2",
        "family": "emergency-recall",
        "name": "Emergency Recall II",
        "hq": 13,
        "desc": "Recall journey time \u2212%",
        "effect": "Recall journey time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 2,
        "tier": 2,
        "parents": [
          5,
          9
        ],
        "requirements": [
          {
            "index": 5,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "lane-signal-3",
        "family": "lane-signal",
        "name": "Lane Signal III",
        "hq": 15,
        "desc": "Flight speed +%",
        "effect": "Flight speed +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 11,
        "col": 1,
        "tier": 3,
        "parents": [
          6,
          10,
          11
        ],
        "requirements": [
          {
            "index": 6,
            "rank": 3
          },
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 11,
            "rank": 3
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "sensor-calibration-3",
        "family": "sensor-calibration",
        "name": "Sensor Calibration III",
        "hq": 16,
        "desc": "Scout work time \u2212%",
        "effect": "Scout work time \u2212%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 0,
        "tier": 3,
        "parents": [
          7,
          12
        ],
        "requirements": [
          {
            "index": 7,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 1
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "cargo-compression-3",
        "family": "cargo-compression",
        "name": "Cargo Compression III",
        "hq": 16,
        "desc": "Cargo capacity +%",
        "effect": "Cargo capacity +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 2,
        "tier": 3,
        "parents": [
          8,
          12
        ],
        "requirements": [
          {
            "index": 8,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "relay-handoff-3",
        "family": "relay-handoff",
        "name": "Relay Handoff III",
        "hq": 17,
        "desc": "Gathering work time \u2212%",
        "effect": "Gathering work time \u2212%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 13,
        "col": 1,
        "tier": 3,
        "parents": [
          9,
          13,
          14
        ],
        "requirements": [
          {
            "index": 9,
            "rank": 4
          },
          {
            "index": 13,
            "rank": 2
          },
          {
            "index": 14,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      },
      {
        "id": "route-mapping-3",
        "family": "route-mapping",
        "name": "Route Mapping III",
        "hq": 18,
        "desc": "Fog revealed per scout +%",
        "effect": "Fog revealed per scout +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 14,
        "col": 0,
        "tier": 3,
        "parents": [
          10,
          15
        ],
        "requirements": [
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.25
      },
      {
        "id": "emergency-recall-3",
        "family": "emergency-recall",
        "name": "Emergency Recall III",
        "hq": 20,
        "desc": "Recall journey time \u2212%",
        "effect": "Recall journey time \u2212%",
        "maxRank": 5,
        "ranks": [
          2,
          4,
          5,
          7,
          9
        ],
        "row": 14,
        "col": 2,
        "tier": 3,
        "parents": [
          11,
          15
        ],
        "requirements": [
          {
            "index": 11,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 2
          }
        ],
        "future": false,
        "weight": 1.25
      }
    ]
  },
  {
    "id": "alliance",
    "name": "Alliance",
    "art": "alliance-relay",
    "nodes": [
      {
        "id": "shared-grid-1",
        "family": "shared-grid",
        "name": "Shared Grid I",
        "hq": 5,
        "desc": "Alliance station production +%",
        "effect": "Alliance station production +%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 1,
        "col": 1,
        "tier": 1,
        "parents": [],
        "requirements": [],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "mutual-aid-1",
        "family": "mutual-aid",
        "name": "Mutual Aid I",
        "hq": 6,
        "desc": "Alliance assistance time \u2212%",
        "effect": "Alliance assistance time \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 2,
        "col": 0,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "relay-network-1",
        "family": "relay-network",
        "name": "Relay Network I",
        "hq": 6,
        "desc": "Alliance beacon range +%",
        "effect": "Alliance beacon range +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 2,
        "col": 2,
        "tier": 1,
        "parents": [
          0
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "alliance-storage-1",
        "family": "alliance-storage",
        "name": "Alliance Storage I",
        "hq": 7,
        "desc": "Shared alliance material capacity +%",
        "effect": "Shared alliance material capacity +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 3,
        "col": 1,
        "tier": 1,
        "parents": [
          1,
          2
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 2
          },
          {
            "index": 2,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "coalition-logistics-1",
        "family": "coalition-logistics",
        "name": "Coalition Logistics I",
        "hq": 8,
        "desc": "Alliance supply transport speed +%",
        "effect": "Alliance supply transport speed +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 0,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "bastion-pact-1",
        "family": "bastion-pact",
        "name": "Bastion Pact I",
        "hq": 10,
        "desc": "Alliance defense contribution +%",
        "effect": "Alliance defense contribution +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 4,
        "col": 2,
        "tier": 1,
        "parents": [
          3
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "shared-grid-2",
        "family": "shared-grid",
        "name": "Shared Grid II",
        "hq": 11,
        "desc": "Alliance station production +%",
        "effect": "Alliance station production +%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 6,
        "col": 1,
        "tier": 2,
        "parents": [
          0,
          4,
          5
        ],
        "requirements": [
          {
            "index": 0,
            "rank": 3
          },
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 5,
            "rank": 3
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "mutual-aid-2",
        "family": "mutual-aid",
        "name": "Mutual Aid II",
        "hq": 11,
        "desc": "Alliance assistance time \u2212%",
        "effect": "Alliance assistance time \u2212%",
        "maxRank": 3,
        "ranks": [
          1,
          2,
          3
        ],
        "row": 7,
        "col": 0,
        "tier": 2,
        "parents": [
          1,
          6
        ],
        "requirements": [
          {
            "index": 1,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "relay-network-2",
        "family": "relay-network",
        "name": "Relay Network II",
        "hq": 11,
        "desc": "Alliance beacon range +%",
        "effect": "Alliance beacon range +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 7,
        "col": 2,
        "tier": 2,
        "parents": [
          2,
          6
        ],
        "requirements": [
          {
            "index": 2,
            "rank": 3
          },
          {
            "index": 6,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "alliance-storage-2",
        "family": "alliance-storage",
        "name": "Alliance Storage II",
        "hq": 12,
        "desc": "Shared alliance material capacity +%",
        "effect": "Shared alliance material capacity +%",
        "maxRank": 4,
        "ranks": [
          2,
          3,
          4,
          6
        ],
        "row": 8,
        "col": 1,
        "tier": 2,
        "parents": [
          3,
          7,
          8
        ],
        "requirements": [
          {
            "index": 3,
            "rank": 3
          },
          {
            "index": 7,
            "rank": 2
          },
          {
            "index": 8,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "coalition-logistics-2",
        "family": "coalition-logistics",
        "name": "Coalition Logistics II",
        "hq": 13,
        "desc": "Alliance supply transport speed +%",
        "effect": "Alliance supply transport speed +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 0,
        "tier": 2,
        "parents": [
          4,
          9
        ],
        "requirements": [
          {
            "index": 4,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "bastion-pact-2",
        "family": "bastion-pact",
        "name": "Bastion Pact II",
        "hq": 15,
        "desc": "Alliance defense contribution +%",
        "effect": "Alliance defense contribution +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 9,
        "col": 2,
        "tier": 2,
        "parents": [
          5,
          9
        ],
        "requirements": [
          {
            "index": 5,
            "rank": 3
          },
          {
            "index": 9,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "shared-grid-3",
        "family": "shared-grid",
        "name": "Shared Grid III",
        "hq": 16,
        "desc": "Alliance station production +%",
        "effect": "Alliance station production +%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 11,
        "col": 1,
        "tier": 3,
        "parents": [
          6,
          10,
          11
        ],
        "requirements": [
          {
            "index": 6,
            "rank": 3
          },
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 11,
            "rank": 3
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "mutual-aid-3",
        "family": "mutual-aid",
        "name": "Mutual Aid III",
        "hq": 17,
        "desc": "Alliance assistance time \u2212%",
        "effect": "Alliance assistance time \u2212%",
        "maxRank": 3,
        "ranks": [
          2,
          4,
          6
        ],
        "row": 12,
        "col": 0,
        "tier": 3,
        "parents": [
          7,
          12
        ],
        "requirements": [
          {
            "index": 7,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "relay-network-3",
        "family": "relay-network",
        "name": "Relay Network III",
        "hq": 17,
        "desc": "Alliance beacon range +%",
        "effect": "Alliance beacon range +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 12,
        "col": 2,
        "tier": 3,
        "parents": [
          8,
          12
        ],
        "requirements": [
          {
            "index": 8,
            "rank": 3
          },
          {
            "index": 12,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "alliance-storage-3",
        "family": "alliance-storage",
        "name": "Alliance Storage III",
        "hq": 18,
        "desc": "Shared alliance material capacity +%",
        "effect": "Shared alliance material capacity +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 13,
        "col": 1,
        "tier": 3,
        "parents": [
          9,
          13,
          14
        ],
        "requirements": [
          {
            "index": 9,
            "rank": 4
          },
          {
            "index": 13,
            "rank": 2
          },
          {
            "index": 14,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "coalition-logistics-3",
        "family": "coalition-logistics",
        "name": "Coalition Logistics III",
        "hq": 19,
        "desc": "Alliance supply transport speed +%",
        "effect": "Alliance supply transport speed +%",
        "maxRank": 3,
        "ranks": [
          3,
          6,
          9
        ],
        "row": 14,
        "col": 0,
        "tier": 3,
        "parents": [
          10,
          15
        ],
        "requirements": [
          {
            "index": 10,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 1
          }
        ],
        "future": true,
        "weight": 1.6
      },
      {
        "id": "bastion-pact-3",
        "family": "bastion-pact",
        "name": "Bastion Pact III",
        "hq": 20,
        "desc": "Alliance defense contribution +%",
        "effect": "Alliance defense contribution +%",
        "maxRank": 5,
        "ranks": [
          2,
          4,
          5,
          7,
          9
        ],
        "row": 14,
        "col": 2,
        "tier": 3,
        "parents": [
          11,
          15
        ],
        "requirements": [
          {
            "index": 11,
            "rank": 3
          },
          {
            "index": 15,
            "rank": 2
          }
        ],
        "future": true,
        "weight": 1.6
      }
    ],
    "weight": 1.6
  }
];
