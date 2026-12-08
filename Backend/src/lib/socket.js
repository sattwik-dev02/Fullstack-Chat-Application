import {Server} from "socket.io";
import http from "http";
import express from "express";
import Group from "../models/group.model.js";

const app=express();
const server=http.createServer(app);

const io=new Server(server, {
    cors: {
        origin: ["http://localhost:5173"],
    },
});

export function getReceiverSocketId(userId) {
    return userSocketMap[userId];
}

export async function getGroupMemberSocketIds(groupId) {
    try {
        const group = await Group.findById(groupId);
        if (!group) return [];

        // Handle both populated and non-populated members
        const memberIds = group.members.map(member => {
            return typeof member === 'object' ? member._id.toString() : member.toString();
        });
        
        const socketIds = memberIds
            .map(userId => userSocketMap[userId])
            .filter(socketId => socketId !== undefined);

        return socketIds;
    } catch (error) {
        console.error("Error in getGroupMemberSocketIds: ", error.message);
        return [];
    }
}

// used to store online users
const userSocketMap={}; // {userId: socketId}

io.on("connection", (socket) => {
    console.log("A user connected ",socket.id);

    const userId=socket.handshake.query.userId;
    if(userId) userSocketMap[userId]=socket.id;

    // io.emit() is used to send events to all the connected clients
    io.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("disconnect", () => {
        console.log("A user disconnected ",socket.id);
        delete userSocketMap[userId];
        io.emit("getOnlineUsers", Object.keys(userSocketMap));
    });
});

export {io, app, server};