import type { Request, Response } from 'express';
import User from '../models/User';
import type { IUser } from '../models/User';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;

  try {
    const userExists = await User.findOne({ email });

    if (userExists) {
      res.status(400).json({ message: 'User already exists with this email address.' });
      return;
    }

    const user: IUser = new User({ name, email, password });
    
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
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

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