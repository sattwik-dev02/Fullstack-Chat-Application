import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { X, Crown, UserMinus, UserPlus, Shield } from 'lucide-react';
import AddMembersModal from './AddMembersModal';

const MemberListModal = ({ isOpen, onClose, group }) => {
    const { removeMember, promoteToAdmin, demoteFromAdmin } = useChatStore();
    const { authUser } = useAuthStore();
    const [showAddMembers, setShowAddMembers] = useState(false);

    if (!isOpen || !group) return null;

    const isAdmin = group.admins?.some(admin => 
        (typeof admin === 'object' ? admin._id : admin) === authUser?._id
    );

    const isCurrentUserAdmin = (member) => {
        const memberId = typeof member === 'object' ? member._id : member;
        return group.admins?.some(admin => 
            (typeof admin === 'object' ? admin._id : admin) === memberId
        );
    };

    const handleRemoveMember = async (memberId) => {
        if (!window.confirm('Are you sure you want to remove this member?')) return;
        try {
            await removeMember(group._id, memberId);
        } catch (error) {
            console.error('Failed to remove member:', error);
        }
    };

    const handlePromote = async (memberId) => {
        try {
            await promoteToAdmin(group._id, memberId);
        } catch (error) {
            console.error('Failed to promote member:', error);
        }
    };

    const handleDemote = async (memberId) => {
        if (!window.confirm('Are you sure you want to demote this admin?')) return;
        try {
            await demoteFromAdmin(group._id, memberId);
        } catch (error) {
            console.error('Failed to demote admin:', error);
        }
    };

    const members = group.members || [];
    const admins = group.admins || [];

    return (
        <>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
                    <div className="flex items-center justify-between p-5 border-b border-base-300">
                        <h3 className="text-lg font-semibold">Group Members</h3>
                        <div className="flex items-center gap-2">
                            {isAdmin && (
                                <button
                                    onClick={() => setShowAddMembers(true)}
                                    className="btn btn-sm btn-primary"
                                    title="Add Members"
                                >
                                    <UserPlus className="size-4" />
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className="btn btn-sm btn-ghost btn-circle"
                            >
                                <X className="size-5" />
                            </button>
                        </div>
                    </div>

                    <div className="overflow-y-auto p-5 flex-1">
                        <div className="space-y-2">
                            {members.map((member) => {
                                const memberObj = typeof member === 'object' ? member : null;
                                const memberId = memberObj?._id || member;
                                const memberName = memberObj?.fullName || 'Unknown';
                                const memberPic = memberObj?.profilePic || "/avatar.png";
                                const isMemberAdmin = isCurrentUserAdmin(member);
                                const isCurrentUser = memberId === authUser?._id;

                                return (
                                    <div
                                        key={memberId}
                                        className="flex items-center justify-between p-3 rounded-lg hover:bg-base-300"
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <img
                                                src={memberPic}
                                                alt={memberName}
                                                className="size-10 rounded-full"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium truncate">{memberName}</span>
                                                    {isMemberAdmin && (
                                                        <Crown className="size-4 text-yellow-500" />
                                                    )}
                                                    {isCurrentUser && (
                                                        <span className="text-xs text-zinc-500">(You)</span>
                                                    )}
                                                </div>
                                                <div className="text-sm text-zinc-400">
                                                    {isMemberAdmin ? 'Admin' : 'Member'}
                                                </div>
                                            </div>
                                        </div>

                                        {isAdmin && !isCurrentUser && (
                                            <div className="flex items-center gap-2">
                                                {isMemberAdmin ? (
                                                    <button
                                                        onClick={() => handleDemote(memberId)}
                                                        className="btn btn-sm btn-ghost"
                                                        title="Demote from admin"
                                                    >
                                                        <Shield className="size-4" />
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handlePromote(memberId)}
                                                        className="btn btn-sm btn-ghost"
                                                        title="Promote to admin"
                                                    >
                                                        <UserPlus className="size-4" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleRemoveMember(memberId)}
                                                    className="btn btn-sm btn-ghost text-red-500"
                                                    title="Remove member"
                                                >
                                                    <UserMinus className="size-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {members.length === 0 && (
                            <div className="text-center text-zinc-500 py-8">
                                No members found
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <AddMembersModal
                isOpen={showAddMembers}
                onClose={() => setShowAddMembers(false)}
                group={group}
            />
        </>
    );
};

export default MemberListModal;