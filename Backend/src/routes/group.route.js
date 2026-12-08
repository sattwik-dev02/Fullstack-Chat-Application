import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { 
    createGroup, 
    getGroups, 
    getGroupMessages, 
    sendGroupMessage,
    leaveGroup,
    addMembers,
    removeMember,
    updateGroup,
    promoteToAdmin,
    demoteFromAdmin
} from "../controllers/group.controller.js";

const router = express.Router();

router.post("/", protectRoute, createGroup);
router.get("/", protectRoute, getGroups);
router.get("/:id/messages", protectRoute, getGroupMessages);
router.post("/:id/messages", protectRoute, sendGroupMessage);
router.post("/:id/leave", protectRoute, leaveGroup);
router.post("/:id/members", protectRoute, addMembers);
router.delete("/:id/members/:userId", protectRoute, removeMember);
router.patch("/:id", protectRoute, updateGroup);
router.post("/:id/admins/:userId", protectRoute, promoteToAdmin);
router.delete("/:id/admins/:userId", protectRoute, demoteFromAdmin);

export default router;
