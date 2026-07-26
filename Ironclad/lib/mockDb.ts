import fs from "fs";
import path from "path";

const MOCK_DB_PATH = path.join(process.cwd(), "prisma", "mock_db.json");

// Define TypeScript interfaces for our database structure
export interface MockUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockWorkspace {
  id: string;
  name: string;
  description?: string | null;
  ownerId: string;
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MockBoard {
  id: string;
  workspaceId: string;
  title: string;
  background: string;
  visibility: string;
  archived: boolean;
  createdAt: string;
}

export interface MockList {
  id: string;
  boardId: string;
  title: string;
  position: number;
}

export interface MockCard {
  id: string;
  listId: string;
  title: string;
  description?: string | null;
  position: number;
  labels: string[];
  memberIds: string[];
  dueDate?: string | null;
  archived: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MockChecklistItem {
  id: string;
  cardId: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface MockComment {
  id: string;
  cardId: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface MockAttachment {
  id: string;
  cardId: string;
  filename: string;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export interface MockNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  description: string;
  read: boolean;
  createdAt: string;
}

export interface MockActivity {
  id: string;
  cardId: string;
  userId: string;
  action: string;
  metadata: string;
  createdAt: string;
}

export interface MockDbSchema {
  users: MockUser[];
  workspaces: MockWorkspace[];
  boards: MockBoard[];
  lists: MockList[];
  cards: MockCard[];
  checklistItems: MockChecklistItem[];
  comments: MockComment[];
  attachments: MockAttachment[];
  notifications: MockNotification[];
  activities: MockActivity[];
}

// Default initial data for seed representation
const initialDb: MockDbSchema = {
  users: [
    {
      id: "60c72b2f9b1d8e25a8e3d001",
      name: "Tony Stark",
      email: "tony@starkindustries.com",
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=Tony",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d002",
      name: "Bruce Banner",
      email: "bruce@avengers.org",
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=Bruce",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d003",
      name: "Natasha Romanoff",
      email: "natasha@shield.gov",
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=Natasha",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ],
  workspaces: [
    {
      id: "60c72b2f9b1d8e25a8e3d011",
      name: "Stark R&D",
      description: "Development of Mark LXXXV Armor systems and clean energy core.",
      ownerId: "60c72b2f9b1d8e25a8e3d001",
      memberIds: ["60c72b2f9b1d8e25a8e3d001", "60c72b2f9b1d8e25a8e3d002"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d012",
      name: "Avengers Operations",
      description: "Tactical defense coordination and logistics.",
      ownerId: "60c72b2f9b1d8e25a8e3d001",
      memberIds: ["60c72b2f9b1d8e25a8e3d001", "60c72b2f9b1d8e25a8e3d002", "60c72b2f9b1d8e25a8e3d003"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ],
  boards: [
    {
      id: "60c72b2f9b1d8e25a8e3d021",
      workspaceId: "60c72b2f9b1d8e25a8e3d011",
      title: "Mark 85 Upgrades",
      background: "#111111",
      visibility: "private",
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d022",
      workspaceId: "60c72b2f9b1d8e25a8e3d011",
      title: "Arc Reactor V2",
      background: "#1565C0",
      visibility: "private",
      archived: false,
      createdAt: new Date().toISOString(),
    }
  ],
  lists: [
    {
      id: "60c72b2f9b1d8e25a8e3d031",
      boardId: "60c72b2f9b1d8e25a8e3d021",
      title: "Todo",
      position: 1000,
    },
    {
      id: "60c72b2f9b1d8e25a8e3d032",
      boardId: "60c72b2f9b1d8e25a8e3d021",
      title: "Doing",
      position: 2000,
    },
    {
      id: "60c72b2f9b1d8e25a8e3d033",
      boardId: "60c72b2f9b1d8e25a8e3d021",
      title: "Testing",
      position: 3000,
    },
    {
      id: "60c72b2f9b1d8e25a8e3d034",
      boardId: "60c72b2f9b1d8e25a8e3d021",
      title: "Done",
      position: 4000,
    }
  ],
  cards: [
    {
      id: "60c72b2f9b1d8e25a8e3d041",
      listId: "60c72b2f9b1d8e25a8e3d031",
      title: "Optimize nano-particle storage density",
      description: "Increase compression ratios so armor deployment occurs under 1.2 seconds.",
      position: 1000,
      labels: ["Urgent", "Research"],
      memberIds: ["60c72b2f9b1d8e25a8e3d001"],
      dueDate: new Date(Date.now() + 86400000 * 2).toISOString(), // 2 days from now
      archived: false,
      createdBy: "60c72b2f9b1d8e25a8e3d001",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d042",
      listId: "60c72b2f9b1d8e25a8e3d032",
      title: "Recalibrate repulsor field output stability",
      description: "Check fluctuations above 100% capacity.",
      position: 1000,
      labels: ["Bug"],
      memberIds: ["60c72b2f9b1d8e25a8e3d002"],
      dueDate: new Date(Date.now() - 86400000).toISOString(), // Overdue by 1 day
      archived: false,
      createdBy: "60c72b2f9b1d8e25a8e3d001",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d043",
      listId: "60c72b2f9b1d8e25a8e3d034",
      title: "Design backup thruster systems",
      description: "Implement simple solid-state propulsion system in case flight stabilizers fail.",
      position: 1000,
      labels: ["Feature"],
      memberIds: ["60c72b2f9b1d8e25a8e3d001", "60c72b2f9b1d8e25a8e3d002"],
      dueDate: null,
      archived: false,
      createdBy: "60c72b2f9b1d8e25a8e3d001",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ],
  checklistItems: [
    {
      id: "60c72b2f9b1d8e25a8e3d051",
      cardId: "60c72b2f9b1d8e25a8e3d041",
      title: "Model simulation with carbon lattices",
      completed: true,
      position: 1000,
    },
    {
      id: "60c72b2f9b1d8e25a8e3d052",
      cardId: "60c72b2f9b1d8e25a8e3d041",
      title: "Synthesize vibranium isotope core",
      completed: false,
      position: 2000,
    }
  ],
  comments: [
    {
      id: "60c72b2f9b1d8e25a8e3d061",
      cardId: "60c72b2f9b1d8e25a8e3d042",
      userId: "60c72b2f9b1d8e25a8e3d001",
      content: "Bruce, did you look at the gamma spike during calibration?",
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: "60c72b2f9b1d8e25a8e3d062",
      cardId: "60c72b2f9b1d8e25a8e3d042",
      userId: "60c72b2f9b1d8e25a8e3d002",
      content: "Yes, it stabilizes when we damp the resonance at 4.2Hz.",
      createdAt: new Date(Date.now() - 1800000).toISOString(),
    }
  ],
  attachments: [
    {
      id: "60c72b2f9b1d8e25a8e3d071",
      cardId: "60c72b2f9b1d8e25a8e3d042",
      filename: "repulsor_log.txt",
      url: "#",
      uploadedBy: "60c72b2f9b1d8e25a8e3d002",
      createdAt: new Date().toISOString(),
    }
  ],
  notifications: [
    {
      id: "60c72b2f9b1d8e25a8e3d081",
      userId: "60c72b2f9b1d8e25a8e3d001",
      type: "comment",
      title: "New Comment",
      description: "Bruce Banner commented on Recalibrate repulsor field output stability",
      read: false,
      createdAt: new Date().toISOString(),
    }
  ],
  activities: [
    {
      id: "60c72b2f9b1d8e25a8e3d091",
      cardId: "60c72b2f9b1d8e25a8e3d042",
      userId: "60c72b2f9b1d8e25a8e3d001",
      action: "assigned",
      metadata: JSON.stringify({ member: "Bruce Banner" }),
      createdAt: new Date(Date.now() - 7200000).toISOString(),
    }
  ]
};

// Check if database URL is a mock indicator
export function checkDbConnection(): boolean {
  const url = process.env.DATABASE_URL || "";
  if (!url || url.includes("localhost:27017") || url.includes("PLACEHOLDER") || url.includes("example.com")) {
    return false; // Fallback to mock db
  }
  return true; // Use Prisma
}

export class MockDb {
  private static readRaw(): MockDbSchema {
    try {
      if (!fs.existsSync(MOCK_DB_PATH)) {
        // Create the directory if it doesn't exist
        const dir = path.dirname(MOCK_DB_PATH);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(initialDb, null, 2));
        return initialDb;
      }
      const raw = fs.readFileSync(MOCK_DB_PATH, "utf-8");
      return JSON.parse(raw);
    } catch (e) {
      console.error("Error reading mock DB:", e);
      return initialDb;
    }
  }

  private static writeRaw(data: MockDbSchema): void {
    try {
      fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error("Error writing mock DB:", e);
    }
  }

  public static get(): MockDbSchema {
    return this.readRaw();
  }

  public static update(updater: (data: MockDbSchema) => void): MockDbSchema {
    const data = this.readRaw();
    updater(data);
    this.writeRaw(data);
    return data;
  }

  public static generateId(): string {
    // Generate a valid 24-character hexadecimal MongoDB ObjectId string
    const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
    const machine = Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
    const pid = Math.floor(Math.random() * 65535).toString(16).padStart(4, "0");
    const increment = Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
    return (timestamp + machine + pid + increment).substring(0, 24);
  }
}
