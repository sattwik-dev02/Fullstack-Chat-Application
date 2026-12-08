import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { X, Users } from 'lucide-react';
import toast from 'react-hot-toast';

const CreateGroupModal = ({ isOpen, onClose }) => {
    const [groupName, setGroupName] = useState('');
    const [selectedMembers, setSelectedMembers] = useState([]);
    const { users, createGroup, getGroups } = useChatStore();
    const { authUser } = useAuthStore();
    const [isCreating, setIsCreating] = useState(false);

    // Filter out the current user from the list
    const availableUsers = users.filter(user => user._id !== authUser?._id);

    const toggleMember = (userId) => {
        setSelectedMembers(prev => 
            prev.includes(userId) 
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!groupName.trim()) {
            toast.error('Please enter a group name');
            return;
        }

        if (selectedMembers.length === 0) {
            toast.error('Please select at least one member');
            return;
        }

        setIsCreating(true);
        try {
            await createGroup({
                name: groupName.trim(),
                description: "",
                members: selectedMembers
            });
            await getGroups();
            toast.success('Group created successfully!');
            setGroupName('');
            setSelectedMembers([]);
            onClose();
        } catch (error) {
            console.error('Failed to create group:', error);
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between p-5 border-b border-base-300">
                    <div className="flex items-center gap-2">
                        <Users className="size-5" />
                        <h3 className="text-lg font-semibold">Create New Group</h3>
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
                            <span className="label-text">Group Name</span>
                        </label>
                        <input
                            type="text"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            placeholder="Enter group name"
                            className="input input-bordered w-full"
                            required
                        />
                    </div>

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
                                    No users available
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
                            disabled={isCreating}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isCreating}
                        >
                            {isCreating ? (
                                <span className="loading loading-spinner loading-sm"></span>
                            ) : (
                                'Create Group'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateGroupModal;
