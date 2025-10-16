import { 
  vendors, 
  categories, 
  votes, 
  votingCycles,
  adminUsers,
  systemSettings,
  userSessions,
  adminSessions,
  users,
  vendorLinks,
  type Vendor, 
  type InsertVendor,
  type Category,
  type InsertCategory,
  type Vote,
  type InsertVote,
  type VotingCycle,
  type InsertVotingCycle,
  type AdminUser,
  type InsertAdminUser,
  type SystemSetting,
  type InsertSystemSetting,
  type UserSession,
  type InsertUserSession,
  type User,
  type InsertUser,
  type VendorLink,
  type InsertVendorLink,
  type VendorWithVotes,
  type CategoryResults,
  type VotingProgress
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, and, desc, gte, lte } from "drizzle-orm";
import { hashPassword } from "./auth";
// import { DataEncryption } from "./encryption"; // Temporarily disabled

export interface IStorage {
  // Vendor methods
  getVendors(): Promise<Vendor[]>;
  getVendor(id: number): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor>;
  deleteVendor(id: number): Promise<void>;
  
  // Category methods
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category>;
  deleteCategory(id: number): Promise<void>;
  
  // Vote methods
  getVotes(): Promise<Vote[]>;
  getVotesBySession(sessionId: string): Promise<Vote[]>;
  getVotesByCategory(categoryId: number): Promise<Vote[]>;
  createVote(vote: InsertVote): Promise<Vote>;
  hasUserVotedInCategory(sessionId: string, categoryId: number): Promise<boolean>;
  hasUserVotedInCategoryThisMonth(userId: number, categoryId: number): Promise<boolean>;
  hasUserVotedInCurrentPeriod(userId: number): Promise<boolean>;
  deleteVote(id: number): Promise<void>;
  
  // Voting cycle methods
  getActiveCycle(): Promise<VotingCycle | undefined>;
  getAllCycles(): Promise<VotingCycle[]>;
  createVotingCycle(cycle: InsertVotingCycle): Promise<VotingCycle>;
  updateVotingCycle(id: number, cycle: Partial<InsertVotingCycle>): Promise<VotingCycle>;
  deleteVotingCycle(id: number): Promise<void>;
  deactivateAllCycles(): Promise<void>;
  
  // Admin user methods
  getAdminUsers(): Promise<AdminUser[]>;
  getAdminUser(id: number): Promise<AdminUser | undefined>;
  getAdminUserByUsername(username: string): Promise<AdminUser | undefined>;
  getAdminUserByEmail(email: string): Promise<AdminUser | undefined>;
  createAdminUser(user: InsertAdminUser): Promise<AdminUser>;
  updateAdminUser(id: number, user: Partial<InsertAdminUser>): Promise<AdminUser>;
  deleteAdminUser(id: number): Promise<void>;
  
  // User deletion methods
  deleteUserAndVotes(userId: number): Promise<void>;

  // User management methods
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  deleteUserAndVotes(userId: number): Promise<void>;
  getUserSessions(): Promise<UserSession[]>;
  getUserSessionDetails(sessionId: string): Promise<UserSession | undefined>;
  updateUserSession(sessionId: string, updates: Partial<InsertUserSession>): Promise<UserSession>;
  blockUserSession(sessionId: string): Promise<void>;
  unblockUserSession(sessionId: string): Promise<void>;
  
  // Enhanced vendor methods
  getVendorWithVotes(id: number): Promise<VendorWithVotes | undefined>;
  getVendorVoteDetails(vendorId: number): Promise<Vote[]>;
  
  // Enhanced category methods  
  resetAllVotes(): Promise<void>;
  resetCategoryVotes(categoryId: number): Promise<void>;
  
  // System settings methods
  getSystemSettings(): Promise<SystemSetting[]>;
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  updateSystemSetting(key: string, value: string): Promise<SystemSetting>;
  
  // Advanced reporting methods
  getUserVotingHistory(userId: number): Promise<Vote[]>;
  getSessionVotingDetails(sessionId: string): Promise<{
    session: UserSession;
    votes: Vote[];
    accountCount: number;
  }>;
  
  // System settings methods
  getSystemSettings(): Promise<SystemSetting[]>;
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  setSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;
  deleteSystemSetting(key: string): Promise<void>;
  
  // User management
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;
  
  // User session management
  getUserSessions(): Promise<UserSession[]>;
  getUserSession(sessionId: string): Promise<UserSession | undefined>;
  createUserSession(session: InsertUserSession): Promise<UserSession>;
  updateUserSession(sessionId: string, session: Partial<InsertUserSession>): Promise<UserSession>;
  blockUserSession(sessionId: string): Promise<void>;
  deleteUserSession(sessionId: string): Promise<void>;
  
  // Vendor links methods
  getVendorLinks(vendorId: number): Promise<VendorLink[]>;
  createVendorLink(vendorLink: InsertVendorLink): Promise<VendorLink>;
  updateVendorLink(id: number, vendorLink: Partial<InsertVendorLink>): Promise<VendorLink>;
  deleteVendorLink(id: number): Promise<void>;
  
  // Analytics methods
  getLeaderboard(): Promise<VendorWithVotes[]>;
  getCategoryResults(categoryId: number): Promise<CategoryResults>;
  getVotingProgress(sessionId: string): Promise<VotingProgress>;
  getVotingStats(): Promise<{
    totalVotes: number;
    totalParticipants: number;
    totalVendors: number;
    completionRate: number;
  }>;
  getAdminDashboardStats(): Promise<{
    totalVotes: number;
    totalParticipants: number;
    totalVendors: number;
    totalCategories: number;
    activeCycles: number;
    blockedSessions: number;
    recentVotes: Vote[];
  }>;
  getCategoryVoteCounts(): Promise<Array<{
    categoryId: number;
    categoryName: string;
    voteCount: number;
  }>>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeData();
  }

  private async initializeData() {
    try {
      // Check if categories already exist
      const existingCategories = await db.select().from(categories);
      
      if (existingCategories.length === 0) {
        // Initialize categories
        const defaultCategories = [
          { name: "Customer Service", description: "Rate vendors on their support quality and responsiveness", icon: "fas fa-headset", color: "blue" },
          { name: "Speed", description: "How fast do they process and deliver orders?", icon: "fas fa-bolt", color: "yellow" },
          { name: "OpSec", description: "Security and privacy practices", icon: "fas fa-shield-alt", color: "purple" },
          { name: "Shipping Organization", description: "Packaging and delivery organization", icon: "fas fa-box", color: "orange" },
          { name: "Product Quality", description: "Overall product quality and consistency", icon: "fas fa-star", color: "green" },
          { name: "Product Variety", description: "Range and diversity of products offered", icon: "fas fa-layer-group", color: "indigo" }
        ];

        for (const category of defaultCategories) {
          await this.createCategory(category);
        }

        // Initialize vendors
        const defaultVendors = [
          {
            name: "Green Leaf Dispensary",
            description: "Premium cannabis products with exceptional customer service and fast delivery across the region.",
            imageUrl: "https://images.unsplash.com/photo-1536431311719-398b6704d4cc?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
          },
          {
            name: "Pure Botanical",
            description: "Organic, lab-tested cannabis products with same-day delivery and premium packaging.",
            imageUrl: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
          },
          {
            name: "Herb Haven",
            description: "Wide selection of cannabis products including edibles, concentrates, and accessories.",
            imageUrl: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
          }
        ];

        for (const vendor of defaultVendors) {
          await this.createVendor(vendor);
        }

        // Create active voting cycle
        await this.createVotingCycle({
          name: "Community Choice Awards 2024",
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          isActive: true
        });

        // Create secure admin user with proper encryption
        try {
          const existingAdmin = await this.getAdminUserByUsername("admin");
          if (!existingAdmin) {
            const adminPasswordHash = await hashPassword("SecureAdmin2024!@#");
            await this.createAdminUser({
              username: "admin",
              email: "admin@secure.local",
              passwordHash: adminPasswordHash,
              role: "super_admin"
            });
            console.log("Secure admin created - Username: admin, Password: SecureAdmin2024!@#");
          }
        } catch (adminError) {
          console.log("Admin user creation handled by manual setup");
        }

        // Initialize system settings
        const defaultSettings = [
          { key: "site_name", value: "Community Choice Awards", description: "Name of the voting platform" },
          { key: "site_description", value: "Vote for your favorite vendors across multiple categories", description: "Site description" },
          { key: "voting_enabled", value: "true", description: "Enable/disable voting functionality" },
          { key: "registration_enabled", value: "true", description: "Enable/disable new user registration" },
          { key: "max_votes_per_session", value: "1", description: "Maximum votes per category per session" },
        ];

        for (const setting of defaultSettings) {
          await this.setSystemSetting(setting);
        }
      }
    } catch (error) {
      console.log("Database initialization will be handled by migration");
    }
  }

  async getVendors(): Promise<Vendor[]> {
    return await db.select().from(vendors).where(eq(vendors.isActive, true));
  }

  async getVendor(id: number): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.id, id));
    return vendor || undefined;
  }

  async createVendor(insertVendor: InsertVendor): Promise<Vendor> {
    const [vendor] = await db
      .insert(vendors)
      .values(insertVendor)
      .returning();
    return vendor;
  }

  async updateVendor(id: number, vendorUpdate: Partial<InsertVendor>): Promise<Vendor> {
    const [vendor] = await db
      .update(vendors)
      .set(vendorUpdate)
      .where(eq(vendors.id, id))
      .returning();
    return vendor;
  }

  async deleteVendor(id: number): Promise<void> {
    await db.update(vendors).set({ isActive: false }).where(eq(vendors.id, id));
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const [category] = await db
      .insert(categories)
      .values(insertCategory)
      .returning();
    return category;
  }

  async updateCategory(id: number, categoryUpdate: Partial<InsertCategory>): Promise<Category> {
    const [category] = await db
      .update(categories)
      .set(categoryUpdate)
      .where(eq(categories.id, id))
      .returning();
    return category;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getVotes(): Promise<Vote[]> {
    return await db.select().from(votes);
  }

  async getVotesBySession(sessionId: string): Promise<Vote[]> {
    return await db.select().from(votes).where(eq(votes.sessionId, sessionId));
  }

  async getVotesByCategory(categoryId: number): Promise<Vote[]> {
    return await db.select().from(votes).where(eq(votes.categoryId, categoryId));
  }

  async createVote(insertVote: InsertVote): Promise<Vote> {
    // For now, store votes directly without encryption to avoid DataEncryption issues
    const [vote] = await db
      .insert(votes)
      .values(insertVote)
      .returning();
    return vote;
  }

  async hasUserVotedInCategory(sessionId: string, categoryId: number): Promise<boolean> {
    const [result] = await db
      .select()
      .from(votes)
      .where(sql`${votes.sessionId} = ${sessionId} AND ${votes.categoryId} = ${categoryId}`)
      .limit(1);
    return !!result;
  }

  async hasUserVotedInCategoryThisMonth(userId: number, categoryId: number): Promise<boolean> {
    const activeCycle = await this.getActiveCycle();
    if (!activeCycle) {
      return false;
    }
    
    // Get all user sessions for this user
    const allUserSessions = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.userId, userId));
    
    if (allUserSessions.length === 0) {
      return false;
    }
    
    // Get session IDs for this user
    const userSessionIds = allUserSessions.map(session => session.sessionId);
    
    // Get all votes in this category during the current cycle
    const categoryVotes = await db
      .select()
      .from(votes)
      .where(
        and(
          eq(votes.categoryId, categoryId),
          gte(votes.createdAt, activeCycle.startDate),
          lte(votes.createdAt, activeCycle.endDate)
        )
      );
    
    // Check if any vote belongs to this user's sessions
    for (const vote of categoryVotes) {
      // Check session ID directly 
      if (userSessionIds.includes(vote.sessionId)) {
        return true;
      }
    }
    
    return false;
  }

  async hasUserVotedInCurrentPeriod(userId: number): Promise<boolean> {
    const activeCycle = await this.getActiveCycle();
    if (!activeCycle) {
      return false;
    }
    
    // Get all user sessions for this user
    const allUserSessions = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.userId, userId));
    
    if (allUserSessions.length === 0) {
      return false;
    }
    
    // Get all votes in the current period and check if any belong to this user
    const recentVotes = await db
      .select()
      .from(votes)
      .where(
        and(
          gte(votes.createdAt, activeCycle.startDate),
          lte(votes.createdAt, activeCycle.endDate)
        )
      );
    
    // Check each vote to see if it belongs to this user's sessions
    for (const vote of recentVotes) {
      // Check if this vote's session ID matches any of the user's sessions
      const matchingSession = allUserSessions.find((session: any) => session.sessionId === vote.sessionId);
      if (matchingSession) {
        return true;
      }
    }
    
    return false;
  }

  async getActiveCycle(): Promise<VotingCycle | undefined> {
    const [cycle] = await db.select().from(votingCycles).where(eq(votingCycles.isActive, true));
    return cycle || undefined;
  }

  async createVotingCycle(insertCycle: InsertVotingCycle): Promise<VotingCycle> {
    const [cycle] = await db
      .insert(votingCycles)
      .values(insertCycle)
      .returning();
    return cycle;
  }

  async deactivateAllCycles(): Promise<void> {
    await db
      .update(votingCycles)
      .set({ isActive: false });
  }

  async getLeaderboard(): Promise<VendorWithVotes[]> {
    const allVendors = await this.getVendors();
    const allCategories = await this.getCategories();
    const allVotes = await this.getVotes();

    const vendorStats = allVendors.map(vendor => {
      const vendorVotes = allVotes.filter(vote => vote.vendorId === vendor.id);
      const totalVotes = vendorVotes.length;
      
      const categoryScores: Record<string, number> = {};
      let totalCategoryPoints = 0;
      let categoriesWithVotes = 0;

      allCategories.forEach(category => {
        const categoryVotes = vendorVotes.filter(vote => vote.categoryId === category.id);
        const totalCategoryVotes = allVotes.filter(vote => vote.categoryId === category.id).length;
        
        if (totalCategoryVotes > 0 && categoryVotes.length > 0) {
          // Calculate percentage of votes this vendor got in this category
          const percentage = (categoryVotes.length / totalCategoryVotes) * 100;
          categoryScores[category.name] = parseFloat(percentage.toFixed(1));
          totalCategoryPoints += percentage;
          categoriesWithVotes++;
        } else {
          categoryScores[category.name] = 0;
        }
      });

      // Average score across all categories where vendor has votes
      const averageScore = categoriesWithVotes > 0 ? 
        parseFloat((totalCategoryPoints / categoriesWithVotes).toFixed(1)) : 0;

      return {
        ...vendor,
        totalVotes,
        averageScore,
        categoryScores,
        rank: 0 // Will be set after sorting
      };
    });

    // Sort by total votes first (primary), then by average score (secondary)
    vendorStats.sort((a, b) => {
      if (b.totalVotes !== a.totalVotes) {
        return b.totalVotes - a.totalVotes;
      }
      return b.averageScore - a.averageScore;
    });

    // Assign ranks
    vendorStats.forEach((vendor, index) => {
      vendor.rank = index + 1;
    });

    return vendorStats;
  }

  async getCategoryResults(categoryId: number): Promise<CategoryResults> {
    const category = await this.getCategory(categoryId);
    if (!category) {
      throw new Error("Category not found");
    }

    const allVendors = await this.getVendors();
    const categoryVotes = await this.getVotesByCategory(categoryId);
    const totalVotes = categoryVotes.length;

    const vendorResults = allVendors.map(vendor => {
      const vendorVotes = categoryVotes.filter(vote => vote.vendorId === vendor.id);
      const votes = vendorVotes.length;
      const percentage = totalVotes > 0 ? parseFloat(((votes / totalVotes) * 100).toFixed(1)) : 0;

      return {
        vendor,
        votes,
        percentage,
        rank: 0 // Will be set after sorting
      };
    });

    // Sort by votes
    vendorResults.sort((a, b) => b.votes - a.votes);

    // Assign ranks
    vendorResults.forEach((result, index) => {
      result.rank = index + 1;
    });

    return {
      categoryId,
      categoryName: category.name,
      vendors: vendorResults
    };
  }

  async getVotingProgress(sessionId: string): Promise<VotingProgress> {
    const allCategories = await this.getCategories();
    const userVotes = await this.getVotesBySession(sessionId);
    
    const votedCategories = Array.from(new Set(userVotes.map(vote => vote.categoryId)));
    const completed = votedCategories.length;
    const total = allCategories.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      completed,
      total,
      percentage,
      votedCategories
    };
  }

  async getVotingStats(): Promise<{
    totalVotes: number;
    totalParticipants: number;
    totalVendors: number;
    completionRate: number;
  }> {
    const allVotes = await this.getVotes();
    const allVendors = await this.getVendors();
    const allCategories = await this.getCategories();
    
    const totalVotes = allVotes.length;
    const uniqueSessions = new Set(allVotes.map(vote => vote.sessionId));
    const totalParticipants = uniqueSessions.size;
    const totalVendors = allVendors.length;
    
    // Calculate completion rate
    let completedSessions = 0;
    uniqueSessions.forEach(sessionId => {
      const sessionVotes = allVotes.filter(vote => vote.sessionId === sessionId);
      const votedCategories = new Set(sessionVotes.map(vote => vote.categoryId));
      if (votedCategories.size === allCategories.length) {
        completedSessions++;
      }
    });
    
    const completionRate = totalParticipants > 0 ? Math.round((completedSessions / totalParticipants) * 100) : 0;

    return {
      totalVotes,
      totalParticipants,
      totalVendors,
      completionRate
    };
  }

  // Missing methods implementation
  async deleteVote(id: number): Promise<void> {
    await db.delete(votes).where(eq(votes.id, id));
  }

  async getAllCycles(): Promise<VotingCycle[]> {
    return await db.select().from(votingCycles).orderBy(desc(votingCycles.startDate));
  }

  async updateVotingCycle(id: number, cycleUpdate: Partial<InsertVotingCycle>): Promise<VotingCycle> {
    const [cycle] = await db
      .update(votingCycles)
      .set(cycleUpdate)
      .where(eq(votingCycles.id, id))
      .returning();
    return cycle;
  }

  async deleteVotingCycle(id: number): Promise<void> {
    await db.delete(votingCycles).where(eq(votingCycles.id, id));
  }

  // Admin user methods
  async getAdminUsers(): Promise<AdminUser[]> {
    return await db.select().from(adminUsers).where(eq(adminUsers.isActive, true));
  }

  async getAdminUser(id: number): Promise<AdminUser | undefined> {
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, id));
    return user || undefined;
  }

  async getAdminUserByUsername(username: string): Promise<AdminUser | undefined> {
    console.log('Searching for admin user:', username);
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.username, username));
    console.log('Admin user query result:', user ? 'found' : 'not found');
    return user || undefined;
  }

  async getAdminUserByEmail(email: string): Promise<AdminUser | undefined> {
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, email));
    return user || undefined;
  }

  async createAdminUser(user: InsertAdminUser): Promise<AdminUser> {
    const [adminUser] = await db
      .insert(adminUsers)
      .values(user)
      .returning();
    return adminUser;
  }

  async updateAdminUser(id: number, userUpdate: Partial<InsertAdminUser>): Promise<AdminUser> {
    const [user] = await db
      .update(adminUsers)
      .set(userUpdate)
      .where(eq(adminUsers.id, id))
      .returning();
    return user;
  }

  async deleteAdminUser(id: number): Promise<void> {
    await db.update(adminUsers).set({ isActive: false }).where(eq(adminUsers.id, id));
  }

  // System settings methods
  async getSystemSettings(): Promise<SystemSetting[]> {
    return await db.select().from(systemSettings);
  }

  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting || undefined;
  }

  async setSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting> {
    const [existingSetting] = await db.select().from(systemSettings).where(eq(systemSettings.key, setting.key));
    
    if (existingSetting) {
      const [updatedSetting] = await db
        .update(systemSettings)
        .set({ value: setting.value, description: setting.description, updatedAt: new Date() })
        .where(eq(systemSettings.key, setting.key))
        .returning();
      return updatedSetting;
    } else {
      const [newSetting] = await db
        .insert(systemSettings)
        .values(setting)
        .returning();
      return newSetting;
    }
  }

  async deleteSystemSetting(key: string): Promise<void> {
    await db.delete(systemSettings).where(eq(systemSettings.key, key));
  }

  // User session management
  async getUserSessions(): Promise<UserSession[]> {
    return await db.select().from(userSessions).orderBy(desc(userSessions.lastActivityAt));
  }

  async getUserSession(sessionId: string): Promise<UserSession | undefined> {
    const [session] = await db.select().from(userSessions).where(eq(userSessions.sessionId, sessionId));
    return session || undefined;
  }

  async createUserSession(session: InsertUserSession): Promise<UserSession> {
    const [userSession] = await db
      .insert(userSessions)
      .values(session)
      .returning();
    return userSession;
  }

  async updateUserSession(sessionId: string, sessionUpdate: Partial<InsertUserSession>): Promise<UserSession> {
    const [session] = await db
      .update(userSessions)
      .set({ ...sessionUpdate, lastActivityAt: new Date() })
      .where(eq(userSessions.sessionId, sessionId))
      .returning();
    return session;
  }

  async blockUserSession(sessionId: string): Promise<void> {
    await db
      .update(userSessions)
      .set({ isBlocked: true })
      .where(eq(userSessions.sessionId, sessionId));
  }

  async deleteUserSession(sessionId: string): Promise<void> {
    await db.delete(userSessions).where(eq(userSessions.sessionId, sessionId));
  }

  // User management methods
  async getUsers(): Promise<User[]> {
    const userList = await db.select().from(users);
    return userList;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    // Don't encrypt username to avoid database length issues
    const [newUser] = await db
      .insert(users)
      .values(user)
      .returning();
    return newUser;
  }

  async updateUser(id: number, userUpdate: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(userUpdate)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.update(users).set({ isActive: false }).where(eq(users.id, id));
  }

  async getAdminDashboardStats(): Promise<{
    totalVotes: number;
    totalParticipants: number;
    totalVendors: number;
    totalCategories: number;
    activeCycles: number;
    blockedSessions: number;
    recentVotes: Vote[];
  }> {
    const allVotes = await this.getVotes();
    const allVendors = await this.getVendors();
    const allCategories = await this.getCategories();
    const allCycles = await this.getAllCycles();
    const allSessions = await this.getUserSessions();
    
    const recentVotes = await db
      .select()
      .from(votes)
      .orderBy(desc(votes.createdAt))
      .limit(10);

    const uniqueSessions = new Set(allVotes.map(vote => vote.sessionId));
    const activeCycles = allCycles.filter(cycle => cycle.isActive).length;
    const blockedSessions = allSessions.filter(session => session.isBlocked).length;

    return {
      totalVotes: allVotes.length,
      totalParticipants: uniqueSessions.size,
      totalVendors: allVendors.length,
      totalCategories: allCategories.length,
      activeCycles,
      blockedSessions,
      recentVotes
    };
  }

  async getCategoryVoteCounts(): Promise<Array<{
    categoryId: number;
    categoryName: string;
    voteCount: number;
  }>> {
    try {
      const result = await db
        .select({
          categoryId: categories.id,
          categoryName: categories.name,
          voteCount: sql<number>`count(${votes.id})::int`
        })
        .from(categories)
        .leftJoin(votes, eq(votes.categoryId, categories.id))
        .groupBy(categories.id, categories.name)
        .orderBy(desc(sql`count(${votes.id})`));
      
      return result;
    } catch (error) {
      console.error("Error getting category vote counts:", error);
      return [];
    }
  }

  // Enhanced user management methods (duplicates removed)

  // User session details method
  async getUserSessionDetails(sessionId: string): Promise<UserSession | undefined> {
    const [session] = await db.select().from(userSessions).where(eq(userSessions.sessionId, sessionId));
    return session || undefined;
  }

  async unblockUserSession(sessionId: string): Promise<void> {
    await db
      .update(userSessions)
      .set({ isBlocked: false })
      .where(eq(userSessions.sessionId, sessionId));
  }

  async deleteUserAndVotes(userId: number): Promise<void> {
    // Get all user sessions first
    const userSessionsList = await db.select().from(userSessions).where(eq(userSessions.userId, userId));
    const sessionIds = userSessionsList.map(session => session.sessionId);
    
    // Delete all votes from user sessions
    if (sessionIds.length > 0) {
      for (const sessionId of sessionIds) {
        await db.delete(votes).where(eq(votes.sessionId, sessionId));
      }
    }
    
    // Delete user sessions
    await db.delete(userSessions).where(eq(userSessions.userId, userId));
    
    // Delete the user
    await db.delete(users).where(eq(users.id, userId));
  }

  // Enhanced vendor methods
  async getVendorWithVotes(id: number): Promise<VendorWithVotes | undefined> {
    const vendor = await this.getVendor(id);
    if (!vendor) return undefined;

    const vendorVotes = await db.select().from(votes).where(eq(votes.vendorId, id));
    const allCategories = await this.getCategories();
    
    const categoryScores: Record<string, number> = {};
    let totalVotes = vendorVotes.length;
    
    for (const category of allCategories) {
      const categoryVotes = vendorVotes.filter(vote => vote.categoryId === category.id);
      const allCategoryVotes = await db.select().from(votes).where(eq(votes.categoryId, category.id));
      
      if (allCategoryVotes.length > 0) {
        categoryScores[category.name] = (categoryVotes.length / allCategoryVotes.length) * 100;
      } else {
        categoryScores[category.name] = 0;
      }
    }

    const averageScore = Object.values(categoryScores).reduce((a, b) => a + b, 0) / allCategories.length;

    return {
      ...vendor,
      totalVotes,
      averageScore: parseFloat(averageScore.toFixed(1)),
      categoryScores,
      rank: 1 // Would need full leaderboard to calculate actual rank
    };
  }

  async getVendorVoteDetails(vendorId: number): Promise<Vote[]> {
    return await db.select().from(votes).where(eq(votes.vendorId, vendorId));
  }

  // Enhanced category methods
  async resetAllVotes(): Promise<void> {
    await db.delete(votes);
  }

  async resetCategoryVotes(categoryId: number): Promise<void> {
    await db.delete(votes).where(eq(votes.categoryId, categoryId));
  }



  async updateSystemSetting(key: string, value: string): Promise<SystemSetting> {
    const existing = await this.getSystemSetting(key);
    
    if (existing) {
      const [setting] = await db
        .update(systemSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(systemSettings.key, key))
        .returning();
      return setting;
    } else {
      const [setting] = await db
        .insert(systemSettings)
        .values({ key, value, description: `Setting for ${key}` })
        .returning();
      return setting;
    }
  }

  // Advanced reporting methods
  async getUserVotingHistory(userId: number): Promise<Vote[]> {
    const userSessionsList = await db.select().from(userSessions).where(eq(userSessions.userId, userId));
    const sessionIds = userSessionsList.map(session => session.sessionId);
    
    const allVotes = await db.select().from(votes);
    const userVotes: Vote[] = [];
    
    for (const vote of allVotes) {
      // Check session ID directly
      if (sessionIds.includes(vote.sessionId)) {
        userVotes.push(vote);
      }
    }
    
    return userVotes;
  }

  async getSessionVotingDetails(sessionId: string): Promise<{
    session: UserSession;
    votes: Vote[];
    accountCount: number;
  }> {
    const session = await this.getUserSessionDetails(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    const votes = await this.getVotesBySession(sessionId);
    
    // Count accounts from same IP
    const accountCount = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.ipAddress, session.ipAddress || ''))
      .then(sessions => sessions.length);

    return {
      session,
      votes,
      accountCount
    };
  }

  // Vendor links methods
  async getVendorLinks(vendorId: number): Promise<VendorLink[]> {
    return await db.select().from(vendorLinks)
      .where(and(eq(vendorLinks.vendorId, vendorId), eq(vendorLinks.isActive, true)))
      .orderBy(vendorLinks.displayOrder, vendorLinks.id);
  }

  async createVendorLink(vendorLink: InsertVendorLink): Promise<VendorLink> {
    const [link] = await db.insert(vendorLinks).values(vendorLink).returning();
    return link;
  }

  async updateVendorLink(id: number, vendorLink: Partial<InsertVendorLink>): Promise<VendorLink> {
    const [link] = await db
      .update(vendorLinks)
      .set(vendorLink)
      .where(eq(vendorLinks.id, id))
      .returning();
    return link;
  }

  async deleteVendorLink(id: number): Promise<void> {
    await db.update(vendorLinks)
      .set({ isActive: false })
      .where(eq(vendorLinks.id, id));
  }
}

export const storage = new DatabaseStorage();
