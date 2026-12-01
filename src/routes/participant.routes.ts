import { Router } from "express";
import { ParticipantController } from "../controllers/participant.controller";
import { adminAuth } from "../middleware/adminAuth";
import { participantLookupRateLimiter } from "../middleware/rateLimiter";

const router = Router();

// Lookup participant info
router.get("/by-email/:email", participantLookupRateLimiter, ParticipantController.getByEmail);
router.post("/lookup-qr", participantLookupRateLimiter, ParticipantController.lookupByQr);
router.get("/:id", adminAuth, ParticipantController.getById);
router.get("/", adminAuth, ParticipantController.list);

export default router;
