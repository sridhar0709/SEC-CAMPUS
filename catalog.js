export const catalog = {
  assessments: [...Array.from({length:7},(_,i)=>'Cycle Test '+(i+1)), 'Continuous Assessment Exam 1','Continuous Assessment Exam 2','Model Exam','Semester Result','Assignment 1','Assignment 2','Assignment 3'],
  "reportsTo": {
    "principal": "chairman", "special_officer": "chairman", "director": "chairman",
    "hod": "principal", "warden": "principal", "faculty": "hod", "student": "faculty"
  },
  "roles": {
    "special_officer": "Special Officer",
    "director": "Director",
    "student": "Student",
    "faculty": "Faculty",
    "hod": "Head of Department",
    "accounts": "Accounts",
    "office": "Academic office",
    "manager": "College manager",
    "principal": "Principal",
    "chairman": "Chairman",
    "admin": "System administrator",
    "library": "Library",
    "lab": "Lab staff",
    "placement": "Placement cell",
    "warden": "Hostel warden",
    "gate": "Gate staff",
    "guardian": "Guardian",
    "maintenance": "Maintenance"
  },
  "services": {
    "Supervisor review": ["College structure","student faculty hod warden principal special_officer director",[]],
    "Hostel gate pass": [
      "Residential life",
      "student",
      [
        [
          "Warden guardian call",
          "warden"
        ],
        [
          "Warden approval",
          "warden"
        ],
        [
          "Ready for checkout",
          "gate"
        ],
        [
          "Awaiting return",
          "gate"
        ]
      ]
    ],
    "Leave": [
      "Academics",
      "student faculty",
      [
        [
          "Department approval",
          "hod"
        ]
      ]
    ],
    "On-duty permission": [
      "Academics",
      "student",
      [
        [
          "Faculty review",
          "faculty"
        ],
        [
          "Department approval",
          "hod"
        ]
      ]
    ],
    "Attendance correction": [
      "Academics",
      "student",
      [
        [
          "Faculty review",
          "faculty"
        ],
        [
          "Department approval",
          "hod"
        ]
      ]
    ],
    "Mark review": [
      "Academics",
      "student",
      [
        [
          "Faculty review",
          "faculty"
        ],
        [
          "Department approval",
          "hod"
        ]
      ]
    ],
    "Profile correction": [
      "Student services",
      "student faculty",
      [
        [
          "Verify official record",
          "office"
        ]
      ]
    ],
    "Bonafide certificate": [
      "Student services",
      "student",
      [
        [
          "Verify enrollment",
          "office"
        ],
        [
          "Authorize certificate",
          "principal"
        ]
      ]
    ],
    "No-dues clearance": [
      "Student services",
      "student",
      [
        [
          "Library clearance",
          "library"
        ],
        [
          "Accounts clearance",
          "accounts"
        ],
        [
          "Department clearance",
          "hod"
        ]
      ]
    ],
    "Scholarship": [
      "Finance",
      "student",
      [
        [
          "Document review",
          "office"
        ],
        [
          "Financial review",
          "accounts"
        ]
      ]
    ],
    "Fee concession": [
      "Finance",
      "student",
      [
        [
          "Document review",
          "office"
        ],
        [
          "Approve amount",
          "principal"
        ],
        [
          "Apply concession",
          "accounts"
        ]
      ]
    ],
    "Fee discrepancy": [
      "Finance",
      "student accounts",
      [
        [
          "Reconcile payment",
          "accounts"
        ],
        [
          "Review reconciliation",
          "manager"
        ]
      ]
    ],
    "Complaint": [
      "Campus services",
      "student faculty office",
      [
        [
          "Triage",
          "manager"
        ],
        [
          "Resolve issue",
          "maintenance"
        ]
      ]
    ],
    "Maintenance": [
      "Campus services",
      "student faculty lab office",
      [
        [
          "Review repair",
          "maintenance"
        ],
        [
          "Confirm resolution",
          "manager"
        ]
      ]
    ],
    "Purchase request": [
      "Campus services",
      "faculty lab office library",
      [
        [
          "Review quotation",
          "manager"
        ],
        [
          "Authorize funds",
          "accounts"
        ],
        [
          "Confirm delivery",
          "manager"
        ]
      ]
    ],
    "Room booking": [
      "Campus services",
      "faculty student hod",
      [
        [
          "Confirm booking",
          "office"
        ]
      ]
    ],
    "Faculty substitution": [
      "Academics",
      "faculty hod",
      [
        [
          "Assign substitute",
          "hod"
        ]
      ]
    ],
    "Book reservation": [
      "Library",
      "student faculty",
      [
        [
          "Issue book",
          "library"
        ],
        [
          "Receive return",
          "library"
        ]
      ]
    ],
    "Equipment loan": [
      "Laboratories",
      "student faculty",
      [
        [
          "Issue equipment",
          "lab"
        ],
        [
          "Receive return",
          "lab"
        ]
      ]
    ],
    "Equipment fault": [
      "Laboratories",
      "student faculty lab",
      [
        [
          "Inspect equipment",
          "lab"
        ],
        [
          "Confirm repair",
          "maintenance"
        ]
      ]
    ],
    "Placement application": [
      "Careers",
      "student",
      [
        [
          "Check eligibility",
          "placement"
        ],
        [
          "Record outcome",
          "placement"
        ]
      ]
    ],
    "Internship application": [
      "Careers",
      "student",
      [
        [
          "Check eligibility",
          "placement"
        ],
        [
          "Record outcome",
          "placement"
        ]
      ]
    ],
    "Event RSVP": [
      "Campus life",
      "student faculty",
      [
        [
          "Confirm registration",
          "office"
        ]
      ]
    ],
    "Club membership": [
      "Campus life",
      "student",
      [
        [
          "Confirm membership",
          "office"
        ]
      ]
    ],
    "Hall ticket": [
      "Academics",
      "student",
      [
        [
          "Verify exam registration",
          "office"
        ]
      ]
    ]
  },
  "publications": {
    "Notice": "faculty hod office principal manager",
    "Class schedule": "office hod",
    "Exam schedule": "office hod",
    "Library book": "library",
    "Lab equipment": "lab",
    "Placement": "placement",
    "Internship": "placement",
    "Club": "office",
    "Event": "office",
    "Room": "office",
    "Official form": "office manager"
  },
  "linked": {
    "Book reservation": "Library book",
    "Equipment loan": "Lab equipment",
    "Equipment fault": "Lab equipment",
    "Placement application": "Placement",
    "Internship application": "Internship",
    "Event RSVP": "Event",
    "Club membership": "Club",
    "Room booking": "Room",
    "Hall ticket": "Exam schedule"
  }
};