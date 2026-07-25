import type { Request, Response, NextFunction } from "express";

const authorizeAdmin = (req: Request, res: Response, next: NextFunction) => {
  const user = req.user;

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated",
    });
  }

  if (user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Not authorized",
    });
  }

  return next();
};

export default authorizeAdmin;
