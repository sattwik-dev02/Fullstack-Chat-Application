import React, { useState, useRef } from 'react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { X, Settings, UserPlus, Users, LogOut, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import AddMembersModal from './AddMembersModal';
import MemberListModal from './MemberListModal';

const GroupSettingsModal = ({ isOpen, onClose, group }) => {
    const [activeTab, setActiveTab] = useState('general'); // 'general', 'members'
    const [showAddMembers, setShowAddMembers] = useState(false);
    const [showMemberList, setShowMemberList] = useState(false);
    const [groupName, setGroupName] = useState(group?.name || '');
    const [description, setDescription] = useState(group?.description || '');
    const [imagePreview, setImagePreview] = useState(null);
    const fileInputRef = useRef(null);
    const { updateGroup, leaveGroup } = useChatStore();
    const { authUser } = useAuthStore();
    const [isUpdating, setIsUpdating] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    React.useEffect(() => {
        if (group) {
            setGroupName(group.name || '');
            setDescription(group.description || '');
            setImagePreview(null);
        }
    }, [group]);

    if (!isOpen || !group) return null;

    const isAdmin = group.admins?.some(admin => 
        (typeof admin === 'object' ? admin._id : admin) === authUser?._id
    );

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file.type.startsWith("image/")) {
            toast.error("Please select an image file!");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleUpdateGroup = async (e) => {
        e.preventDefault();
        
        // Double check admin status before submitting
        if (!isAdmin) {
            toast.error('Only admins can update group settings');
            return;
        }

        if (!groupName.trim()) {
            toast.error('Group name is required');
            return;
        }

        setIsUpdating(true);
        try {
            await updateGroup(group._id, {
                name: groupName.trim(),
                description: description.trim(),
                profilePic: imagePreview
            });
            onClose();
        } catch (error) {
            console.error('Failed to update group:', error);
        } finally {
            setIsUpdating(false);
        }
    };

    const handleLeaveGroup = async () => {
        if (!window.confirm('Are you sure you want to leave this group?')) return;
        
        setIsLeaving(true);
        try {
            await leaveGroup(group._id);
            onClose();
        } catch (error) {
            console.error('Failed to leave group:', error);
        } finally {
            setIsLeaving(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
                    <div className="flex items-center justify-between p-5 border-b border-base-300">
                        <div className="flex items-center gap-2">
                            <Settings className="size-5" />
                            <h3 className="text-lg font-semibold">Group Settings</h3>
                        </div>
                        <button
                            onClick={onClose}
                            className="btn btn-sm btn-ghost btn-circle"
                        >
                            <X className="size-5" />
                        </button>
                    </div>

                    <div className="flex flex-1 overflow-hidden">
                        {/* Sidebar */}
                        <div className="w-48 border-r border-base-300 p-4 space-y-1">
                            <button
                                onClick={() => setActiveTab('general')}
                                className={`w-full btn btn-sm justify-start ${activeTab === 'general' ? 'btn-primary' : 'btn-ghost'}`}
                            >
                                <Settings className="size-4" />
                                General
                            </button>
                            <button
                                onClick={() => setActiveTab('members')}
                                className={`w-full btn btn-sm justify-start ${activeTab === 'members' ? 'btn-primary' : 'btn-ghost'}`}
                            >
                                <Users className="size-4" />
                                Members
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-5">
                            {activeTab === 'general' && (
                                <form onSubmit={handleUpdateGroup} className="space-y-4">
                                    {!isAdmin && (
                                        <div className="alert alert-info">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                            </svg>
                                            <span>Only group admins can edit group settings.</span>
                                        </div>
                                    )}

                                    <div>
                                        <label className="label">
                                            <span className="label-text">Group Name</span>
                                            {isAdmin && (
                                                <span className="label-text-alt text-primary">Admin only</span>
                                            )}
                                        </label>
                                        <input
                                            type="text"
                                            value={groupName}
                                            onChange={(e) => setGroupName(e.target.value)}
                                            className="input input-bordered w-full"
                                            required
                                            disabled={!isAdmin}
                                            readOnly={!isAdmin}
                                        />
                                    </div>

                                    <div>
                                        <label className="label">
                                            <span className="label-text">Description</span>
                                            {isAdmin && (
                                                <span className="label-text-alt text-primary">Admin only</span>
                                            )}
                                        </label>
                                        <textarea
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            className="textarea textarea-bordered w-full"
                                            rows="3"
                                            placeholder="Add a description for your group..."
                                            disabled={!isAdmin}
                                            readOnly={!isAdmin}
                                        />
                                    </div>

                                    {isAdmin && (
                                        <div>
                                            <label className="label">
                                                <span className="label-text">Group Picture</span>
                                            </label>
                                            {imagePreview && (
                                                <div className="mb-3 flex items-center gap-2">
                                                    <div className="relative">
                                                        <img
                                                            src={imagePreview}
                                                            alt="Preview"
                                                            className="w-20 h-20 object-cover rounded-lg border"
                                                        />
                                                        <button
                                                            onClick={removeImage}
                                                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300 flex items-center justify-center"
                                                            type="button"
                                                        >
                                                            <X className="size-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                ref={fileInputRef}
                                                onChange={handleImageChange}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="btn btn-sm btn-outline"
                                            >
                                                <ImageIcon className="size-4" />
                                                {imagePreview ? 'Change Picture' : 'Upload Picture'}
                                            </button>
                                        </div>
                                    )}

                                    {isAdmin && (
                                        <div className="flex gap-2 justify-end pt-4">
                                            <button
                                                type="button"
                                                onClick={onClose}
                                                className="btn btn-ghost"
                                                disabled={isUpdating}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="btn btn-primary"
                                                disabled={isUpdating}
                                            >
                                                {isUpdating ? (
                                                    <span className="loading loading-spinner loading-sm"></span>
                                                ) : (
                                                    'Save Changes'
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </form>
                            )}

                            {activeTab === 'members' && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-medium">Members ({group.members?.length || 0})</h4>
                                            <p className="text-sm text-zinc-400">Manage group members</p>
                                        </div>
                                        {isAdmin && (
                                            <button
                                                onClick={() => setShowAddMembers(true)}
                                                className="btn btn-sm btn-primary"
                                            >
                                                <UserPlus className="size-4" />
                                                Add Members
                                            </button>
                                        )}
                                    </div>

                                    <button
                                        onClick={() => setShowMemberList(true)}
                                        className="btn btn-outline w-full"
                                    >
                                        <Users className="size-4" />
                                        View All Members
                                    </button>

                                    <div className="divider"></div>

                                    <div>
                                        <h4 className="font-medium mb-2">Danger Zone</h4>
                                        <button
                                            onClick={handleLeaveGroup}
                                            className="btn btn-error btn-outline"
                                            disabled={isLeaving}
                                        >
                                            {isLeaving ? (
                                                <span className="loading loading-spinner loading-sm"></span>
                                            ) : (
                                                <>
                                                    <LogOut className="size-4" />
                                                    Leave Group
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <AddMembersModal
                isOpen={showAddMembers}
                onClose={() => setShowAddMembers(false)}
                group={group}
            />

            <MemberListModal
                isOpen={showMemberList}
                onClose={() => setShowMemberList(false)}
                group={group}
            />
        </>
    );
};

export default GroupSettingsModal;
