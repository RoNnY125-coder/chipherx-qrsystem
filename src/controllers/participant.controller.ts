import { Request, Response, NextFunction } from "express";
import { ParticipantService } from "../services/participant.service";

export class ParticipantController {
  /**
   * GET /api/participants/:id
   * Retrieves participant and their team name by participant ID.
   */
  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await ParticipantService.getParticipantById(id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/participants/by-email/:email
   * Retrieves participant and their team name by participant email.
   */
  static async getByEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const email = req.params.email as string;
      const data = await ParticipantService.getParticipantByEmail(email);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/participants/lookup-qr
   * Retrieves participant and team name from their QR token without marking attendance.
   */
  static async lookupByQr(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { qrToken } = req.body;
      if (!qrToken) {
        res.status(400).json({ success: false, message: "qrToken is required." });
        return;
      }
      const data = await ParticipantService.getParticipantByQrToken(qrToken);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/participants
   * Lists participants or filters by teamName/search.
   */
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const search = typeof req.query.search === "string" ? req.query.search : undefined;
      const teamName = typeof req.query.teamName === "string" ? req.query.teamName : undefined;
      const data = await ParticipantService.listParticipants({ search, teamName });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
