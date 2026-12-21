// Foundation data only: approved trees without legacy UI or old game-save access.
export const branches=[
  {
    "id": "economy",
    "name": "Economy",
    "art": "instant-compile",
    "nodes": [
      {
        "id": "yield",
        "name": "Harvest Protocol",
        "hq": 2,
        "desc": "+12% HQ production per rank.",
        "cost": [
          80,
          55,
          4
        ],
        "row": 0,
        "col": 1,
        "parents": []
      },
      {
        "id": "deep-salvage",
        "name": "Deep Salvage",
        "hq": 4,
        "desc": "+8% mining yield.",
        "cost": [
          83,
          61,
          5
        ],
        "row": 1,
        "col": 0,
        "parents": [
          0
        ]
      },
      {
        "id": "isotope-separation",
        "name": "Isotope Separation",
        "hq": 7,
        "desc": "Improves mining yield.",
        "cost": [
          119,
          88,
          7
        ],
        "row": 1,
        "col": 1,
        "parents": [
          0
        ]
      },
      {
        "id": "alloy-recycling",
        "name": "Alloy Recycling",
        "hq": 10,
        "desc": "+8% HQ resource production.",
        "cost": [
          155,
          115,
          10
        ],
        "row": 1,
        "col": 2,
        "parents": [
          0
        ]
      },
      {
        "id": "quantum-refining",
        "name": "Quantum Refining",
        "hq": 13,
        "desc": "+12% mining yield.",
        "cost": [
          191,
          142,
          13
        ],
        "row": 2,
        "col": 1,
        "parents": [
          1,
          2,
          3
        ]
      },
      {
        "id": "zero-waste-fabrication",
        "name": "Zero-Waste Fabrication",
        "hq": 16,
        "desc": "Improves HQ production.",
        "cost": [
          227,
          169,
          15
        ],
        "row": 3,
        "col": 0,
        "parents": [
          4
        ]
      },
      {
        "id": "closed-loop",
        "name": "Closed-Loop Foundry",
        "hq": 20,
        "desc": "+15% HQ resource production.",
        "cost": [
          275,
          205,
          19
        ],
        "row": 3,
        "col": 2,
        "parents": [
          4
        ]
      }
    ]
  },
  {
    "id": "defense",
    "name": "Shield Systems",
    "art": "shield-module",
    "nodes": [
      {
        "id": "stealth",
        "name": "Traffic Masking",
        "hq": 1,
        "desc": "Protects one more virus from losses per rank.",
        "cost": [
          65,
          45,
          3
        ],
        "row": 0,
        "col": 1,
        "parents": []
      },
      {
        "id": "hard-shell",
        "name": "Hard Shell",
        "hq": 6,
        "desc": "+8% reinforcement power.",
        "cost": [
          107,
          79,
          7
        ],
        "row": 1,
        "col": 0,
        "parents": [
          0
        ]
      },
      {
        "id": "counterpulse",
        "name": "Counterpulse",
        "hq": 8,
        "desc": "Improves reinforcement power.",
        "cost": [
          131,
          97,
          8
        ],
        "row": 1,
        "col": 1,
        "parents": [
          0
        ]
      },
      {
        "id": "recovery-mesh",
        "name": "Recovery Mesh",
        "hq": 11,
        "desc": "Protects one extra virus from losses.",
        "cost": [
          167,
          124,
          11
        ],
        "row": 1,
        "col": 2,
        "parents": [
          0
        ]
      },
      {
        "id": "shield-lattice",
        "name": "Shield Lattice",
        "hq": 15,
        "desc": "+12% reinforcement power.",
        "cost": [
          215,
          160,
          14
        ],
        "row": 2,
        "col": 1,
        "parents": [
          1,
          2,
          3
        ]
      },
      {
        "id": "reserve-firewall",
        "name": "Reserve Firewall",
        "hq": 17,
        "desc": "Improves reinforcement power.",
        "cost": [
          239,
          178,
          16
        ],
        "row": 3,
        "col": 0,
        "parents": [
          4
        ]
      },
      {
        "id": "aegis-relay",
        "name": "Aegis Relay",
        "hq": 19,
        "desc": "Protects one extra virus from losses.",
        "cost": [
          263,
          196,
          18
        ],
        "row": 3,
        "col": 2,
        "parents": [
          4
        ]
      }
    ]
  },
  {
    "id": "attack",
    "name": "Attack",
    "art": "hull-module",
    "nodes": [
      {
        "id": "pressure",
        "name": "Packet Pressure",
        "hq": 1,
        "desc": "+12% standard battle power per rank. Prestige network battles use a smaller capped bonus.",
        "cost": [
          55,
          35,
          2
        ],
        "row": 0,
        "col": 1,
        "parents": []
      },
      {
        "id": "breach-array",
        "name": "Breach Array",
        "hq": 5,
        "desc": "+5% infiltration power.",
        "cost": [
          95,
          70,
          6
        ],
        "row": 1,
        "col": 0,
        "parents": [
          0
        ]
      },
      {
        "id": "surge-capacitors",
        "name": "Surge Capacitors",
        "hq": 7,
        "desc": "Improves infiltration power.",
        "cost": [
          119,
          88,
          7
        ],
        "row": 1,
        "col": 1,
        "parents": [
          0
        ]
      },
      {
        "id": "cache-recovery",
        "name": "Cache Recovery",
        "hq": 9,
        "desc": "+8% victory loot.",
        "cost": [
          143,
          106,
          9
        ],
        "row": 1,
        "col": 2,
        "parents": [
          0
        ]
      },
      {
        "id": "phase-lance",
        "name": "Phase Lance",
        "hq": 14,
        "desc": "+8% infiltration power.",
        "cost": [
          203,
          151,
          13
        ],
        "row": 2,
        "col": 1,
        "parents": [
          1,
          2,
          3
        ]
      },
      {
        "id": "terminal-overload",
        "name": "Terminal Overload",
        "hq": 16,
        "desc": "Improves victory loot.",
        "cost": [
          227,
          169,
          15
        ],
        "row": 3,
        "col": 0,
        "parents": [
          4
        ]
      },
      {
        "id": "nova-array",
        "name": "Nova Array",
        "hq": 18,
        "desc": "+10% infiltration power.",
        "cost": [
          251,
          187,
          17
        ],
        "row": 3,
        "col": 2,
        "parents": [
          4
        ]
      }
    ]
  },
  {
    "id": "logistics",
    "name": "Logistics",
    "art": "relay-module",
    "nodes": [
      {
        "id": "lane-signal",
        "name": "Lane Signal",
        "hq": 3,
        "desc": "+8% march speed.",
        "cost": [
          71,
          52,
          4
        ],
        "row": 0,
        "col": 1,
        "parents": []
      },
      {
        "id": "relay-handoff",
        "name": "Relay Handoff",
        "hq": 5,
        "desc": "Improves march speed.",
        "cost": [
          95,
          70,
          6
        ],
        "row": 1,
        "col": 0,
        "parents": [
          0
        ]
      },
      {
        "id": "parallel-dispatch",
        "name": "Parallel Dispatch",
        "hq": 8,
        "desc": "+1 simultaneous march slot.",
        "cost": [
          131,
          97,
          8
        ],
        "row": 1,
        "col": 1,
        "parents": [
          0
        ]
      },
      {
        "id": "vector-routing",
        "name": "Vector Routing",
        "hq": 12,
        "desc": "+10% march speed.",
        "cost": [
          179,
          133,
          12
        ],
        "row": 1,
        "col": 2,
        "parents": [
          0
        ]
      },
      {
        "id": "slipstream-corridor",
        "name": "Slipstream Corridor",
        "hq": 15,
        "desc": "Improves march speed.",
        "cost": [
          215,
          160,
          14
        ],
        "row": 2,
        "col": 1,
        "parents": [
          1,
          2,
          3
        ]
      },
      {
        "id": "orbital-guide",
        "name": "Orbital Guide",
        "hq": 17,
        "desc": "+12% march speed.",
        "cost": [
          239,
          178,
          16
        ],
        "row": 3,
        "col": 0,
        "parents": [
          4
        ]
      },
      {
        "id": "fleet-command",
        "name": "Fleet Command",
        "hq": 20,
        "desc": "+1 simultaneous march slot.",
        "cost": [
          275,
          205,
          19
        ],
        "row": 3,
        "col": 2,
        "parents": [
          4
        ]
      }
    ]
  },
  {
    "id": "alliance",
    "name": "Alliance",
    "art": "alliance-relay",
    "nodes": [
      {
        "id": "shared-grid",
        "name": "Shared Grid",
        "hq": 7,
        "desc": "+8% HQ production while in an alliance.",
        "cost": [
          119,
          88,
          7
        ],
        "row": 0,
        "col": 1,
        "parents": []
      },
      {
        "id": "mutual-aid",
        "name": "Mutual Aid",
        "hq": 16,
        "desc": "+10% reinforcement power while in an alliance.",
        "cost": [
          227,
          169,
          15
        ],
        "row": 1,
        "col": 1,
        "parents": [
          0
        ]
      }
    ]
  }
];
