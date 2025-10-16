import { storage } from "./storage";
import { hashPassword } from "./auth";

export async function createSecureAdmin() {
  try {
    // Check if admin already exists
    const existingAdmin = await storage.getAdminUserByUsername("admin");
    if (existingAdmin) {
      console.log("Admin user already exists");
      return;
    }

    // Create admin with strong password
    const securePassword = "SecureAdmin2024!@#";
    const passwordHash = await hashPassword(securePassword);
    
    const adminUser = await storage.createAdminUser({
      username: "admin",
      email: "admin@local.com",
      passwordHash,
      role: "super_admin"
    });

    console.log("Admin user created successfully");
    console.log("Username: admin");
    console.log("Password: SecureAdmin2024!@#");
    
    return adminUser;
  } catch (error) {
    console.error("Failed to create admin user:", error);
  }
}