import crypto from 'crypto';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
if (!ENCRYPTION_KEY) {
  throw new Error('ENCRYPTION_KEY environment variable is required');
}

export class DataEncryption {
  private static key = Buffer.from(ENCRYPTION_KEY!, 'hex');

  static encrypt(text: string): string {
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipher('aes-256-cbc', this.key);
      
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      return iv.toString('hex') + ':' + encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Encryption failed');
    }
  }

  static decrypt(encryptedData: string): string {
    try {
      if (!encryptedData.includes(':')) {
        return encryptedData;
      }

      const parts = encryptedData.split(':');
      if (parts.length !== 2) {
        return encryptedData;
      }

      const [ivHex, encrypted] = parts;
      const iv = Buffer.from(ivHex, 'hex');
      
      const decipher = crypto.createDecipher('aes-256-cbc', this.key);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      return encryptedData;
    }
  }

  // Encrypt sensitive user data (usernames and passwords don't need encryption)
  static encryptUserData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      // Don't encrypt username or passwordHash to avoid database length issues
      email: data.email ? this.encrypt(data.email) : data.email,
    };
  }

  // Decrypt sensitive user data
  static decryptUserData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      username: data.username ? this.decrypt(data.username) : data.username,
      email: data.email ? this.decrypt(data.email) : data.email,
    };
  }

  // Encrypt session data
  static encryptSessionData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      sessionId: data.sessionId ? this.encrypt(data.sessionId) : data.sessionId,
      ipAddress: data.ipAddress ? this.encrypt(data.ipAddress) : data.ipAddress,
      userAgent: data.userAgent ? this.encrypt(data.userAgent) : data.userAgent,
    };
  }

  // Decrypt session data
  static decryptSessionData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      sessionId: data.sessionId ? this.decrypt(data.sessionId) : data.sessionId,
      ipAddress: data.ipAddress ? this.decrypt(data.ipAddress) : data.ipAddress,
      userAgent: data.userAgent ? this.decrypt(data.userAgent) : data.userAgent,
    };
  }

  // Encrypt vote data
  static encryptVoteData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      sessionId: data.sessionId ? this.encrypt(data.sessionId) : data.sessionId,
      ipAddress: data.ipAddress ? this.encrypt(data.ipAddress) : data.ipAddress,
    };
  }

  // Decrypt vote data
  static decryptVoteData(data: any): any {
    if (!data) return data;
    
    return {
      ...data,
      sessionId: data.sessionId ? this.decrypt(data.sessionId) : data.sessionId,
      ipAddress: data.ipAddress ? this.decrypt(data.ipAddress) : data.ipAddress,
    };
  }
}