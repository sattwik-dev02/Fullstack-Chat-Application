import Group from "../models/group.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getGroupMemberSocketIds, io } from "../lib/socket.js";

export const createGroup = async (req, res) => {
    try {
        const { name, members } = req.body;
        const createdBy = req.user._id;

        if (!name || !members || !Array.isArray(members) || members.length === 0) {
            return res.status(400).json({ error: "Group name and at least one member are required" });
        }

        // Add creator to members if not already included
        const allMembers = [...new Set([createdBy.toString(), ...members])];

        const newGroup = new Group({
            name,
            description: req.body.description || "",
            members: allMembers,
            admins: [createdBy], // Creator is automatically an admin
            createdBy,
        });

        await newGroup.save();
        await newGroup.populate("members", "fullName profilePic email");
        await newGroup.populate("admins", "fullName profilePic email");
        await newGroup.populate("createdBy", "fullName profilePic");

        res.status(201).json(newGroup);
    } catch (error) {
        console.log("Error in createGroup controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getGroups = async (req, res) => {
    try {
        const loggedInUserId = req.user._id;

        const groups = await Group.find({
            members: loggedInUserId
        })
        .populate("members", "fullName profilePic email")
        .populate("admins", "fullName profilePic email")
        .populate("createdBy", "fullName profilePic")
        .sort({ updatedAt: -1 });

        res.status(200).json(groups);
    } catch (error) {
        console.error("Error in getGroups: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getGroupMessages = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const myId = req.user._id;

        // Verify user is a member of the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        const isMember = group.members.some(member => 
            member.toString() === myId.toString()
        );
        if (!isMember) {
            return res.status(403).json({ error: "You are not a member of this group" });
        }

        const messages = await Message.find({ groupId })
            .populate("senderId", "fullName profilePic")
            .sort({ createdAt: 1 });

        res.status(200).json(messages);
    } catch (error) {
        console.log("Error in getGroupMessages controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const sendGroupMessage = async (req, res) => {
    try {
        const { text, image } = req.body;
        const { id: groupId } = req.params;
        const senderId = req.user._id;

        // Verify user is a member of the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        const isMember = group.members.some(member =>
            member.toString() === senderId.toString()
        );
        if (!isMember) {
            return res.status(403).json({ error: "You are not a member of this group" });
        }

        let imageUrl;
        if (image) {
            // Upload base64 image to cloudinary
            const uploadResponse = await cloudinary.uploader.upload(image);
            imageUrl = uploadResponse.secure_url;
        }

        const newMessage = new Message({
            senderId,
            groupId,
            text,
            image: imageUrl,
        });

        await newMessage.save();
        await newMessage.populate("senderId", "fullName profilePic");

        // Broadcast to all group members
        const memberSocketIds = await getGroupMemberSocketIds(groupId);
        if (memberSocketIds.length > 0) {
            io.to(memberSocketIds).emit("newMessage", newMessage);
        }

        res.status(201).json(newMessage);
    } catch (error) {
        console.log("Error in sendGroupMessage controller: ", error.message);
        console.log("Error stack:", error.stack);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Helper function to check if user is admin
const isAdmin = (group, userId) => {
    return group.admins.some(admin => admin.toString() === userId.toString());
};

// Leave group
export const leaveGroup = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        const isMember = group.members.some(member => 
            member.toString() === userId.toString()
        );
        if (!isMember) {
            return res.status(403).json({ error: "You are not a member of this group" });
        }

        // If user is the only admin, prevent leaving (or transfer ownership)
        if (isAdmin(group, userId) && group.admins.length === 1) {
            return res.status(400).json({ 
                error: "Cannot leave group. You are the only admin. Please transfer ownership or delete the group." 
            });
        }

        // Remove from members and admins
        group.members = group.members.filter(member => member.toString() !== userId.toString());
        group.admins = group.admins.filter(admin => admin.toString() !== userId.toString());

        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");

        res.status(200).json({ message: "Left group successfully", group });
    } catch (error) {
        console.log("Error in leaveGroup controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Add members to group
export const addMembers = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const { memberIds } = req.body; // Array of user IDs
        const userId = req.user._id;

        if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
            return res.status(400).json({ error: "Member IDs array is required" });
        }

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        // Check if user is admin
        if (!isAdmin(group, userId)) {
            return res.status(403).json({ error: "Only admins can add members" });
        }

        // Verify all member IDs exist
        const users = await User.find({ _id: { $in: memberIds } });
        if (users.length !== memberIds.length) {
            return res.status(400).json({ error: "Some user IDs are invalid" });
        }

        // Add new members (avoid duplicates)
        const existingMemberIds = group.members.map(m => m.toString());
        const newMemberIds = memberIds.filter(id => !existingMemberIds.includes(id.toString()));
        
        if (newMemberIds.length === 0) {
            return res.status(400).json({ error: "All users are already members" });
        }

        group.members = [...group.members, ...newMemberIds];
        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");

        res.status(200).json({ message: "Members added successfully", group });
    } catch (error) {
        console.log("Error in addMembers controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Remove member from group
export const removeMember = async (req, res) => {
    try {
        const { id: groupId, userId: memberId } = req.params;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        // Check if user is admin
        if (!isAdmin(group, userId)) {
            return res.status(403).json({ error: "Only admins can remove members" });
        }

        // Cannot remove yourself (use leaveGroup instead)
        if (memberId === userId.toString()) {
            return res.status(400).json({ error: "Use leave group to remove yourself" });
        }

        // Cannot remove the only admin
        if (isAdmin(group, memberId) && group.admins.length === 1) {
            return res.status(400).json({ error: "Cannot remove the only admin" });
        }

        // Remove from members and admins
        group.members = group.members.filter(member => member.toString() !== memberId);
        group.admins = group.admins.filter(admin => admin.toString() !== memberId);

        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");

        res.status(200).json({ message: "Member removed successfully", group });
    } catch (error) {
        console.log("Error in removeMember controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Update group (name, description, profilePic)
export const updateGroup = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const { name, description, profilePic } = req.body;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        // Check if user is admin
        if (!isAdmin(group, userId)) {
            return res.status(403).json({ error: "Only admins can update group" });
        }

        // Update fields
        if (name !== undefined) group.name = name;
        if (description !== undefined) group.description = description;
        
        if (profilePic) {
            // Upload to cloudinary if it's a base64 image
            const uploadResponse = await cloudinary.uploader.upload(profilePic);
            group.profilePic = uploadResponse.secure_url;
        }

        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");
        await group.populate("createdBy", "fullName profilePic");

        res.status(200).json({ message: "Group updated successfully", group });
    } catch (error) {
        console.log("Error in updateGroup controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Promote member to admin
export const promoteToAdmin = async (req, res) => {
    try {
        const { id: groupId, userId: memberId } = req.params;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        // Check if user is admin
        if (!isAdmin(group, userId)) {
            return res.status(403).json({ error: "Only admins can promote members" });
        }

        // Check if member exists
        const isMember = group.members.some(member => member.toString() === memberId);
        if (!isMember) {
            return res.status(400).json({ error: "User is not a member of this group" });
        }

        // Check if already admin
        if (isAdmin(group, memberId)) {
            return res.status(400).json({ error: "User is already an admin" });
        }

        group.admins.push(memberId);
        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");

        res.status(200).json({ message: "Member promoted to admin", group });
    } catch (error) {
        console.log("Error in promoteToAdmin controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Demote admin to member
export const demoteFromAdmin = async (req, res) => {
    try {
        const { id: groupId, userId: memberId } = req.params;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: "Group not found" });
        }

        // Check if user is admin
        if (!isAdmin(group, userId)) {
            return res.status(403).json({ error: "Only admins can demote members" });
        }

        // Cannot demote yourself
        if (memberId === userId.toString()) {
            return res.status(400).json({ error: "Cannot demote yourself" });
        }

        // Cannot demote the only admin
        if (group.admins.length === 1) {
            return res.status(400).json({ error: "Cannot demote the only admin" });
        }

        // Check if user is admin
        if (!isAdmin(group, memberId)) {
            return res.status(400).json({ error: "User is not an admin" });
        }

        group.admins = group.admins.filter(admin => admin.toString() !== memberId);
        await group.save();
        await group.populate("members", "fullName profilePic email");
        await group.populate("admins", "fullName profilePic email");

        res.status(200).json({ message: "Admin demoted to member", group });
    } catch (error) {
        console.log("Error in demoteFromAdmin controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};
