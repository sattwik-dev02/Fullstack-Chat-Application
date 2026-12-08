import { X, MessageSquare, Settings } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useState } from "react";
import GroupSettingsModal from "./GroupSettingsModal";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser, selectedGroup, setSelectedGroup, chatType } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const [showSettings, setShowSettings] = useState(false);

  const handleClose = () => {
    if (chatType === 'individual') {
      setSelectedUser(null);
    } else if (chatType === 'group') {
      setSelectedGroup(null);
    }
  };

  if (!selectedUser && !selectedGroup) {
    return null;
  }

  return (
    <>
      <div className="p-2.5 border-b border-base-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="avatar">
              <div className="size-10 rounded-full relative">
                {chatType === 'group' ? (
                  <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center">
                    {selectedGroup?.profilePic ? (
                      <img 
                        src={selectedGroup.profilePic} 
                        alt={selectedGroup.name}
                        className="size-10 rounded-full object-cover"
                      />
                    ) : (
                      <MessageSquare className="size-5 text-primary" />
                    )}
                  </div>
                ) : (
                  <img 
                    src={selectedUser?.profilePic || "/avatar.png"} 
                    alt={selectedUser?.fullName || "User"} 
                  />
                )}
              </div>
            </div>

            {/* User/Group info */}
            <div>
              <h3 className="font-medium">
                {chatType === 'group' ? selectedGroup?.name : selectedUser?.fullName}
              </h3>
              <p className="text-sm text-base-content/70">
                {chatType === 'group' 
                  ? `${selectedGroup?.members?.length || 0} members`
                  : (onlineUsers.includes(selectedUser?._id) ? "Online" : "Offline")
                }
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {chatType === 'group' && (
              <button 
                onClick={() => setShowSettings(true)} 
                className="btn btn-sm btn-ghost btn-circle"
                title="Group Settings"
              >
                <Settings className="size-5" />
              </button>
            )}
            <button onClick={handleClose} className="btn btn-sm btn-ghost btn-circle">
              <X className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {chatType === 'group' && (
        <GroupSettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          group={selectedGroup}
        />
      )}
    </>
  );
};
export default ChatHeader;