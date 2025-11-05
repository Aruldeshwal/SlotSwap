declare namespace Express {
  export interface Request {
    // Define the structure of the 'user' object you attach.
    // Assuming your user object has an 'id' which is a string.
    user?: {
      id: string;
    };
  }
}