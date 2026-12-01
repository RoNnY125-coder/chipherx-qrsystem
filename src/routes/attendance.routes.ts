import { Router } from "express";
import { z } from "zod";
import { AttendanceController } from "../controllers/attendance.controller";
import { staffAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { attendanceResetRateLimiter, attendanceScanRateLimiter } from "../middleware/rateLimiter";
import type { Request, Response, NextFunction } from "express";

const router = Router();

const scanAttendanceSchema = z.object({
  qrToken: z.string().trim().min(1, "QR token is required"),
});

// Primary event-day scanning route
router.post(
  "/scan",
  attendanceScanRateLimiter,
  staffAuth,
  validateBody(scanAttendanceSchema),
  AttendanceController.scan
);

// Reset attendance records (for testing & demo presentation)
router.post("/reset", attendanceResetRateLimiter, staffAuth, (_req: Request, res: Response, next: NextFunction) => {
  if (process.env.ALLOW_DEMO_RESET !== "true") {
    res.status(403).json({ success: false, message: "Reset is disabled" });
    return;
  }
  next();
}, AttendanceController.reset);

export default router;
