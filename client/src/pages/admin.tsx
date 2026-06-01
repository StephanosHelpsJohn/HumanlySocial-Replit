import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Admin() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createType, setCreateType] = useState<
    "user" | "organization" | "creator"
  >("user");

  // Check if user has admin privileges
  const isAdmin =
    currentOrganization?.role === "superadmin" ||
    currentOrganization?.role === "org_admin";

  const { data: orgUsers } = useQuery({
    queryKey: ["/api/admin/users", currentOrganization?.id],
    enabled: !!currentOrganization?.id && isAdmin,
  });

  const { data: organizations } = useQuery({
    queryKey: ["/api/admin/organizations"],
    enabled: currentOrganization?.role === "superadmin",
  });

  const generateMetricsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        `/api/analytics/${currentOrganization?.id}/metrics`,
        "POST",
        {},
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
    },
  });

  const seedDataMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/admin/seed-data", "POST", {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      window.location.reload(); // Refresh to show the new data
    },
  });

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">
          Please select an organization to access admin features.
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <i className="fas fa-lock text-4xl text-neutral-300 mb-4"></i>
        <h3 className="text-lg font-semibold text-neutral-800 mb-2">
          Access Restricted
        </h3>
        <p className="text-neutral-600">
          You need administrator privileges to access this page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold text-neutral-800"
            data-testid="text-admin-title"
          >
            Administration Panel
          </h1>
          <p
            className="text-neutral-600 mt-1"
            data-testid="text-admin-description"
          >
            Manage users, organizations, and system settings
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            onClick={() => seedDataMutation.mutate()}
            disabled={seedDataMutation.isPending}
            variant="outline"
            className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
            data-testid="button-seed-data"
          >
            {seedDataMutation.isPending ? (
              <i className="fas fa-spinner fa-spin mr-2"></i>
            ) : (
              <i className="fas fa-seedling mr-2"></i>
            )}
            Create Demo Data
          </Button>
          <Button
            onClick={() => generateMetricsMutation.mutate()}
            disabled={generateMetricsMutation.isPending}
            variant="outline"
            data-testid="button-generate-metrics"
          >
            {generateMetricsMutation.isPending ? (
              <i className="fas fa-spinner fa-spin mr-2"></i>
            ) : (
              <i className="fas fa-chart-bar mr-2"></i>
            )}
            Generate Test Metrics
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button
                className="bg-hs-primary text-white hover:bg-hs-primary/90"
                data-testid="button-create-new"
              >
                <i className="fas fa-plus mr-2"></i>
                Create New
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Create New{" "}
                  {createType.charAt(0).toUpperCase() + createType.slice(1)}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="create-type">Type</Label>
                  <Select
                    value={createType}
                    onValueChange={(value: string) =>
                      setCreateType(
                        value as "user" | "organization" | "creator",
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="organization">Organization</SelectItem>
                      <SelectItem value="creator">Creator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    placeholder="Enter name"
                    data-testid="input-create-name"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter email"
                    data-testid="input-create-email"
                  />
                </div>
                {createType === "creator" && (
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      placeholder="Enter bio"
                      data-testid="textarea-create-bio"
                    />
                  </div>
                )}
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="bg-hs-primary text-white hover:bg-hs-primary/90"
                    data-testid="button-create-submit"
                  >
                    Create
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Admin Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" data-testid="tab-overview">
            Overview
          </TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">
            Users
          </TabsTrigger>
          <TabsTrigger value="organizations" data-testid="tab-organizations">
            Organizations
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-users text-hs-primary mr-2"></i>
                  Total Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="text-2xl font-bold text-neutral-800"
                  data-testid="text-total-users"
                >
                  {orgUsers?.length || 0}
                </div>
                <p className="text-sm text-neutral-600">
                  Active users in organization
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-building text-hs-secondary mr-2"></i>
                  Organizations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="text-2xl font-bold text-neutral-800"
                  data-testid="text-total-orgs"
                >
                  {currentOrganization?.role === "superadmin"
                    ? organizations?.length || 0
                    : 1}
                </div>
                <p className="text-sm text-neutral-600">
                  {currentOrganization?.role === "superadmin"
                    ? "Total organizations"
                    : "Current organization"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-chart-line text-hs-accent mr-2"></i>
                  System Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge className="bg-green-100 text-green-800">
                  <i className="fas fa-check-circle mr-1"></i>
                  Operational
                </Badge>
                <p className="text-sm text-neutral-600 mt-2">
                  All systems running normally
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Admin Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div
                  className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg"
                  data-testid="admin-activity-1"
                >
                  <div className="w-8 h-8 bg-hs-primary/20 rounded-full flex items-center justify-center">
                    <i className="fas fa-user-plus text-hs-primary text-sm"></i>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      New user registered
                    </p>
                    <p className="text-xs text-neutral-600">
                      john.doe@example.com - 2 hours ago
                    </p>
                  </div>
                </div>
                <div
                  className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg"
                  data-testid="admin-activity-2"
                >
                  <div className="w-8 h-8 bg-hs-secondary/20 rounded-full flex items-center justify-center">
                    <i className="fas fa-cog text-hs-secondary text-sm"></i>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      Organization settings updated
                    </p>
                    <p className="text-xs text-neutral-600">
                      Privacy policy updated - 1 day ago
                    </p>
                  </div>
                </div>
                <div
                  className="flex items-center space-x-3 p-3 bg-neutral-50 rounded-lg"
                  data-testid="admin-activity-3"
                >
                  <div className="w-8 h-8 bg-hs-accent/20 rounded-full flex items-center justify-center">
                    <i className="fas fa-database text-hs-accent text-sm"></i>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      Database backup completed
                    </p>
                    <p className="text-xs text-neutral-600">
                      Automated backup - 1 day ago
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>User Management</CardTitle>
                <div className="flex items-center space-x-2">
                  <Input
                    placeholder="Search users..."
                    className="w-64"
                    data-testid="input-search-users"
                  />
                  <Button variant="outline" data-testid="button-search-users">
                    <i className="fas fa-search"></i>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {orgUsers && orgUsers.length > 0 ? (
                  orgUsers.map((orgUser: { role?: string }, index: number) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                      data-testid={`user-item-${index}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-hs-primary/20 rounded-full flex items-center justify-center">
                          <i className="fas fa-user text-hs-primary"></i>
                        </div>
                        <div>
                          <p className="font-medium text-neutral-800">
                            User {index + 1}
                          </p>
                          <p className="text-sm text-neutral-600">
                            user{index + 1}@example.com
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className="capitalize">
                          {orgUser.role || "contributor"}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid={`button-edit-user-${index}`}
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div
                    className="text-center py-8"
                    data-testid="no-users-state"
                  >
                    <i className="fas fa-users text-4xl text-neutral-300 mb-4"></i>
                    <p className="text-neutral-600">No users found</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="organizations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Organization Management</CardTitle>
            </CardHeader>
            <CardContent>
              {currentOrganization?.role === "superadmin" ? (
                <div className="space-y-3">
                  <div
                    className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                    data-testid="org-item-current"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-hs-primary/20 rounded-full flex items-center justify-center">
                        <i className="fas fa-building text-hs-primary"></i>
                      </div>
                      <div>
                        <p className="font-medium text-neutral-800">
                          {currentOrganization.name}
                        </p>
                        <p className="text-sm text-neutral-600">
                          {currentOrganization.slug}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-green-100 text-green-800">
                        Active
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid="button-edit-org"
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="text-center py-8"
                  data-testid="org-access-denied"
                >
                  <i className="fas fa-lock text-4xl text-neutral-300 mb-4"></i>
                  <p className="text-neutral-600">
                    Only super administrators can manage organizations
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="org-name">Organization Name</Label>
                <Input
                  id="org-name"
                  value={currentOrganization?.name || ""}
                  readOnly
                  data-testid="input-org-name"
                />
              </div>

              <div>
                <Label htmlFor="api-status">API Status</Label>
                <div className="flex items-center space-x-2 mt-2">
                  <Badge className="bg-green-100 text-green-800">
                    <i className="fas fa-check-circle mr-1"></i>
                    Connected
                  </Badge>
                  <span className="text-sm text-neutral-600">
                    Instagram API
                  </span>
                </div>
              </div>

              <div>
                <Label>Feature Flags</Label>
                <div className="space-y-2 mt-2">
                  <div className="flex items-center justify-between p-2 border border-gray-200 rounded">
                    <span className="text-sm">AI Insights</span>
                    <Badge className="bg-green-100 text-green-800">
                      Enabled
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border border-gray-200 rounded">
                    <span className="text-sm">Creator Network</span>
                    <Badge className="bg-green-100 text-green-800">
                      Enabled
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border border-gray-200 rounded">
                    <span className="text-sm">Advanced Analytics</span>
                    <Badge className="bg-blue-100 text-blue-800">Beta</Badge>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <Button
                  className="bg-hs-primary text-white hover:bg-hs-primary/90"
                  data-testid="button-save-settings"
                >
                  Save Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
