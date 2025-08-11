import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

export default function TopNavigation() {
  const { user } = useAuth();
  const { currentOrganization, organizations, setCurrentOrganization } = useStore();
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getUserDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user?.firstName) return user.firstName;
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
      <div className="flex items-center space-x-4">
        {/* Logo */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-hs-primary to-hs-secondary rounded-lg flex items-center justify-center">
            <i className="fas fa-share-alt text-white text-sm"></i>
          </div>
          <h1 className="text-xl font-bold text-neutral-800">HumanlySocial</h1>
        </div>
        
        {/* Organization Switcher */}
        <div className="relative ml-8">
          <DropdownMenu open={showOrgDropdown} onOpenChange={setShowOrgDropdown}>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                className="flex items-center space-x-2 px-3 py-2 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors"
                data-testid="button-org-switcher"
              >
                <div className="w-6 h-6 bg-hs-primary rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">
                    {currentOrganization ? getInitials(currentOrganization.name) : 'O'}
                  </span>
                </div>
                <span className="text-sm font-medium text-neutral-800">
                  {currentOrganization?.name || 'Select Organization'}
                </span>
                <i className="fas fa-chevron-down text-xs text-neutral-600"></i>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              {organizations.map((org) => (
                <DropdownMenuItem
                  key={org.id}
                  onClick={() => {
                    setCurrentOrganization(org);
                    setShowOrgDropdown(false);
                  }}
                  className="flex items-center justify-between p-3"
                  data-testid={`org-option-${org.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-hs-primary/20 rounded-full flex items-center justify-center">
                      <span className="text-hs-primary text-xs font-medium">
                        {getInitials(org.name)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-800">{org.name}</p>
                      <p className="text-xs text-neutral-600 capitalize">{org.role}</p>
                    </div>
                  </div>
                  {currentOrganization?.id === org.id && (
                    <i className="fas fa-check text-hs-primary text-sm"></i>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="relative p-2 text-neutral-600 hover:text-neutral-800 transition-colors"
          data-testid="button-notifications"
        >
          <i className="fas fa-bell text-lg"></i>
          <Badge className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center p-0">
            3
          </Badge>
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              className="flex items-center space-x-3 p-1"
              data-testid="button-user-menu"
            >
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.profileImageUrl} alt={getUserDisplayName()} />
                <AvatarFallback className="bg-hs-primary/20 text-hs-primary text-sm">
                  {getInitials(getUserDisplayName())}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <div className="text-sm font-medium text-neutral-800">
                  {getUserDisplayName()}
                </div>
                <div className="text-xs text-neutral-600 capitalize">
                  {currentOrganization?.role || 'No Role'}
                </div>
              </div>
              <i className="fas fa-chevron-down text-xs text-neutral-600"></i>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem data-testid="menu-profile">
              <i className="fas fa-user mr-2"></i>
              Profile Settings
            </DropdownMenuItem>
            <DropdownMenuItem data-testid="menu-preferences">
              <i className="fas fa-cog mr-2"></i>
              Preferences
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => window.location.href = '/api/logout'}
              className="text-red-600"
              data-testid="menu-logout"
            >
              <i className="fas fa-sign-out-alt mr-2"></i>
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
