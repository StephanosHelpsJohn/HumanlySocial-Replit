import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ChevronLeft, ChevronRight, Calendar, Edit, Trash2, GripVertical, CalendarIcon } from "lucide-react";
import { SiInstagram, SiFacebook, SiLinkedin, SiTiktok } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useStore } from "@/store/useStore";

import { MediaPreview } from "@/components/MediaPreview";

import { ContentPiece, ContentCard } from "@/components/ContentCard";


const platformIcons: Record<string, { icon: any; color: string; name: string }> = {
  instagram: { icon: SiInstagram, color: '#E4405F', name: 'Instagram' },
  facebook: { icon: SiFacebook, color: '#1877F2', name: 'Facebook' },
  linkedin: { icon: SiLinkedin, color: '#0A66C2', name: 'LinkedIn' },
  tiktok: { icon: SiTiktok, color: '#000000', name: 'TikTok' }
};

export default function ContentCatalogPage() {
  const { currentOrganization } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);


  // Fetch content pieces from database
  const { data: contentPieces = [], isLoading } = useQuery<ContentPiece[]>({
    queryKey: ['/api/posts', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const [editingContent, setEditingContent] = useState<ContentPiece | null>(null);

  const createContentMutation = useMutation({
    mutationFn: async (data: any) => {
      // First, upload the image if there is one
      let mediaAssets: string[] = [];
      
      if (data.media) {
        // Get upload URL
        const uploadResponse = await apiRequest('/api/objects/upload', 'POST', {});
        const uploadData = await uploadResponse.json();
        
        // Upload the image
        await fetch(uploadData.uploadURL, {
          method: 'PUT',
          body: data.media,
          headers: {
            'Content-Type': data.media.type
          }
        });
        
        // Save media asset to database
        const mediaResponse = await apiRequest('/api/media', 'PUT', {
          mediaURL: uploadData.uploadURL,
          organizationId: currentOrganization?.id,
          filename: data.media.name,
          originalName: data.media.name,
          mimeType: data.media.type,
          size: data.media.size,
          tags: [],
          metadata: {}
        });
        
        const mediaAsset = await mediaResponse.json();
        mediaAssets = [mediaAsset.media.id];
      }
      
      // Upload cover photo if there is one
      let coverPhotoUrl = null;
      
      if (data.coverPhoto) {
        // Get upload URL for cover photo
        const coverUploadResponse = await apiRequest('/api/objects/upload', 'POST', {});
        const coverUploadData = await coverUploadResponse.json();
        
        // Upload the cover photo
        await fetch(coverUploadData.uploadURL, {
          method: 'PUT',
          body: data.coverPhoto,
          headers: {
            'Content-Type': data.coverPhoto.type
          }
        });
        
        // Extract the object path from the upload URL and convert to public viewing URL
        const uploadURL = new URL(coverUploadData.uploadURL);
        const pathname = uploadURL.pathname;
        // Extract just the uploads/id part from the path
        const uploadsMatch = pathname.match(/\/uploads\/[^/]+$/);
        const objectPath = uploadsMatch ? uploadsMatch[0] : pathname;
        coverPhotoUrl = `/objects${objectPath}`;
      }
      
      // Create the post in database
      const postData = {
        title: data.title,
        caption: data.caption,
        mediaAssets: mediaAssets,
        coverPhoto: coverPhotoUrl,
        hashtags: [],
        scheduledFor: data.scheduledFor ? new Date(data.scheduledFor).toISOString() : null,
        status: 'scheduled',
        platforms: data.platforms,
      };
      
      const response = await apiRequest(`/api/posts/${currentOrganization?.id}`, 'POST', postData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts', currentOrganization?.id] });
      toast({ 
        title: "Success", 
        description: "Content piece created and saved to database!", 
        className: "bg-white border-gray-200 text-black"
      });
      setDialogOpen(false);
          },
    onError: (error: any) => {
      console.error('Error creating content:', error);
      toast({ title: "Error", description: "Failed to create content piece", variant: "destructive" });
    }
  });



  const getWeekDays = (startDate: Date) => {
    const days = [];
    const start = new Date(startDate);
    start.setDate(start.getDate() - start.getDay()); // Start from Sunday
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const weekDays = getWeekDays(currentWeek);
  const weekStartDate = weekDays[0];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const getContentForDate = (date: Date) => {
    const dateString = date.toDateString();
    return contentPieces.filter(content => 
      content.scheduledFor && new Date(content.scheduledFor).toDateString() === dateString
    );
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeek(newDate);
  };




  const handleCreateContent = (data: any) => {
    const contentData = {
      ...data,
      organizationId: currentOrganization?.id,
      status: 'scheduled' as const,
    };
    
    createContentMutation.mutate(contentData);
  };

  const openCreateDialog = (date: Date) => {
    setEditingContent(null);
    setSelectedDate(date);
    setDialogOpen(true);
  };

  const openEditDialog = (content: ContentPiece) => {
    setEditingContent(content);
    setSelectedDate(content.scheduledFor ? new Date(content.scheduledFor) : new Date());
    setDialogOpen(true);
  };

  const updateContentMutation = useMutation({
    mutationFn: async (data: any) => {
      // Handle media upload if new media is selected
      let mediaAssets: string[] = editingContent?.mediaAssets || [];
      
      if (data.media) {
        // Get upload URL
        const uploadResponse = await apiRequest('/api/objects/upload', 'POST', {});
        const uploadData = await uploadResponse.json();
        
        // Upload the image
        await fetch(uploadData.uploadURL, {
          method: 'PUT',
          body: data.media,
          headers: {
            'Content-Type': data.media.type
          }
        });
        
        // Save media asset to database
        const mediaResponse = await apiRequest('/api/media', 'PUT', {
          mediaURL: uploadData.uploadURL,
          organizationId: currentOrganization?.id,
          filename: data.media.name,
          originalName: data.media.name,
          mimeType: data.media.type,
          size: data.media.size,
          tags: [],
          metadata: {}
        });
        
        const mediaAsset = await mediaResponse.json();
        mediaAssets = [mediaAsset.media.id];
      }
      
      // Handle cover photo upload if new cover photo is selected
      let coverPhotoUrl = editingContent?.coverPhoto || null;
      
      if (data.coverPhoto) {
        // Get upload URL for cover photo
        const coverUploadResponse = await apiRequest('/api/objects/upload', 'POST', {});
        const coverUploadData = await coverUploadResponse.json();
        
        // Upload the cover photo
        await fetch(coverUploadData.uploadURL, {
          method: 'PUT',
          body: data.coverPhoto,
          headers: {
            'Content-Type': data.coverPhoto.type
          }
        });
        
        // Extract the object path from the upload URL and convert to public viewing URL
        const uploadURL = new URL(coverUploadData.uploadURL);
        const pathname = uploadURL.pathname;
        // Extract just the uploads/id part from the path
        const uploadsMatch = pathname.match(/\/uploads\/[^/]+$/);
        const objectPath = uploadsMatch ? uploadsMatch[0] : pathname;
        coverPhotoUrl = `/objects${objectPath}`;
      }
      
      const updateData = {
        title: data.title,
        caption: data.caption,
        mediaAssets: mediaAssets,
        coverPhoto: coverPhotoUrl,
        scheduledFor: selectedDate?.toISOString() || null,
        platforms: data.platforms
      };
      
      const response = await apiRequest(`/api/posts/${editingContent?.id}`, 'PUT', updateData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts', currentOrganization?.id] });
      toast({ 
        title: "Success", 
        description: "Content updated successfully!", 
        className: "bg-white border-gray-200 text-black"
      });
      setDialogOpen(false);
          },
    onError: (error: any) => {
      console.error('Error updating content:', error);
      toast({ title: "Error", description: "Failed to update content", variant: "destructive" });
    }
  });

  const handleUpdateContent = (data: any) => {
    if (!editingContent) return;
    
    // If the new date is outside the current week, navigate to that week
    if (data.scheduledFor) {
      const selectedDateObj = new Date(data.scheduledFor);
      const selectedWeek = new Date(selectedDateObj);
      selectedWeek.setDate(selectedWeek.getDate() - selectedWeek.getDay());
      
      const currentWeekStart = new Date(currentWeek);
      currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
      
      if (selectedWeek.getTime() !== currentWeekStart.getTime()) {
        // Navigate to the week containing the new date after updating
        updateContentMutation.mutate(data, {
          onSuccess: () => {
            setCurrentWeek(selectedDateObj);
          }
        });
        return;
      }
    }
    
    updateContentMutation.mutate(data);
  };

  const handleDeleteContent = async (contentId: string) => {
    try {
      // Optimistically remove from UI immediately
      queryClient.setQueryData(['/api/posts', currentOrganization?.id], (oldData: ContentPiece[] | undefined) => {
        return oldData ? oldData.filter(item => item.id !== contentId) : [];
      });
      
      // Delete from server - this will now actually work!
      await apiRequest(`/api/posts/${contentId}`, 'DELETE', {});
      
      toast({ 
        title: "Success", 
        description: "Content deleted permanently",
        className: "bg-white border-gray-200 text-black"
      });
    } catch (error) {
      console.error('Error deleting content:', error);
      // Restore UI if delete failed
      queryClient.invalidateQueries({ queryKey: ['/api/posts', currentOrganization?.id] });
      toast({ title: "Error", description: "Failed to delete content", variant: "destructive" });
    }
  };

  const moveContentMutation = useMutation({
    mutationFn: async ({ contentId, newDate }: { contentId: string, newDate: Date }) => {
      const response = await apiRequest(`/api/posts/${contentId}`, 'PUT', {
        scheduledFor: newDate.toISOString()
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts', currentOrganization?.id] });
      toast({ 
        title: "Success", 
        description: "Content moved to new date!", 
        className: "bg-white border-gray-200 text-black"
      });
    },
    onError: (error: any) => {
      console.error('Error moving content:', error);
      toast({ title: "Error", description: "Failed to move content", variant: "destructive" });
    }
  });

  const handleDateChange = (contentId: string, newDate: Date) => {
    // If the new date is outside the current week, navigate to that week
    const selectedWeek = new Date(newDate);
    selectedWeek.setDate(selectedWeek.getDate() - selectedWeek.getDay());
    
    const currentWeekStart = new Date(currentWeek);
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    
    if (selectedWeek.getTime() !== currentWeekStart.getTime()) {
      // Navigate to the week containing the new date after moving
      moveContentMutation.mutate({ contentId, newDate }, {
        onSuccess: () => {
          setCurrentWeek(newDate);
        }
      });
    } else {
      moveContentMutation.mutate({ contentId, newDate });
    }
  };

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view content.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Loading content...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-800">Content Catalog</h1>
          <p className="text-neutral-600 mt-1">Plan and schedule your content across all platforms</p>
        </div>
        <div className="flex items-center gap-4">
          <Select defaultValue="all">
            <SelectTrigger className="w-48" data-testid="select-all-accounts">
              <SelectValue placeholder="All Accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="facebook">Facebook</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
              <SelectItem value="tiktok">TikTok</SelectItem>
            </SelectContent>
          </Select>
          <Select defaultValue="all">
            <SelectTrigger className="w-48" data-testid="select-all-statuses">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
          <Button data-testid="button-week-view">
            <Calendar className="h-4 w-4 mr-2" />
            Week
          </Button>
        </div>
      </div>

      {/* Calendar Header */}
      <div className="flex items-center justify-between bg-white border rounded-lg p-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold">
            Week of {monthNames[weekStartDate.getMonth()]} {weekStartDate.getDate()}
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigateWeek('prev')} data-testid="button-prev-week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentWeek(new Date())} data-testid="button-today">
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigateWeek('next')} data-testid="button-next-week">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-4">
        {weekDays.map((day, index) => {
          const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index];
          const dayContent = getContentForDate(day);
          const isToday = day.toDateString() === new Date().toDateString();
          
          return (
            <div 
              key={day.toISOString()} 
              className="min-h-[600px]"
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(e) => {
                e.preventDefault();
                const contentId = e.dataTransfer.getData('text/plain');
                if (contentId) {
                  handleDateChange(contentId, day);
                }
              }}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between mb-4 p-2">
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-500">{dayName}</p>
                  <p className={`text-2xl font-semibold ${
                    isToday ? 'text-blue-600 bg-blue-100 rounded-full w-8 h-8 flex items-center justify-center' : 'text-gray-900'
                  }`}>
                    {day.getDate()}
                  </p>
                </div>
                <Button 
                  size="sm" 
                  variant="ghost"
                  className="opacity-0 hover:opacity-100 transition-opacity"
                  onClick={() => openCreateDialog(day)}
                  data-testid={`button-add-content-${day.getDate()}`}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Content Cards */}
              <div className="space-y-3">
                {dayContent.map((content) => (
                  <ContentCard
                    key={content.id} 
                    content={content}
                    onEdit={openEditDialog}
                    onDelete={handleDeleteContent}
                    platformIcons={platformIcons}
                  />
                ))}

                {/* Add Content Card */}
                <Card 
                  className="border-dashed border-2 border-gray-300 hover:border-gray-400 cursor-pointer transition-colors"
                  onClick={() => openCreateDialog(day)}
                  data-testid={`add-content-card-${day.getDate()}`}
                >
                  <CardContent className="p-6 text-center">
                    <Plus className="h-6 w-6 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">Add Content</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Content Dialog */}
      <ContentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingContent={editingContent}
        initialDate={selectedDate}
        onSubmit={(data) => {
          if (editingContent) {
            handleUpdateContent(data);
          } else {
            handleCreateContent(data);
          }
        }}
        isPending={createContentMutation.isPending || updateContentMutation.isPending}
        platformIcons={platformIcons}
      />
    </div>
  );
}