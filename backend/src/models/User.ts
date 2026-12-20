import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose'; // Import Types for the generateToken method

// Extend the Document interface to include methods
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  // Method signatures added to the interface
  matchPassword(enteredPassword: string): Promise<boolean>;
  generateAuthToken(): string;
}

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
}, { timestamps: true });

// --- Mongoose Middleware (Pre-save Hook) for Hashing ---
// This runs before saving the user document to hash the password if it's new or modified.
UserSchema.pre<IUser>('save', async function (next) {
  // Only run if the password field is being modified
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// --- Instance Method to Compare Passwords ---
UserSchema.methods.matchPassword = async function (enteredPassword: string) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// --- Instance Method to Generate JWT ---
UserSchema.methods.generateAuthToken = function (): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  // Use 'this._id' (Types.ObjectId) and cast to string for JWT payload
  return jwt.sign({ id: this._id.toString() }, secret, {
    expiresIn: '1d', // Token Expiration for security and session management
  });
};

export default model<IUser>('User', UserSchema);