import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { db } from './db';
import { storage } from './storage';
import { adminUsers, adminSessions } from '@shared/schema';
import { eq, and, gt } from 'drizzle-orm';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export interface AuthenticatedRequest extends Request {
  adminUser?: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export function generateToken(payload: any): string {
  return jwt.sign(payload, JWT_SECRET!, { expiresIn: '24h' });
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET!);
  } catch (error) {
    return null;
  }
}

export async function createAdminSession(adminUserId: number): Promise<string> {
  const sessionToken = generateToken({ adminUserId, type: 'admin' });
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await db.insert(adminSessions).values({
    sessionToken,
    adminUserId,
    expiresAt,
  });

  return sessionToken;
}

export async function validateAdminSession(sessionToken: string): Promise<any> {
  const [session] = await db
    .select({
      id: adminSessions.id,
      adminUserId: adminSessions.adminUserId,
      expiresAt: adminSessions.expiresAt,
      username: adminUsers.username,
      email: adminUsers.email,
      role: adminUsers.role,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
    .where(
      and(
        eq(adminSessions.sessionToken, sessionToken),
        gt(adminSessions.expiresAt, new Date()),
        eq(adminUsers.isActive, true)
      )
    );

  return session || null;
}

export async function revokeAdminSession(sessionToken: string): Promise<void> {
  await db
    .delete(adminSessions)
    .where(eq(adminSessions.sessionToken, sessionToken));
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    // First try JWT token verification
    try {
      const decoded = verifyToken(token);
      
      // Handle admin users
      if (decoded && decoded.adminUserId) {
        const adminUser = await storage.getAdminUser(decoded.adminUserId);
        if (adminUser && adminUser.isActive) {
          req.adminUser = {
            id: adminUser.id,
            username: adminUser.username,
            email: adminUser.email || '',
            role: adminUser.role,
          };
          return next();
        }
      }
      
      // Handle regular users
      if (decoded && decoded.userId) {
        const user = await storage.getUser(decoded.userId);
        if (user && user.isActive) {
          req.adminUser = {
            id: user.id,
            username: user.username,
            email: user.email || '',
            role: 'user',
          };
          return next();
        }
      }
    } catch (jwtError) {
      // If JWT fails, try session token validation
    }

    // Fallback to session token validation
    const session = await validateAdminSession(token);
    if (!session) {
      res.status(401).json({ message: 'Invalid or expired session' });
      return;
    }

    req.adminUser = {
      id: session.adminUserId,
      username: session.username,
      email: session.email,
      role: session.role,
    };
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ message: 'Authentication error' });
  }
}

export async function requireRole(roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.adminUser.role)) {
      res.status(403).json({ message: 'Insufficient permissions' });
      return;
    }

    next();
  };
}