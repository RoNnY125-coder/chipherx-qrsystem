import { Router } from "express";
import { ParticipantController } from "../controllers/participant.controller";

const router = Router();

// Lookup participant info
router.get("/by-email/:email", ParticipantController.getByEmail);
router.post("/lookup-qr", ParticipantController.lookupByQr);
router.get("/:id", ParticipantController.getById);
router.get("/", ParticipantController.list);

export default router;
