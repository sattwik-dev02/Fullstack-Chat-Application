import React, { useEffect } from 'react'
import { useChatStore } from '../store/useChatStore'
import ChatHeader from './ChatHeader'
import MessageInput from './MessageInput'
import MessageSkeleton from './skeletons/MessageSkeleton'
import { useAuthStore } from '../store/useAuthStore'
import { formatMessageTime } from '../lib/utils'
import { useRef } from 'react'

const ChatContainer = () => {
  const {
    messages, 
    getMessages, 
    getGroupMessages,
    isMessagesLoading, 
    selectedUser, 
    selectedGroup,
    chatType,
    subscribeToMessages, 
    unsubscribeFromMessages
  } = useChatStore();
  const {authUser} = useAuthStore();
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (chatType === 'individual' && selectedUser) {
      getMessages(selectedUser._id);
    } else if (chatType === 'group' && selectedGroup) {
      getGroupMessages(selectedGroup._id);
    }

    subscribeToMessages();

    return () => unsubscribeFromMessages();
  }, [selectedUser?._id, selectedGroup?._id, chatType, getMessages, getGroupMessages, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if(messageEndRef.current && messages) {
      messageEndRef.current.scrollIntoView({behavior: "smooth"});
    }
  }, [messages]);

  if (!selectedUser && !selectedGroup) {
    return null;
  }

  if(isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  const getSenderInfo = (message) => {
    // Handle both populated and non-populated senderId
    const senderId = typeof message.senderId === 'object' && message.senderId?._id 
      ? message.senderId._id 
      : message.senderId;
    const isOwnMessage = senderId === authUser._id;

    if (chatType === 'group') {
      // For group messages, show sender info
      if (isOwnMessage) {
        return {
          name: 'You',
          avatar: authUser.profilePic || "/avatar.png"
        };
      } else {
        const sender = typeof message.senderId === 'object' ? message.senderId : null;
        return {
          name: sender?.fullName || 'Unknown',
          avatar: sender?.profilePic || "/avatar.png"
        };
      }
    } else {
      // For individual messages
      return {
        name: isOwnMessage ? 'You' : selectedUser?.fullName || 'Unknown',
        avatar: isOwnMessage 
          ? (authUser.profilePic || "/avatar.png")
          : (selectedUser?.profilePic || "/avatar.png")
      };
    }
  };

  const isOwnMessage = (message) => {
    const senderId = typeof message.senderId === 'object' && message.senderId?._id 
      ? message.senderId._id 
      : message.senderId;
    return senderId === authUser._id;
  };

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => {
          const senderInfo = getSenderInfo(message);
          const ownMessage = isOwnMessage(message);
          
          return (
            <div
              key={message._id}
              className={`chat ${ownMessage ? "chat-end" : "chat-start"}`}
            >
              <div className="chat-image avatar">
                <div className="size-10 rounded-full border">
                  <img
                    src={senderInfo.avatar}
                    alt="profile pic"
                  />
                </div>
              </div>
              <div className="chat-header mb-1">
                {chatType === 'group' && !ownMessage && (
                  <span className="text-xs font-medium mr-2">{senderInfo.name}</span>
                )}
                <time className="text-xs opacity-50">
                  {formatMessageTime(message.createdAt)}
                </time>
              </div>
              <div className="chat-bubble flex flex-col">
                {message.image && (
                  <img
                    src={message.image}
                    alt="Attachment"
                    className="sm:max-w-[200px] rounded-md mb-2"
                  />
                )}
                {message.text && <p>{message.text}</p>}
              </div>
            </div>
          );
        })}
        <div ref={messageEndRef} />
      </div>

      <MessageInput />

    </div>
  )
}

export default ChatContainer