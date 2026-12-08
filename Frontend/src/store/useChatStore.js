import {create} from "zustand"
import toast from "react-hot-toast"
import { axiosInstance } from "../lib/axios"
import {useAuthStore} from "./useAuthStore"

export const useChatStore=create((set,get) => ({
    messages: [],
    users: [],
    groups: [],
    selectedUser: null,
    selectedGroup: null,
    chatType: null, // 'individual' or 'group'
    isUsersLoading: false,
    isGroupsLoading: false,
    isMessagesLoading: false,

    getUsers: async () => {
        set({ isUsersLoading: true});
        try {
            const res=await axiosInstance.get("/messages/users");
            set({users: res.data});
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch users");
        } finally {
            set({ isUsersLoading: false });
        }
    },

    getGroups: async () => {
        set({ isGroupsLoading: true });
        try {
            const res = await axiosInstance.get("/groups");
            set({ groups: res.data });
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch groups");
        } finally {
            set({ isGroupsLoading: false });
        }
    },

    getMessages: async (userId) => {
        set({ isMessagesLoading: true });
        try {
            const res=await axiosInstance.get(`/messages/${userId}`);
            set({messages: res.data});
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch messages");
        } finally {
            set({ isMessagesLoading: false});
        }
    },

    getGroupMessages: async (groupId) => {
        set({ isMessagesLoading: true });
        try {
            const res = await axiosInstance.get(`/groups/${groupId}/messages`);
            set({ messages: res.data });
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch group messages");
        } finally {
            set({ isMessagesLoading: false });
        }
    },

    sendMessage: async (messageData) => {
        const {selectedUser, messages}=get()
        if(!selectedUser) return;
        try {
            const res=await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
            set({messages:[...messages,res.data]})
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to send message");
        }
    },

    sendGroupMessage: async (messageData) => {
        const {selectedGroup, messages} = get();
        if(!selectedGroup) return;
        try {
            const res = await axiosInstance.post(`/groups/${selectedGroup._id}/messages`, messageData);
            set({ messages: [...messages, res.data] });
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to send group message");
        }
    },

    createGroup: async (groupData) => {
        try {
            const res = await axiosInstance.post("/groups", groupData);
            const newGroup = res.data;
            set({ groups: [...get().groups, newGroup] });
            return newGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to create group");
            throw error;
        }
    },

    leaveGroup: async (groupId) => {
        try {
            await axiosInstance.post(`/groups/${groupId}/leave`);
            set({ groups: get().groups.filter(g => g._id !== groupId) });
            const { selectedGroup } = get();
            if (selectedGroup?._id === groupId) {
                set({ selectedGroup: null, chatType: null, messages: [] });
            }
            toast.success("Left group successfully");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to leave group");
            throw error;
        }
    },

    addMembers: async (groupId, memberIds) => {
        try {
            const res = await axiosInstance.post(`/groups/${groupId}/members`, { memberIds });
            const updatedGroup = res.data.group;
            set({ 
                groups: get().groups.map(g => g._id === groupId ? updatedGroup : g),
                selectedGroup: get().selectedGroup?._id === groupId ? updatedGroup : get().selectedGroup
            });
            toast.success("Members added successfully");
            return updatedGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to add members");
            throw error;
        }
    },

    removeMember: async (groupId, userId) => {
        try {
            const res = await axiosInstance.delete(`/groups/${groupId}/members/${userId}`);
            const updatedGroup = res.data.group;
            set({ 
                groups: get().groups.map(g => g._id === groupId ? updatedGroup : g),
                selectedGroup: get().selectedGroup?._id === groupId ? updatedGroup : get().selectedGroup
            });
            toast.success("Member removed successfully");
            return updatedGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to remove member");
            throw error;
        }
    },

    updateGroup: async (groupId, updateData) => {
        try {
            const res = await axiosInstance.patch(`/groups/${groupId}`, updateData);
            const updatedGroup = res.data.group;
            const currentSelectedGroup = get().selectedGroup;
            
            // Update groups list and selected group
            set({ 
                groups: get().groups.map(g => g._id === groupId ? updatedGroup : g),
                selectedGroup: currentSelectedGroup?._id === groupId ? updatedGroup : currentSelectedGroup
            });
            toast.success("Group updated successfully");
            return updatedGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to update group");
            throw error;
        }
    },

    promoteToAdmin: async (groupId, userId) => {
        try {
            const res = await axiosInstance.post(`/groups/${groupId}/admins/${userId}`);
            const updatedGroup = res.data.group;
            set({ 
                groups: get().groups.map(g => g._id === groupId ? updatedGroup : g),
                selectedGroup: get().selectedGroup?._id === groupId ? updatedGroup : get().selectedGroup
            });
            toast.success("Member promoted to admin");
            return updatedGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to promote member");
            throw error;
        }
    },

    demoteFromAdmin: async (groupId, userId) => {
        try {
            const res = await axiosInstance.delete(`/groups/${groupId}/admins/${userId}`);
            const updatedGroup = res.data.group;
            set({ 
                groups: get().groups.map(g => g._id === groupId ? updatedGroup : g),
                selectedGroup: get().selectedGroup?._id === groupId ? updatedGroup : get().selectedGroup
            });
            toast.success("Admin demoted to member");
            return updatedGroup;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to demote admin");
            throw error;
        }
    },

    subscribeToMessages: () => {
        const {selectedUser, selectedGroup, chatType} = get();
        if(!selectedUser && !selectedGroup) return;

        const socket=useAuthStore.getState().socket;
        if(!socket) return;

        socket.on("newMessage", (newMessage) => {
            const {messages, selectedUser: currentUser, selectedGroup: currentGroup, chatType: currentType} = get();
            const authUserId = useAuthStore.getState().authUser?._id;
            
            if(currentType === 'individual' && currentUser) {
                // For individual chat, show messages between current user and selected user
                const senderId = typeof newMessage.senderId === 'object' ? newMessage.senderId._id : newMessage.senderId;
                const receiverId = typeof newMessage.receiverId === 'object' ? newMessage.receiverId._id : newMessage.receiverId;
                
                // Message should be between authUser and selectedUser
                const isRelevantMessage = 
                    (senderId === authUserId && receiverId === currentUser._id) ||
                    (senderId === currentUser._id && receiverId === authUserId);
                
                if(!isRelevantMessage || newMessage.groupId) return;
            } else if(currentType === 'group' && currentGroup) {
                // For group chat, only show messages from the selected group
                const groupId = typeof newMessage.groupId === 'object' ? newMessage.groupId._id : newMessage.groupId;
                if(groupId !== currentGroup._id || newMessage.receiverId) return;
            } else {
                return;
            }

            // Don't add duplicate messages
            const messageExists = messages.some(msg => msg._id === newMessage._id);
            if(messageExists) return;

            set({
                messages: [...messages, newMessage],
            });
        });
    },

    unsubscribeFromMessages: () => {
        const socket=useAuthStore.getState().socket;
        if(socket) {
            socket.off("newMessage");
        }
    },

    setSelectedUser: (selectedUser) => set({
        selectedUser, 
        selectedGroup: null, 
        chatType: selectedUser ? 'individual' : null,
        messages: []
    }),

    setSelectedGroup: (selectedGroup) => set({
        selectedGroup,
        selectedUser: null,
        chatType: selectedGroup ? 'group' : null,
        messages: []
    }),
}));