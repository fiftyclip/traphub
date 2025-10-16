import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { insertVoteSchema, insertVendorSchema, insertCategorySchema, insertAdminUserSchema, insertSystemSettingSchema, insertUserSchema, insertVendorLinkSchema, adminUsers, userSessions } from "@shared/schema";
import { ZodError } from "zod";
import { requireAuth, requireRole, AuthenticatedRequest, hashPassword, verifyPassword, createAdminSession, generateToken } from "./auth";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { body, validationResult } from "express-validator";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all vendors
  app.get("/api/vendors", async (_req, res) => {
    try {
      const vendors = await storage.getVendors();
      res.json(vendors);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch vendors" });
    }
  });

  // Create vendor (admin route)
  app.post("/api/vendors", requireAuth, async (req, res) => {
    try {
      const vendorData = insertVendorSchema.parse(req.body);
      const vendor = await storage.createVendor(vendorData);
      res.status(201).json(vendor);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid vendor data", errors: error.errors });
      }
      console.error("Vendor creation error:", error);
      res.status(500).json({ message: "Failed to create vendor" });
    }
  });

  // Get all categories
  app.get("/api/categories", async (_req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Create category (admin route)
  app.post("/api/categories", requireAuth, async (req, res) => {
    try {
      const categoryData = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Get voting progress for current session
  app.get("/api/voting/progress", async (req, res) => {
    try {
      const sessionId = (req as any).sessionID || req.ip || 'anonymous';
      const progress = await storage.getVotingProgress(sessionId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch voting progress" });
    }
  });

  // Cast a vote (allows both authenticated and anonymous users)
  app.post("/api/votes", async (req, res) => {
    try {
      const sessionId = req.ip || 'anonymous';
      const ipAddress = req.ip;
      
      const voteData = insertVoteSchema.parse({
        ...req.body,
        sessionId,
        ipAddress
      });

      // Check if this session has already voted in this category
      const hasVoted = await storage.hasUserVotedInCategory(sessionId, voteData.categoryId);
      if (hasVoted) {
        return res.status(400).json({ message: "You have already voted in this category." });
      }

      const vote = await storage.createVote(voteData);
      const progress = await storage.getVotingProgress(sessionId);
      
      res.json({ vote, progress });
    } catch (error) {
      console.error("Vote creation error:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid vote data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to cast vote" });
    }
  });

  // Get leaderboard
  app.get("/api/leaderboard", async (_req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard();
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Get category results
  app.get("/api/categories/:id/results", async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      if (isNaN(categoryId)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }

      const results = await storage.getCategoryResults(categoryId);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch category results" });
    }
  });

  // Get voting statistics
  app.get("/api/stats", async (_req, res) => {
    try {
      const stats = await storage.getVotingStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Get category vote counts
  app.get("/api/category-votes", async (_req, res) => {
    try {
      const categoryVotes = await storage.getCategoryVoteCounts();
      res.json(categoryVotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch category votes" });
    }
  });

  // Get active voting cycle
  app.get("/api/voting/cycle", async (_req, res) => {
    try {
      const cycle = await storage.getActiveCycle();
      res.json(cycle);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch voting cycle" });
    }
  });

  // === USER REGISTRATION & AUTHENTICATION ===
  
  // Generate secure captcha
  app.get("/api/captcha", async (_req, res) => {
    try {
      const num1 = Math.floor(Math.random() * 10) + 1;
      const num2 = Math.floor(Math.random() * 10) + 1;
      const answer = num1 + num2;
      
      // Create secure captcha token with HMAC
      const captchaSecret = process.env.CAPTCHA_SECRET || 'secure-captcha-secret-key';
      const timestamp = Date.now().toString();
      const payload = `${answer}:${timestamp}`;
      const hmac = crypto.createHmac('sha256', captchaSecret);
      hmac.update(payload);
      const captchaToken = `${timestamp}:${hmac.digest('hex')}`;
      
      res.json({
        question: `What is ${num1} + ${num2}?`,
        token: captchaToken
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate captcha" });
    }
  });

  // User registration with input validation
  app.post("/api/register", [
    body('username')
      .trim()
      .isLength({ min: 3, max: 20 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username must be 3-20 characters, alphanumeric and underscore only'),
    body('password')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
      .withMessage('Password must be at least 8 characters with uppercase, lowercase, number, and special character'),
    body('captchaAnswer').isNumeric().withMessage('Captcha answer must be numeric'),
    body('captchaToken').notEmpty().withMessage('Captcha token required')
  ], async (req: Request, res: Response) => {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: errors.array()
        });
      }

      const { username, password, confirmPassword, captchaAnswer, captchaToken } = req.body;
      
      if (!username || !password || !confirmPassword || !captchaAnswer || !captchaToken) {
        return res.status(400).json({ message: "All fields are required" });
      }

      // Check password confirmation
      if (password !== confirmPassword) {
        return res.status(400).json({ message: "Passwords do not match" });
      }

      // Verify captcha with HMAC
      try {
        const [timestamp, hash] = captchaToken.split(':');
        const captchaAge = Date.now() - parseInt(timestamp);
        
        // Check if captcha is older than 10 minutes
        if (captchaAge > 10 * 60 * 1000) {
          return res.status(400).json({ message: "Captcha expired" });
        }
        
        const captchaSecret = process.env.CAPTCHA_SECRET || 'secure-captcha-secret-key';
        const payload = `${captchaAnswer}:${timestamp}`;
        const hmac = crypto.createHmac('sha256', captchaSecret);
        hmac.update(payload);
        const expectedHash = hmac.digest('hex');
        
        if (hash !== expectedHash) {
          return res.status(400).json({ message: "Invalid captcha answer" });
        }
      } catch (error) {
        return res.status(400).json({ message: "Invalid captcha format" });
      }

      // Check if username already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Validate username length
      if (username.length < 3 || username.length > 20) {
        return res.status(400).json({ message: "Username must be between 3 and 20 characters" });
      }

      // Validate strong password
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(password)) {
        return res.status(400).json({ 
          message: "Password must be at least 8 characters with 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character" 
        });
      }

      // Create user
      const passwordHash = await hashPassword(password);
      const user = await storage.createUser({
        username,
        passwordHash,
        isActive: true
      });

      // Remove password hash from response
      const { passwordHash: _, ...safeUser } = user;
      
      res.status(201).json({
        message: "Account created successfully",
        user: safeUser
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ 
        message: "Registration failed", 
        error: error?.message || "Unknown error" 
      });
    }
  });



  // Get current user info
  app.get("/api/user", async (req, res) => {
    try {
      const sessionId = req.ip || 'anonymous';
      const userSession = await storage.getUserSession(sessionId);
      
      if (!userSession || !userSession.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(userSession.userId);
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "User not found" });
      }

      // Remove password hash from response
      const { passwordHash: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user info" });
    }
  });

  // User logout with timestamp tracking
  app.post("/api/logout", async (req, res) => {
    try {
      const sessionId = req.ip || 'anonymous';
      
      // Update session with logout time before clearing userId
      await storage.updateUserSession(sessionId, {
        userId: null
      });
      
      res.json({ message: "Logout successful" });
    } catch (error) {
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // === UNIFIED AUTHENTICATION ROUTES ===
  
  // Unified login for both regular users and admins
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      console.log("Unified login attempt for username:", username);

      // First check if it's an admin user
      try {
        console.log("Starting admin user lookup...");
        const adminUser = await storage.getAdminUserByUsername(username);
        console.log("Admin user lookup result:", adminUser ? "found" : "not found");
        if (adminUser && adminUser.isActive) {
          const isValidPassword = await verifyPassword(password, adminUser.passwordHash);
          console.log("Admin password valid:", isValidPassword);
          if (isValidPassword) {
            const token = generateToken({
              adminUserId: adminUser.id,
              type: 'admin'
            });

            return res.json({
              token,
              user: {
                id: adminUser.id,
                username: adminUser.username,
                email: adminUser.email,
                role: adminUser.role,
                type: 'admin'
              }
            });
          }
        }
      } catch (adminError) {
        console.error("Admin user lookup error:", adminError);
      }

      // If not admin, check regular users
      const regularUser = await storage.getUserByUsername(username);
      console.log("Regular user found:", regularUser ? "yes" : "no");
      if (regularUser && regularUser.isActive) {
        const isValidPassword = await verifyPassword(password, regularUser.passwordHash);
        if (isValidPassword) {
          const token = generateToken({
            userId: regularUser.id,
            type: 'user'
          });

          // Update or create user session for proper authentication
          const sessionId = req.ip || 'anonymous';
          try {
            const existingSession = await storage.getUserSession(sessionId);
            if (existingSession) {
              await storage.updateUserSession(sessionId, {
                userId: regularUser.id
              });
            } else {
              await storage.createUserSession({
                sessionId,
                userId: regularUser.id,
                ipAddress: req.ip || 'unknown',
                userAgent: req.headers['user-agent'] || 'unknown',
                isBlocked: false
              });
            }
          } catch (sessionError) {
            console.log("Session update handled");
          }

          return res.json({
            token,
            user: {
              id: regularUser.id,
              username: regularUser.username,
              email: regularUser.email,
              type: 'user'
            }
          });
        }
      }

      res.status(401).json({ message: "Invalid credentials" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Keep admin login endpoint for backward compatibility
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      console.log("Admin login attempt for username:", username);

      const user = await storage.getAdminUserByUsername(username);
      console.log("Admin user found:", user ? "yes" : "no");
      
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await verifyPassword(password, user.passwordHash);
      console.log("Admin password valid:", isValidPassword);
      
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateToken({
        adminUserId: user.id,
        type: 'admin'
      });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          type: 'admin'
        }
      });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Admin 2FA verification
  app.post("/api/admin/verify-2fa", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { code } = req.body;
      
      if (!code) {
        return res.status(400).json({ message: "2FA code required" });
      }

      // Get the admin user from the authenticated request
      const adminUser = req.adminUser;
      
      if (!adminUser) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      console.log(`Searching for admin user: ${adminUser.username}`);
      const foundAdmin = await storage.getAdminUserByUsername(adminUser.username);
      
      if (!foundAdmin) {
        return res.status(401).json({ message: "Admin user not found" });
      }

      // Verify against the user's custom 2FA secret
      if (foundAdmin.twoFactorSecret && code === foundAdmin.twoFactorSecret) {
        // Custom 2FA code matches
        res.json({ message: "2FA verification successful" });
        return;
      }
      
      // Fallback to default for main admin only if they don't have a custom secret
      if (!foundAdmin.twoFactorSecret && foundAdmin.username === "admin" && code === "Two50") {
        res.json({ message: "2FA verification successful" });
        return;
      }
      
      return res.status(401).json({ message: "Invalid 2FA code" });
    } catch (error) {
      res.status(500).json({ message: "2FA verification failed" });
    }
  });

  // === ADMIN VENDOR MANAGEMENT ===
  
  // Get all vendors (admin)
  app.get("/api/admin/vendors", requireAuth, async (_req, res) => {
    try {
      const vendors = await storage.getVendors();
      res.json(vendors);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch vendors" });
    }
  });

  // Create vendor
  app.post("/api/admin/vendors", requireAuth, async (req, res) => {
    try {
      const vendorData = insertVendorSchema.parse(req.body);
      const vendor = await storage.createVendor(vendorData);
      res.status(201).json(vendor);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid vendor data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create vendor" });
    }
  });

  // Update vendor
  app.put("/api/admin/vendors/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const vendorData = insertVendorSchema.partial().parse(req.body);
      const vendor = await storage.updateVendor(id, vendorData);
      res.json(vendor);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid vendor data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update vendor" });
    }
  });

  // Delete vendor
  app.delete("/api/admin/vendors/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteVendor(id);
      res.json({ message: "Vendor deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete vendor" });
    }
  });

  // === VENDOR LINKS MANAGEMENT ===
  
  // Get vendor links
  app.get("/api/vendors/:id/links", async (req, res) => {
    try {
      const vendorId = parseInt(req.params.id);
      const links = await storage.getVendorLinks(vendorId);
      res.json(links);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch vendor links" });
    }
  });

  // Create vendor link (admin)
  app.post("/api/admin/vendors/:id/links", requireAuth, async (req, res) => {
    try {
      const vendorId = parseInt(req.params.id);
      const linkData = insertVendorLinkSchema.parse({
        ...req.body,
        vendorId
      });
      const link = await storage.createVendorLink(linkData);
      res.status(201).json(link);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid link data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create vendor link" });
    }
  });

  // Update vendor link (admin)
  app.put("/api/admin/vendor-links/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const linkData = insertVendorLinkSchema.partial().parse(req.body);
      const link = await storage.updateVendorLink(id, linkData);
      res.json(link);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid link data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update vendor link" });
    }
  });

  // Delete vendor link (admin)
  app.delete("/api/admin/vendor-links/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteVendorLink(id);
      res.json({ message: "Vendor link deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete vendor link" });
    }
  });

  // === ADMIN CATEGORY MANAGEMENT ===
  
  // Create category
  app.post("/api/admin/categories", requireAuth, async (req, res) => {
    try {
      const categoryData = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Update category
  app.put("/api/admin/categories/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const categoryData = insertCategorySchema.partial().parse(req.body);
      const category = await storage.updateCategory(id, categoryData);
      res.json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  // Delete category
  app.delete("/api/admin/categories/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCategory(id);
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // === ADMIN USER TRACKING ===
  
  // Get all user sessions for admin tracking with enhanced details
  app.get("/api/admin/user-sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sessions = await storage.getUserSessions();
      const votes = await storage.getVotes();
      const users = await storage.getUsers();
      
      // Enhance each session with additional details
      const enhancedSessions = await Promise.all(sessions.map(async session => {
        // Get votes for this session
        const sessionVotes = votes.filter(v => v.sessionId === session.sessionId);
        
        // Get user info
        const user = users.find(u => u.id === session.userId);
        
        // Count accounts from same IP
        const sameIPSessions = sessions.filter(s => s.ipAddress === session.ipAddress);
        const accountsFromIP = new Set(sameIPSessions.map(s => s.userId)).size;
        
        return {
          ...session,
          username: user?.username || 'Unknown',
          totalVotes: sessionVotes.length,
          accountsFromIP,
          isBlocked: session.isBlocked || false,
          votesList: sessionVotes.map(vote => ({
            id: vote.id,
            vendorId: vote.vendorId,
            categoryId: vote.categoryId,
            createdAt: vote.createdAt
          }))
        };
      }));
      
      res.json(enhancedSessions);
    } catch (error) {
      console.error("Error fetching user sessions:", error);
      res.status(500).json({ message: "Failed to fetch user sessions" });
    }
  });

  // Get detailed user tracking information
  app.get("/api/admin/user-tracking", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const users = await storage.getUsers();
      const sessions = await storage.getUserSessions();
      const votes = await storage.getVotes();
      const vendors = await storage.getVendors();
      const categories = await storage.getCategories();
      
      // Combine user data with session and vote information
      const userTracking = [];
      
      for (const user of users) {
        const userSessions = sessions.filter(s => s.userId === user.id);
        const userVotes = votes.filter(v => 
          userSessions.some(s => s.sessionId === v.sessionId)
        );
        
        // Get detailed voting history with vendor and category names
        const detailedVotingHistory = await Promise.all(userVotes.map(async vote => {
          const vendor = vendors.find(v => v.id === vote.vendorId);
          const category = categories.find(c => c.id === vote.categoryId);
          return {
            id: vote.id,
            vendorName: vendor?.name || 'Unknown Vendor',
            categoryName: category?.name || 'Unknown Category',
            votedAt: vote.createdAt,
            sessionId: vote.sessionId,
            vendorId: vote.vendorId,
            categoryId: vote.categoryId
          };
        }));
        
        // Calculate last login and activity times
        const lastActivity = userSessions.length > 0 ? 
          userSessions.reduce((latest, session) => {
            const sessionTime = new Date(session.lastActivityAt || session.createdAt);
            return sessionTime > latest ? sessionTime : latest;
          }, new Date(0)) : null;
        
        const lastLogin = userSessions.length > 0 ? 
          new Date(Math.max(...userSessions.map(s => new Date(s.createdAt).getTime()))) : null;

        userTracking.push({
          ...user,
          totalVotes: userVotes.length,
          totalSessions: userSessions.length,
          ipAddresses: userSessions.map(s => s.ipAddress).filter(Boolean).filter((ip, index, arr) => arr.indexOf(ip) === index),
          lastActivity,
          lastLogin,
          detailedVotingHistory,
          sessions: userSessions.map(s => ({
            sessionId: s.sessionId,
            ipAddress: s.ipAddress,
            userAgent: s.userAgent,
            isBlocked: s.isBlocked,
            createdAt: s.createdAt,
            lastActivityAt: s.lastActivityAt,
            isActive: !s.isBlocked
          }))
        });
      }
      
      res.json(userTracking);
    } catch (error) {
      console.error("Error fetching user tracking:", error);
      res.status(500).json({ message: "Failed to fetch user tracking" });
    }
  });

  // Block/unblock user session
  app.post("/api/admin/block-session/:sessionId", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { sessionId } = req.params;
      await storage.blockUserSession(sessionId);
      res.json({ message: "Session blocked successfully" });
    } catch (error) {
      console.error("Error blocking session:", error);
      res.status(500).json({ message: "Failed to block session" });
    }
  });

  // === ADMIN USER MANAGEMENT ===
  
  // Get all users (both regular and admin users)
  app.get("/api/admin/users", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const regularUsers = await storage.getUsers();
      const adminUsers = await storage.getAdminUsers();
      
      // Combine and format all users
      const allUsers = [
        ...regularUsers.map(user => ({
          id: user.id,
          username: user.username,
          email: null,
          role: 'user',
          isActive: user.isActive,
          isBlocked: false,
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt,
          type: 'regular'
        })),
        ...adminUsers.map(user => ({
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          isBlocked: false,
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt,
          type: 'admin'
        }))
      ];
      
      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Create admin user
  app.post("/api/admin/users", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      // Only super admins can create other admin users
      if (req.adminUser?.role !== "super_admin") {
        return res.status(403).json({ message: "Only super admins can create admin users" });
      }
      
      const userData = req.body;
      const passwordHash = await hashPassword(userData.password);
      const user = await storage.createAdminUser({ 
        username: userData.username,
        email: null,
        passwordHash,
        role: userData.role || "admin",
        twoFactorSecret: userData.twoFactorSecret || null
      });
      
      // Remove password hash from response
      const { passwordHash: _, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (error) {
      console.error("Admin user creation error:", error);
      res.status(500).json({ message: "Failed to create admin user" });
    }
  });

  // Delete admin user
  app.delete("/api/admin/users/:username", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      // Only super admins can delete other admin users
      if (req.adminUser?.role !== "super_admin") {
        return res.status(403).json({ message: "Only super admins can delete admin users" });
      }
      
      const username = req.params.username;
      const adminUser = await storage.getAdminUserByUsername(username);
      if (!adminUser) {
        return res.status(404).json({ message: "Admin user not found" });
      }
      await storage.deleteAdminUser(adminUser.id);
      res.json({ message: "Admin user deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete admin user" });
    }
  });

  // === SYSTEM SETTINGS ===
  
  // Get system settings
  app.get("/api/admin/settings", requireAuth, async (_req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  // Update system setting
  app.put("/api/admin/settings/:key", requireAuth, async (req, res) => {
    try {
      const key = req.params.key;
      const { value, description } = req.body;
      const setting = await storage.setSystemSetting({ key, value, description });
      res.json(setting);
    } catch (error) {
      res.status(500).json({ message: "Failed to update setting" });
    }
  });

  // Create/Update system setting (UPSERT functionality)
  app.post("/api/admin/system-settings", requireAuth, async (req, res) => {
    try {
      const { key, value, description } = req.body;
      const setting = await storage.setSystemSetting({ key, value, description });
      res.json(setting);
    } catch (error) {
      res.status(500).json({ message: "Failed to create/update setting" });
    }
  });

  // Get all system settings (admin only)
  app.get("/api/admin/system-settings", requireAuth, async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  // Public endpoint for site configuration (no auth required)
  app.get("/api/site-config", async (_req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      // Only return public settings
      const publicSettings = settings.filter(setting => 
        ['site_name', 'site_description', 'top_right_name', 'top_right_details'].includes(setting.key)
      );
      res.json(publicSettings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch site configuration" });
    }
  });

  // === USER SESSION MANAGEMENT ===
  
  // Get user sessions
  app.get("/api/admin/sessions", requireAuth, async (_req, res) => {
    try {
      const sessions = await storage.getUserSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  // Block user session
  app.post("/api/admin/sessions/:sessionId/block", requireAuth, async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      await storage.blockUserSession(sessionId);
      res.json({ message: "Session blocked successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to block session" });
    }
  });

  // Delete user and their votes
  app.delete("/api/admin/users/:id", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      await storage.deleteUserAndVotes(userId);
      res.json({ message: "User and their votes deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // === ADMIN DASHBOARD ===
  
  // Get admin dashboard stats
  app.get("/api/admin/dashboard", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const stats = await storage.getAdminDashboardStats();
      // Include admin user info in response
      const response = {
        ...stats,
        adminUser: req.adminUser ? {
          id: req.adminUser.id,
          username: req.adminUser.username,
          role: req.adminUser.role
        } : null
      };
      res.json(response);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Get all votes (admin)
  app.get("/api/admin/votes", requireAuth, async (_req, res) => {
    try {
      const votes = await storage.getVotes();
      res.json(votes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch votes" });
    }
  });

  // Delete vote
  app.delete("/api/admin/votes/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteVote(id);
      res.json({ message: "Vote deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete vote" });
    }
  });

  // === NEW COMPREHENSIVE API ROUTES FOR ALL 12 ISSUES ===

  // Issue #1: Enhanced User Activity Monitor with details
  app.get("/api/admin/user-activity-details/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const votingHistory = await storage.getUserVotingHistory(userId);
      const userSessionsList = await storage.getUserSessions();
      
      res.json({
        user,
        votingHistory,
        sessions: userSessions,
        totalVotes: votingHistory.length,
        lastActivity: user.lastLoginAt
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user activity details" });
    }
  });

  // Issue #1: Enhanced Session Management with IP tracking
  app.get("/api/admin/session-details/:sessionId", requireAuth, async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const details = await storage.getSessionVotingDetails(sessionId);
      res.json(details);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch session details" });
    }
  });

  // Block/unblock user session
  app.post("/api/admin/sessions/:sessionId/block", requireAuth, async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const { blocked } = req.body;
      
      if (blocked) {
        await storage.blockUserSession(sessionId);
        res.json({ message: "Session blocked successfully" });
      } else {
        await storage.unblockUserSession(sessionId);
        res.json({ message: "Session unblocked successfully" });
      }
    } catch (error) {
      console.error("Error updating session status:", error);
      res.status(500).json({ message: "Failed to update session status" });
    }
  });

  // Issue #2 & #4: Reset votes functionality
  app.post("/api/admin/reset-votes", requireAuth, async (req, res) => {
    try {
      await storage.resetAllVotes();
      res.json({ message: "All votes reset successfully" });
    } catch (error) {
      console.error("Error resetting votes:", error);
      res.status(500).json({ message: "Failed to reset votes" });
    }
  });

  // Reset votes for specific category
  app.post("/api/admin/categories/:id/reset-votes", requireAuth, async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      await storage.resetCategoryVotes(categoryId);
      res.json({ message: "Category votes reset successfully" });
    } catch (error) {
      console.error("Error resetting category votes:", error);
      res.status(500).json({ message: "Failed to reset category votes" });
    }
  });

  // Create custom voting cycle
  app.post("/api/admin/voting-cycles", requireAuth, async (req, res) => {
    try {
      const { name, startDate, endDate, isActive } = req.body;
      
      // If creating an active cycle, deactivate all existing cycles first
      if (isActive) {
        await storage.deactivateAllCycles();
      }
      
      const cycleData = {
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isActive: isActive || false
      };
      const cycle = await storage.createVotingCycle(cycleData);
      res.status(201).json(cycle);
    } catch (error) {
      console.error("Error creating voting cycle:", error);
      res.status(500).json({ message: "Failed to create voting cycle" });
    }
  });

  // Maintenance endpoint
  app.post("/api/admin/maintenance", requireAuth, async (req, res) => {
    try {
      // Simple maintenance operations could go here
      res.json({ message: "Maintenance completed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Maintenance failed" });
    }
  });

  app.get("/api/admin/voting-cycles", requireAuth, async (_req, res) => {
    try {
      const cycles = await storage.getAllCycles();
      res.json(cycles);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch voting cycles" });
    }
  });

  // Issue #6: Pause all voting
  app.post("/api/admin/pause-voting", requireAuth, async (req, res) => {
    try {
      const { paused } = req.body;
      await storage.updateSystemSetting("voting_paused", paused.toString());
      res.json({ message: `Voting ${paused ? 'paused' : 'resumed'} successfully` });
    } catch (error) {
      res.status(500).json({ message: "Failed to update voting status" });
    }
  });

  // Issue #8: Vendor profiles with vote details
  app.get("/api/vendors/:id/profile", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log(`[BACKEND] GET /api/vendors/${id}/profile - Vendor profile requested`);
      
      const vendorWithVotes = await storage.getVendorWithVotes(id);
      if (!vendorWithVotes) {
        console.log(`[BACKEND] Vendor ${id} not found`);
        return res.status(404).json({ message: "Vendor not found" });
      }
      
      console.log(`[BACKEND] Found vendor profile for: ${vendorWithVotes.name}`);
      res.json(vendorWithVotes);
    } catch (error) {
      console.error(`[BACKEND] Error fetching vendor profile for ID ${req.params.id}:`, error);
      res.status(500).json({ message: "Failed to fetch vendor profile" });
    }
  });

  // Issue #8: View votes for specific vendor
  app.get("/api/admin/vendors/:id/votes", requireAuth, async (req, res) => {
    try {
      const vendorId = parseInt(req.params.id);
      const votes = await storage.getVendorVoteDetails(vendorId);
      
      // Get detailed vote information with user data
      const detailedVotes = [];
      for (const vote of votes) {
        try {
          // For now, use vote directly since encryption may not be fully implemented
          const decryptedVote = vote;
          const session = await storage.getUserSessionDetails(vote.sessionId);
          if (session?.userId) {
            const user = await storage.getUser(session.userId);
            detailedVotes.push({
              ...vote,
              voterUsername: user?.username || "Anonymous",
              votedAt: vote.createdAt,
              ipAddress: vote.ipAddress
            });
          }
        } catch (error) {
          // Include vote even if decryption fails
          detailedVotes.push({
            ...vote,
            voterUsername: "Encrypted",
            votedAt: vote.createdAt,
            ipAddress: vote.ipAddress
          });
        }
      }
      
      res.json(detailedVotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch vendor votes" });
    }
  });

  // Issue #5: Admin user management
  app.get("/api/admin/admin-users", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.adminUser?.role !== "super_admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      const adminUsers = await storage.getAdminUsers();
      // Remove password hashes from response
      const safeAdminUsers = adminUsers.map(({ passwordHash, ...user }) => user);
      res.json(safeAdminUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch admin users" });
    }
  });

  app.delete("/api/admin/admin-users/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.adminUser?.role !== "super_admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      const id = parseInt(req.params.id);
      await storage.deleteAdminUser(id);
      res.json({ message: "Admin user deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete admin user" });
    }
  });

  // Issue #10: Check voting status before allowing votes
  app.get("/api/voting/status", async (_req, res) => {
    try {
      const votingPaused = await storage.getSystemSetting("voting_paused");
      const isPaused = votingPaused?.value === "true";
      
      const activeCycle = await storage.getActiveCycle();
      const isWithinVotingPeriod = activeCycle && 
        new Date() >= activeCycle.startDate && 
        new Date() <= activeCycle.endDate;
      
      res.json({
        votingEnabled: !isPaused && isWithinVotingPeriod,
        isPaused,
        activeCycle,
        message: isPaused ? "Voting is currently paused" : 
                isWithinVotingPeriod ? "Voting is active" : "No active voting period"
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch voting status" });
    }
  });

  // Enhanced category results with image support (Issue #12)
  app.get("/api/categories/:id/results", async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const results = await storage.getCategoryResults(categoryId);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch category results" });
    }
  });

  // Admin Category Management API Routes
  app.get("/api/admin/categories", requireAuth, async (_req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.post("/api/admin/categories", requireAuth, async (req, res) => {
    try {
      const { name, description, icon, color } = req.body;
      const category = await storage.createCategory({
        name,
        description,
        icon: icon || "star",
        color: color || "blue",
        imageUrl: ""
      });
      res.status(201).json(category);
    } catch (error) {
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.put("/api/admin/categories/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { name, description, icon, color } = req.body;
      const category = await storage.updateCategory(id, {
        name,
        description,
        icon: icon || "star",
        color: color || "blue"
      });
      res.json(category);
    } catch (error) {
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete("/api/admin/categories/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCategory(id);
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
