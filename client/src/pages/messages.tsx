import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export default function Messages() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();
  const queryClient = useQueryClient();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');

  const { data: chats } = useQuery({
    queryKey: ['/api/chats', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const { data: messages } = useQuery({
    queryKey: ['/api/chats', selectedChat, 'messages'],
    enabled: !!selectedChat,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { chatId: string; content: string; type: string }) => {
      return await apiRequest('POST', `/api/chats/${data.chatId}/messages`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chats', selectedChat, 'messages'] });
      setNewMessage('');
    },
  });

  const handleSendMessage = () => {
    if (!selectedChat || !newMessage.trim()) return;

    sendMessageMutation.mutate({
      chatId: selectedChat,
      content: newMessage.trim(),
      type: 'text'
    });
  };

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view messages.</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)] flex">
      {/* Chat List */}
      <div className="w-1/3 border-r border-gray-200 bg-white">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-800" data-testid="text-messages-title">
              Messages
            </h2>
            <Button 
              size="sm"
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-new-chat"
            >
              <i className="fas fa-plus mr-2"></i>
              New Chat
            </Button>
          </div>
          <Input 
            placeholder="Search conversations..." 
            className="w-full"
            data-testid="input-search-chats"
          />
        </div>

        <div className="overflow-y-auto h-full">
          {chats && chats.length > 0 ? (
            <div className="space-y-1 p-2">
              {chats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => setSelectedChat(chat.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedChat === chat.id 
                      ? 'bg-primary/10 border border-primary/20' 
                      : 'hover:bg-neutral-50'
                  }`}
                  data-testid={`chat-item-${chat.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                      <i className="fas fa-user text-primary"></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-neutral-800 truncate">
                          {chat.name || 'Unnamed Chat'}
                        </p>
                        <span className="text-xs text-neutral-500">2h</span>
                      </div>
                      <p className="text-sm text-neutral-600 truncate">
                        Last message preview...
                      </p>
                    </div>
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center p-4">
              <i className="fas fa-comments text-4xl text-neutral-300 mb-4"></i>
              <h3 className="text-lg font-semibold text-neutral-800 mb-2" data-testid="text-no-chats-title">
                No conversations yet
              </h3>
              <p className="text-neutral-600 mb-4" data-testid="text-no-chats-description">
                Start a conversation with a creator or team member.
              </p>
              <Button 
                size="sm"
                className="bg-primary text-white hover:bg-primary/90"
                data-testid="button-start-first-chat"
              >
                Start Your First Chat
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                    <i className="fas fa-user text-primary"></i>
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-800" data-testid="text-current-chat-name">
                      Emma Davis
                    </h3>
                    <p className="text-sm text-neutral-600" data-testid="text-current-chat-status">
                      Active now
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" data-testid="button-video-call">
                    <i className="fas fa-video"></i>
                  </Button>
                  <Button variant="outline" size="sm" data-testid="button-voice-call">
                    <i className="fas fa-phone"></i>
                  </Button>
                  <Button variant="outline" size="sm" data-testid="button-chat-info">
                    <i className="fas fa-info-circle"></i>
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-neutral-50">
              {messages && messages.length > 0 ? (
                messages.map((message, index) => (
                  <div 
                    key={message.id}
                    className={`flex ${message.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${index}`}
                  >
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.senderId === user?.id
                        ? 'bg-primary text-white'
                        : 'bg-white border border-gray-200'
                    }`}>
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.senderId === user?.id ? 'text-primary-100' : 'text-neutral-500'
                      }`}>
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <i className="fas fa-comment-dots text-4xl text-neutral-300 mb-4"></i>
                  <p className="text-neutral-600" data-testid="text-no-messages">
                    No messages yet. Start the conversation!
                  </p>
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-end space-x-2">
                <Button variant="outline" size="sm" data-testid="button-attach-file">
                  <i className="fas fa-paperclip"></i>
                </Button>
                <Textarea
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="flex-1 min-h-[44px] max-h-32 resize-none"
                  data-testid="textarea-message-input"
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sendMessageMutation.isPending}
                  className="bg-primary text-white hover:bg-primary/90"
                  data-testid="button-send-message"
                >
                  <i className="fas fa-paper-plane"></i>
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-neutral-50">
            <div className="text-center">
              <i className="fas fa-comments text-6xl text-neutral-300 mb-4"></i>
              <h3 className="text-lg font-semibold text-neutral-800 mb-2" data-testid="text-select-chat-title">
                Select a conversation
              </h3>
              <p className="text-neutral-600" data-testid="text-select-chat-description">
                Choose a conversation from the list to start messaging.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
