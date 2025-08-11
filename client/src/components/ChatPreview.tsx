import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Chat } from '@/types';
import { Link } from 'wouter';

interface ChatPreviewProps {
  chats?: Chat[];
}

export default function ChatPreview({ chats }: ChatPreviewProps) {
  const mockChats = [
    {
      id: '1',
      name: 'Emma Davis',
      lastMessage: "Thanks for the project details! I'll send you a proposal by tomorrow.",
      lastMessageTime: '2h',
      unread: true,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
    },
    {
      id: '2',
      name: 'Marcus Chen',
      lastMessage: 'The video samples look great! When can we schedule the shoot?',
      lastMessageTime: '1d',
      unread: false,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
    },
    {
      id: '3',
      name: 'Sophia Martinez',
      lastMessage: "I love the brand aesthetic! Let's discuss collaboration opportunities.",
      lastMessageTime: '2d',
      unread: false,
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
    },
  ];

  const displayChats = chats && chats.length > 0 ? chats : mockChats;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-neutral-800" data-testid="text-messages-preview-title">
            Messages
          </CardTitle>
          <Link href="/messages">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-hs-primary hover:text-hs-primary/80"
              data-testid="button-view-all-messages"
            >
              View All
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {displayChats.slice(0, 3).map((chat) => (
            <Link key={chat.id} href="/messages">
              <div 
                className="flex items-center space-x-3 p-3 hover:bg-neutral-50 rounded-lg cursor-pointer transition-colors"
                data-testid={`chat-preview-${chat.id}`}
              >
                <Avatar className="w-10 h-10">
                  <AvatarImage src={chat.avatar} alt={chat.name} />
                  <AvatarFallback className="bg-hs-primary/20 text-hs-primary">
                    {getInitials(chat.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-neutral-800 truncate" data-testid={`chat-name-${chat.id}`}>
                      {chat.name}
                    </p>
                    <span className="text-xs text-neutral-500" data-testid={`chat-time-${chat.id}`}>
                      {chat.lastMessageTime}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-600 truncate" data-testid={`chat-message-${chat.id}`}>
                    {chat.lastMessage}
                  </p>
                </div>
                {chat.unread && (
                  <div className="w-2 h-2 bg-hs-primary rounded-full" data-testid={`chat-unread-${chat.id}`}></div>
                )}
              </div>
            </Link>
          ))}
        </div>

        <Button 
          className="w-full mt-4 bg-hs-primary text-white hover:bg-hs-primary/90 transition-colors text-sm font-medium"
          data-testid="button-start-conversation"
        >
          Start New Conversation
        </Button>
      </CardContent>
    </Card>
  );
}
