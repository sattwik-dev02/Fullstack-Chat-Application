import React, { useEffect, useState } from 'react'
import { useChatStore } from '../store/useChatStore'
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from './skeletons/SidebarSkeleton';
import { Users, UserPlus, MessageSquare } from 'lucide-react';
import CreateGroupModal from './CreateGroupModal';

const Sidebar = () => {
    const {
        getUsers, 
        users, 
        selectedUser, 
        setSelectedUser,
        getGroups,
        groups,
        selectedGroup,
        setSelectedGroup,
        isUsersLoading,
        isGroupsLoading
    } = useChatStore();
    const {onlineUsers} = useAuthStore();
    const [showOnlineOnly, setShowOnlineOnly] = useState(false);
    const [activeTab, setActiveTab] = useState('contacts'); // 'contacts' or 'groups'
    const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);

    useEffect(() => {
        getUsers();
        getGroups();
    }, [getUsers, getGroups]);

    const filteredUsers = showOnlineOnly
        ? users.filter((user) => onlineUsers.includes(user._id))
        : users;

    if(isUsersLoading && isGroupsLoading) return <SidebarSkeleton />

    return (
        <>
            <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
                <div className="border-b border-base-300 w-full p-5">
                    {/* Tabs */}
                    <div className="flex gap-2 mb-3">
                        <button
                            onClick={() => setActiveTab('contacts')}
                            className={`flex-1 btn btn-sm ${activeTab === 'contacts' ? 'btn-primary' : 'btn-ghost'}`}
                        >
                            <Users className="size-4" />
                            <span className="hidden lg:inline">Contacts</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('groups')}
                            className={`flex-1 btn btn-sm ${activeTab === 'groups' ? 'btn-primary' : 'btn-ghost'}`}
                        >
                            <MessageSquare className="size-4" />
                            <span className="hidden lg:inline">Groups</span>
                        </button>
                    </div>

                    {/* Contacts Tab Content */}
                    {activeTab === 'contacts' && (
                        <>
                            <div className="mt-3 hidden lg:flex items-center gap-2">
                                <label className="cursor-pointer flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={showOnlineOnly}
                                        onChange={(e) => setShowOnlineOnly(e.target.checked)}
                                        className="checkbox checkbox-sm"
                                    />
                                    <span className="text-sm">Show online only</span>
                                </label>
                                <span className="text-xs text-zinc-500">({onlineUsers.length - 1} online)</span>
                            </div>
                        </>
                    )}

                    {/* Groups Tab Content */}
                    {activeTab === 'groups' && (
                        <div className="mt-3">
                            <button
                                onClick={() => setShowCreateGroupModal(true)}
                                className="btn btn-sm btn-primary w-full"
                            >
                                <UserPlus className="size-4" />
                                <span className="hidden lg:inline">Create Group</span>
                            </button>
                        </div>
                    )}
                </div>


                <div className="overflow-y-auto w-full py-3 flex-1">
                    {/* Contacts List */}
                    {activeTab === 'contacts' && (
                        <>
                            {filteredUsers.map((user) => (
                                <button
                                    key={user._id}
                                    onClick={() => setSelectedUser(user)}
                                    className={`
                                        w-full p-3 flex items-center gap-3
                                        hover:bg-base-300 transition-colors
                                        ${selectedUser?._id === user._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                                    `}
                                >
                                    <div className="relative mx-auto lg:mx-0">
                                        <img
                                            src={user.profilePic || "/avatar.png"}
                                            alt={user.name}
                                            className="size-12 object-cover rounded-full"
                                        />
                                        {onlineUsers.includes(user._id) && (
                                            <span
                                                className="absolute bottom-0 right-0 size-3 bg-green-500 
                                                rounded-full ring-2 ring-zinc-900"
                                            />
                                        )}
                                    </div>

                                    {/* User info - only visible on larger screens */}
                                    <div className="hidden lg:block text-left min-w-0">
                                        <div className="font-medium truncate">{user.fullName}</div>
                                        <div className="text-sm text-zinc-400">
                                            {onlineUsers.includes(user._id) ? "Online" : "Offline"}
                                        </div>
                                    </div>
                                </button>
                            ))}

                            {filteredUsers.length === 0 && (
                                <div className="text-center text-zinc-500 py-4">No users available</div>
                            )}
                        </>
                    )}

                    {/* Groups List */}
                    {activeTab === 'groups' && (
                        <>
                            {isGroupsLoading ? (
                                <div className="text-center text-zinc-500 py-4">Loading groups...</div>
                            ) : (
                                <>
                                    {groups.map((group) => (
                                        <button
                                            key={group._id}
                                            onClick={() => setSelectedGroup(group)}
                                            className={`
                                                w-full p-3 flex items-center gap-3
                                                hover:bg-base-300 transition-colors
                                                ${selectedGroup?._id === group._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                                            `}
                                        >
                                            <div className="relative mx-auto lg:mx-0">
                                                {group.profilePic ? (
                                                    <img
                                                        src={group.profilePic}
                                                        alt={group.name}
                                                        className="size-12 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="size-12 rounded-full bg-primary/20 flex items-center justify-center">
                                                        <MessageSquare className="size-6 text-primary" />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Group info - only visible on larger screens */}
                                            <div className="hidden lg:block text-left min-w-0 flex-1">
                                                <div className="font-medium truncate">{group.name}</div>
                                                <div className="text-sm text-zinc-400">
                                                    {group.members?.length || 0} members
                                                </div>
                                            </div>
                                        </button>
                                    ))}

                                    {groups.length === 0 && (
                                        <div className="text-center text-zinc-500 py-4">
                                            No groups yet. Create one to get started!
                                        </div>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            </aside>

            <CreateGroupModal 
                isOpen={showCreateGroupModal} 
                onClose={() => setShowCreateGroupModal(false)} 
            />
        </>
    )
}

export default Sidebar