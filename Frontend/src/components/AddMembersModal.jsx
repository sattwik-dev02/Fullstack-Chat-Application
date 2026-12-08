import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { X, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

const AddMembersModal = ({ isOpen, onClose, group }) => {
    const [selectedMembers, setSelectedMembers] = useState([]);
    const { users, addMembers } = useChatStore();
    const { authUser } = useAuthStore();
    const [isAdding, setIsAdding] = useState(false);

    if (!isOpen || !group) return null;

    // Get current member IDs
    const currentMemberIds = group.members?.map(m => 
        typeof m === 'object' ? m._id : m
    ) || [];

    // Filter out current user and existing members
    const availableUsers = users.filter(user => 
        user._id !== authUser?._id && !currentMemberIds.includes(user._id)
    );

    const toggleMember = (userId) => {
        setSelectedMembers(prev => 
            prev.includes(userId) 
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (selectedMembers.length === 0) {
            toast.error('Please select at least one member');
            return;
        }

        setIsAdding(true);
        try {
            await addMembers(group._id, selectedMembers);
            setSelectedMembers([]);
            onClose();
        } catch (error) {
            console.error('Failed to add members:', error);
        } finally {
            setIsAdding(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between p-5 border-b border-base-300">
                    <div className="flex items-center gap-2">
                        <UserPlus className="size-5" />
                        <h3 className="text-lg font-semibold">Add Members</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn btn-sm btn-ghost btn-circle"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <div>
                        <label className="label">
                            <span className="label-text">Select Members</span>
                            <span className="label-text-alt">
                                {selectedMembers.length} selected
                            </span>
                        </label>
                        <div className="max-h-60 overflow-y-auto border border-base-300 rounded-lg p-2 space-y-2">
                            {availableUsers.length === 0 ? (
                                <div className="text-center text-zinc-500 py-4">
                                    No users available to add
                                </div>
                            ) : (
                                availableUsers.map((user) => (
                                    <label
                                        key={user._id}
                                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-300 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedMembers.includes(user._id)}
                                            onChange={() => toggleMember(user._id)}
                                            className="checkbox checkbox-sm"
                                        />
                                        <img
                                            src={user.profilePic || "/avatar.png"}
                                            alt={user.fullName}
                                            className="size-10 rounded-full"
                                        />
                                        <span className="font-medium">{user.fullName}</span>
                                    </label>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-ghost"
                            disabled={isAdding}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isAdding || selectedMembers.length === 0}
                        >
                            {isAdding ? (
                                <span className="loading loading-spinner loading-sm"></span>
                            ) : (
                                'Add Members'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddMembersModal;
