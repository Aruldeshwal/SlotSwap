import type { Request, Response } from 'express';
import User from '../models/User';
import type { IUser } from '../models/User';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || !password
    ) {
      res.status(400).json({ message: 'Name, email, and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` });
      return;
    }

    const userExists = await User.findOne({ email: normalizedEmail });

    if (userExists) {
      res.status(400).json({ message: 'User already exists with this email address.' });
      return;
    }

    const user: IUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    // The pre-save hook in the model hashes the password before this save operation completes.
    await user.save();

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token: user.generateAuthToken(), // Generate and return the JWT
    });
  } catch (error) {
    console.error(`Registration error: ${error}`);
    res.status(500).json({ message: 'Server error during user registration.' });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || !password
    ) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    // Check if user exists and if the provided password matches the hashed password
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: user.generateAuthToken(), // Generate and return the JWT
      });
    } else {
      // Use a generic 401 response for both cases to mitigate enumeration attacks
      res.status(401).json({ message: 'Invalid credentials: Email or password incorrect.' });
    }
  } catch (error) {
    console.error(`Login error: ${error}`);
    res.status(500).json({ message: 'Server error during user authentication.' });
  }
};
