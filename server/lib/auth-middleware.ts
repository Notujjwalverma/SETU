import { Request, Response, NextFunction } from 'express';

// Admin middleware
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  console.log('Admin check - Session:', req.session?.user?.role || 'no role');
  if (req.session?.user?.role === 'admin') {
    req.user = req.session.user;
    next();
  } else {
    console.log('Admin access denied - Role:', req.session?.user?.role || 'none');
    res.status(403).json({ success: false, message: "Admin access required" });
  }
};

// Authentication middleware
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  console.log('Auth check - Session user:', req.session?.user ? 'exists' : 'missing');
  if (req.session?.user) {
    req.user = req.session.user;
    next();
  } else {
    console.log('Authentication failed - No session user');
    res.status(401).json({ success: false, message: "Authentication required" });
  }
};