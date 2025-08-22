import { Link, useLocation } from 'wouter';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const navigationItems = [
  {
    id: 'dashboard',
    path: '/',
    icon: 'fas fa-chart-line',
    label: 'Analytics Dashboard',
  },
  {
    id: 'content',
    path: '/content-strategy',
    icon: 'fas fa-calendar-alt',
    label: 'Content Strategy',
  },
  {
    id: 'creators',
    path: '/creators',
    icon: 'fas fa-users',
    label: 'Creator Finder',
  },
  {
    id: 'messages',
    path: '/messages',
    icon: 'fas fa-comments',
    label: 'Messages',
    badge: 2,
  },
  {
    id: 'media',
    path: '/media',
    icon: 'fas fa-images',
    label: 'Media Library',
  },
  {
    id: 'content-catalog',
    path: '/content-catalog',
    icon: 'fas fa-calendar-alt',
    label: 'Content Catalog',
  },
];

const adminItems = [
  {
    id: 'admin',
    path: '/admin',
    icon: 'fas fa-cog',
    label: 'Settings',
  },
  {
    id: 'users',
    path: '/admin/users',
    icon: 'fas fa-user-cog',
    label: 'User Management',
  },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { sidebarCollapsed, setSidebarCollapsed } = useStore();

  const isActive = (path: string) => {
    if (path === '/') return location === '/';
    return location.startsWith(path);
  };

  return (
    <aside 
      className={`fixed left-0 top-16 h-[calc(100vh-64px)] bg-white border-r border-gray-200 transition-all duration-300 z-40 ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Toggle Button */}
      <div className="p-4 border-b border-gray-200">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="w-full flex justify-center"
          data-testid="button-toggle-sidebar"
        >
          <i className={`fas fa-${sidebarCollapsed ? 'expand-arrows-alt' : 'compress-arrows-alt'}`}></i>
        </Button>
      </div>

      <nav className="px-4 py-6 space-y-2 overflow-y-auto">
        {/* Main Navigation */}
        {navigationItems.map((item) => (
          <Link key={item.id} href={item.path}>
            <div
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors group cursor-pointer ${
                isActive(item.path)
                  ? 'bg-hs-primary text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
              data-testid={`nav-${item.id}`}
            >
              <i className={`${item.icon} ${sidebarCollapsed ? 'text-base' : ''}`}></i>
              {!sidebarCollapsed && (
                <>
                  <span className="font-medium flex-1">{item.label}</span>
                  {item.badge && (
                    <Badge className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                      {item.badge}
                    </Badge>
                  )}
                </>
              )}
            </div>
          </Link>
        ))}

        {/* Admin Section */}
        <div className={`pt-4 mt-4 border-t border-gray-200 ${sidebarCollapsed ? 'border-transparent' : ''}`}>
          {!sidebarCollapsed && (
            <div className="text-xs font-medium text-neutral-500 uppercase tracking-wide mb-2 px-3">
              Administration
            </div>
          )}
          {adminItems.map((item) => (
            <Link key={item.id} href={item.path}>
              <div
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  isActive(item.path)
                    ? 'bg-hs-primary text-white'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
                data-testid={`nav-${item.id}`}
              >
                <i className={item.icon}></i>
                {!sidebarCollapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </nav>
    </aside>
  );
}
