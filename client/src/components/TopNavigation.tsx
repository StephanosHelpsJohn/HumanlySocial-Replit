import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export default function TopNavigation() {
  const { user } = useAuth();
  const { currentOrganization, organizations, setCurrentOrganization } =
    useStore();
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getUserDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user?.firstName) return user.firstName;
    if (user?.email) return user.email.split("@")[0];
    return "User";
  };

  return (
    <header className="bg-white border-b-4 border-deep-space px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-lg">
      <div className="flex items-center space-x-4">
        {/* Logo */}
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-gradient-clash rounded-2xl flex items-center justify-center border-3 border-deep-space shadow-md">
            <span className="text-white text-lg font-hero">HS</span>
          </div>
          <h1 className="text-2xl font-hero text-deep-space">HumanlySocial</h1>
        </div>

        {/* Organization Switcher */}
        <div className="relative ml-8">
          <DropdownMenu
            open={showOrgDropdown}
            onOpenChange={setShowOrgDropdown}
          >
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center space-x-3 px-4 py-3 bg-voltage-blue/10 rounded-2xl hover:bg-juicy-orange/20 transition-all duration-300 border-2 border-transparent hover:border-juicy-orange"
                data-testid="button-org-switcher"
              >
                <div className="w-8 h-8 bg-voltage-blue rounded-full flex items-center justify-center border-2 border-deep-space">
                  <span className="text-white text-sm font-hero">
                    {currentOrganization
                      ? getInitials(currentOrganization.name)
                      : "O"}
                  </span>
                </div>
                <span className="text-base font-body font-semibold text-deep-space">
                  {currentOrganization?.name || "Select Organization"}
                </span>
                <i className="fas fa-chevron-down text-sm text-deep-space/60"></i>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-72 p-2 border-3 border-deep-space rounded-2xl shadow-xl"
            >
              {organizations.map((org) => (
                <DropdownMenuItem
                  key={org.id}
                  onClick={() => {
                    setCurrentOrganization(org);
                    setShowOrgDropdown(false);
                  }}
                  className="flex items-center justify-between p-4 rounded-xl hover:bg-voltage-blue/10 transition-all duration-200 cursor-pointer"
                  data-testid={`org-option-${org.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-electric-violet/20 rounded-full flex items-center justify-center border-2 border-electric-violet/30">
                      <span className="text-electric-violet text-sm font-hero">
                        {getInitials(org.name)}
                      </span>
                    </div>
                    <div>
                      <p className="text-base font-body font-semibold text-deep-space">
                        {org.name}
                      </p>
                      <p className="text-sm text-deep-space/60 capitalize font-body">
                        {org.role}
                      </p>
                    </div>
                  </div>
                  {currentOrganization?.id === org.id && (
                    <i className="fas fa-check text-juicy-orange text-lg"></i>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        {/* Notifications */}
        <Button
          variant="ghost"
          size="sm"
          className="relative p-3 bg-bubblegum-pink/20 rounded-2xl hover:bg-bubblegum-pink/30 transition-all duration-300 border-2 border-transparent hover:border-bubblegum-pink"
          data-testid="button-notifications"
        >
          <i className="fas fa-bell text-xl text-deep-space"></i>
          <Badge className="absolute -top-1 -right-1 w-6 h-6 bg-juicy-orange text-white text-sm rounded-full flex items-center justify-center p-0 border-2 border-white font-hero">
            3
          </Badge>
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center space-x-3 p-2 rounded-2xl hover:bg-electric-violet/20 transition-all duration-300"
              data-testid="button-user-menu"
            >
              <Avatar className="w-10 h-10 border-3 border-deep-space shadow-md">
                <AvatarImage
                  src={user?.profileImageUrl || undefined}
                  alt={getUserDisplayName()}
                />
                <AvatarFallback className="bg-electric-violet text-white text-base font-hero">
                  {getInitials(getUserDisplayName())}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <div className="text-base font-body font-semibold text-deep-space">
                  {getUserDisplayName()}
                </div>
                <div className="text-sm text-deep-space/60 capitalize font-body">
                  {currentOrganization?.role || "No Role"}
                </div>
              </div>
              <i className="fas fa-chevron-down text-sm text-deep-space/60"></i>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-64 p-2 border-3 border-deep-space rounded-2xl shadow-xl"
          >
            <DropdownMenuItem
              className="p-3 rounded-xl hover:bg-voltage-blue/10 transition-all duration-200"
              data-testid="menu-profile"
            >
              <i className="fas fa-user mr-3 text-voltage-blue"></i>
              <span className="font-body font-medium">Profile Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="p-3 rounded-xl hover:bg-voltage-blue/10 transition-all duration-200"
              data-testid="menu-preferences"
            >
              <i className="fas fa-cog mr-3 text-voltage-blue"></i>
              <span className="font-body font-medium">Preferences</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-2 border-deep-space/20" />
            <DropdownMenuItem
              onClick={() => (window.location.href = "/api/logout")}
              className="p-3 rounded-xl hover:bg-red-50 transition-all duration-200 text-red-600"
              data-testid="menu-logout"
            >
              <i className="fas fa-sign-out-alt mr-3"></i>
              <span className="font-body font-medium">Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
