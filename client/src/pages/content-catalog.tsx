import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Edit,
  Trash2,
  GripVertical,
  CalendarIcon,
} from "lucide-react";
import { SiInstagram, SiFacebook, SiLinkedin, SiTiktok } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useStore } from "@/store/useStore";

// Media Preview Component
function MediaPreview({
  mediaAssetIds,
  coverPhoto,
}: {
  mediaAssetIds: (string | null)[];
  coverPhoto?: string | null;
}) {
  // Filter out null/undefined values
  const validIds = (mediaAssetIds || []).filter((id): id is string => !!id);

  const { data: mediaAssets, error } = useQuery({
    queryKey: ["/api/media/asset", validIds],
    queryFn: async () => {
      if (!validIds.length) return [];
      const promises = validIds.map(async (id) => {
        try {
          const response = await apiRequest(
            `/api/media/asset/${id}`,
            "GET",
            {},
          );
          const data = await response.json();
          return data;
        } catch (error) {
          console.error(`Failed to fetch media asset ${id}:`, error);
          return null;
        }
      });
      const results = await Promise.all(promises);
      return results.filter((result) => result !== null);
    },
    enabled: validIds.length > 0,
  });

  // Use cover photo as primary thumbnail if available (check this first!)
  if (coverPhoto) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100">
        <img
          src={coverPhoto}
          alt="Cover Photo"
          className="w-full h-full object-cover"
          onError={(e) => {
            console.error("Cover photo failed to load:", coverPhoto);
            e.currentTarget.style.display = "none";
          }}
        />
      </div>
    );
  }

  if (error) {
    console.error("MediaPreview error:", error);
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-red-50 flex items-center justify-center">
        <span className="text-red-500 text-sm">Failed to load media</span>
      </div>
    );
  }

  if (!mediaAssets || !mediaAssets.length) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100 flex items-center justify-center">
        <span className="text-gray-500 text-sm">No media</span>
      </div>
    );
  }

  const firstAsset = mediaAssets[0];
  console.log("MediaPreview firstAsset:", firstAsset);

  if (!firstAsset || !firstAsset.mimeType) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-yellow-50 flex items-center justify-center">
        <span className="text-yellow-600 text-sm">Invalid media data</span>
      </div>
    );
  }

  return (
    <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100">
      {firstAsset.mimeType.startsWith("image/") ? (
        <img
          src={firstAsset.thumbnailUrl || firstAsset.url}
          alt={firstAsset.originalName || "Media"}
          className="w-full h-full object-cover"
          onError={(e) => {
            console.error("Image failed to load:", firstAsset);
            e.currentTarget.style.display = "none";
          }}
        />
      ) : firstAsset.mimeType.startsWith("video/") ? (
        <div className="w-full h-full bg-black rounded-md flex items-center justify-center relative">
          {firstAsset.thumbnailUrl ? (
            <>
              <img
                src={firstAsset.thumbnailUrl}
                alt={firstAsset.originalName || "Video"}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-white bg-opacity-90 flex items-center justify-center">
                  <span className="text-xl">▶️</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center text-white">
              <div className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center mx-auto mb-2">
                <span className="text-xl">🎥</span>
              </div>
              <span className="text-sm">Video</span>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full h-full bg-gray-100 rounded-md flex items-center justify-center">
          <div className="text-center text-gray-500">
            <span className="text-2xl">📎</span>
            <div className="text-xs mt-1">File</div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ContentPiece {
  id: string;
  title?: string | null;
  caption?: string | null;
  imageUrl?: string;
  platforms?: string[] | null;
  scheduledFor: string | null;
  status: string;
  createdAt: string;
  mediaAssets?: string[] | null;
  coverPhoto?: string | null;
}

const platformIcons: Record<
  string,
  { icon: any; color: string; name: string }
> = {
  instagram: { icon: SiInstagram, color: "#E4405F", name: "Instagram" },
  facebook: { icon: SiFacebook, color: "#1877F2", name: "Facebook" },
  linkedin: { icon: SiLinkedin, color: "#0A66C2", name: "LinkedIn" },
  tiktok: { icon: SiTiktok, color: "#000000", name: "TikTok" },
};

interface ContentFormData {
  title: string;
  caption: string;
  platforms: string[];
  scheduledFor: string;
}

interface CreateContentData extends ContentFormData {
  status: string;
  organizationId?: string | number;
  media: File | null;
  mediaPreview: string | null;
}

export default function ContentCatalogPage() {
  const { currentOrganization } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    caption: "",
    platforms: [] as string[],
    scheduledFor: "",
  });
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [selectedCoverPhoto, setSelectedCoverPhoto] = useState<File | null>(
    null,
  );
  const [coverPhotoPreview, setCoverPhotoPreview] = useState<string | null>(
    null,
  );

  // Fetch content pieces from database
  const { data: contentPieces = [], isLoading } = useQuery<ContentPiece[]>({
    queryKey: ["/api/posts", currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const [editingContent, setEditingContent] = useState<ContentPiece | null>(
    null,
  );

  const createContentMutation = useMutation({
    mutationFn: async (data: CreateContentData) => {
      // First, upload the image if there is one
      let mediaAssets: string[] = [];

      if (selectedMedia) {
        // Get upload URL
        const uploadResponse = await apiRequest(
          "/api/objects/upload",
          "POST",
          {},
        );
        const uploadData = await uploadResponse.json();

        // Upload the image
        await fetch(uploadData.uploadURL, {
          method: "PUT",
          body: selectedMedia,
          headers: {
            "Content-Type": selectedMedia.type,
          },
        });

        // Save media asset to database
        const mediaResponse = await apiRequest("/api/media", "PUT", {
          mediaURL: uploadData.uploadURL,
          organizationId: currentOrganization?.id,
          filename: selectedMedia.name,
          originalName: selectedMedia.name,
          mimeType: selectedMedia.type,
          size: selectedMedia.size,
          tags: [],
          metadata: {},
        });

        const mediaAsset = await mediaResponse.json();
        mediaAssets = [mediaAsset.media.id];
      }

      // Upload cover photo if there is one
      let coverPhotoUrl = null;

      if (selectedCoverPhoto) {
        // Get upload URL for cover photo
        const coverUploadResponse = await apiRequest(
          "/api/objects/upload",
          "POST",
          {},
        );
        const coverUploadData = await coverUploadResponse.json();

        // Upload the cover photo
        await fetch(coverUploadData.uploadURL, {
          method: "PUT",
          body: selectedCoverPhoto,
          headers: {
            "Content-Type": selectedCoverPhoto.type,
          },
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
        scheduledFor: data.scheduledFor
          ? new Date(data.scheduledFor).toISOString()
          : null,
        status: "scheduled",
        platforms: formData.platforms,
      };

      const response = await apiRequest(
        `/api/posts/${currentOrganization?.id}`,
        "POST",
        postData,
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/posts", currentOrganization?.id],
      });
      toast({
        title: "Success",
        description: "Content piece created and saved to database!",
        className: "bg-white border-gray-200 text-black",
      });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      console.error("Error creating content:", error);
      toast({
        title: "Error",
        description: "Failed to create content piece",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      caption: "",
      platforms: [],
      scheduledFor: "",
    });
    setSelectedDate(null);
    setSelectedMedia(null);
    setMediaPreview(null);
    setSelectedCoverPhoto(null);
    setCoverPhotoPreview(null);
  };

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
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const getContentForDate = (date: Date) => {
    const dateString = date.toDateString();
    return contentPieces.filter(
      (content) =>
        content.scheduledFor &&
        new Date(content.scheduledFor).toDateString() === dateString,
    );
  };

  const navigateWeek = (direction: "prev" | "next") => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() + (direction === "next" ? 7 : -7));
    setCurrentWeek(newDate);
  };

  const handlePlatformToggle = (platform: string) => {
    setFormData((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform],
    }));
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (50MB = 50 * 1024 * 1024 bytes)
      if (file.size > 50 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "File size must be less than 50MB",
          variant: "destructive",
        });
        return;
      }

      setSelectedMedia(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setMediaPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoverPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check if it's an image file
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Error",
          description: "Cover photo must be an image file",
          variant: "destructive",
        });
        return;
      }

      // Check file size (50MB = 50 * 1024 * 1024 bytes)
      if (file.size > 50 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "File size must be less than 50MB",
          variant: "destructive",
        });
        return;
      }

      setSelectedCoverPhoto(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setCoverPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateContent = () => {
    if (!selectedDate) return;

    const contentData = {
      ...formData,
      scheduledFor: selectedDate.toISOString(),
      status: "scheduled" as const,
      organizationId: currentOrganization?.id,
      media: selectedMedia,
      mediaPreview: mediaPreview,
    };

    createContentMutation.mutate(contentData);
  };

  const openCreateDialog = (date: Date) => {
    setEditingContent(null);
    setSelectedDate(date);
    setFormData({
      title: "",
      caption: "",
      platforms: [],
      scheduledFor: date.toISOString().split("T")[0],
    });
    setDialogOpen(true);
  };

  const openEditDialog = (content: ContentPiece) => {
    setEditingContent(content);
    setSelectedDate(
      content.scheduledFor ? new Date(content.scheduledFor) : new Date(),
    );
    setFormData({
      title: content.title || "",
      caption: content.caption || "",
      platforms: content.platforms || [],
      scheduledFor: content.scheduledFor
        ? new Date(content.scheduledFor).toISOString().split("T")[0]
        : "",
    });
    if (content.imageUrl) {
      setMediaPreview(content.imageUrl);
    }
    // Set the cover photo preview if one exists
    if (content.coverPhoto) {
      setCoverPhotoPreview(content.coverPhoto);
    } else {
      setCoverPhotoPreview(null);
    }
    setDialogOpen(true);
  };

  const updateContentMutation = useMutation({
    mutationFn: async (data: ContentFormData) => {
      // Handle media upload if new media is selected
      let mediaAssets: string[] = editingContent?.mediaAssets || [];

      if (selectedMedia) {
        // Get upload URL
        const uploadResponse = await apiRequest(
          "/api/objects/upload",
          "POST",
          {},
        );
        const uploadData = await uploadResponse.json();

        // Upload the image
        await fetch(uploadData.uploadURL, {
          method: "PUT",
          body: selectedMedia,
          headers: {
            "Content-Type": selectedMedia.type,
          },
        });

        // Save media asset to database
        const mediaResponse = await apiRequest("/api/media", "PUT", {
          mediaURL: uploadData.uploadURL,
          organizationId: currentOrganization?.id,
          filename: selectedMedia.name,
          originalName: selectedMedia.name,
          mimeType: selectedMedia.type,
          size: selectedMedia.size,
          tags: [],
          metadata: {},
        });

        const mediaAsset = await mediaResponse.json();
        mediaAssets = [mediaAsset.media.id];
      }

      // Handle cover photo upload if new cover photo is selected
      let coverPhotoUrl = editingContent?.coverPhoto || null;

      if (selectedCoverPhoto) {
        // Get upload URL for cover photo
        const coverUploadResponse = await apiRequest(
          "/api/objects/upload",
          "POST",
          {},
        );
        const coverUploadData = await coverUploadResponse.json();

        // Upload the cover photo
        await fetch(coverUploadData.uploadURL, {
          method: "PUT",
          body: selectedCoverPhoto,
          headers: {
            "Content-Type": selectedCoverPhoto.type,
          },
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
        platforms: data.platforms,
      };

      const response = await apiRequest(
        `/api/posts/${editingContent?.id}`,
        "PUT",
        updateData,
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/posts", currentOrganization?.id],
      });
      toast({
        title: "Success",
        description: "Content updated successfully!",
        className: "bg-white border-gray-200 text-black",
      });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      console.error("Error updating content:", error);
      toast({
        title: "Error",
        description: "Failed to update content",
        variant: "destructive",
      });
    },
  });

  const handleUpdateContent = () => {
    if (!editingContent) return;

    // If the new date is outside the current week, navigate to that week
    if (selectedDate) {
      const selectedWeek = new Date(selectedDate);
      selectedWeek.setDate(selectedWeek.getDate() - selectedWeek.getDay());

      const currentWeekStart = new Date(currentWeek);
      currentWeekStart.setDate(
        currentWeekStart.getDate() - currentWeekStart.getDay(),
      );

      if (selectedWeek.getTime() !== currentWeekStart.getTime()) {
        // Navigate to the week containing the new date after updating
        updateContentMutation.mutate(formData, {
          onSuccess: () => {
            setCurrentWeek(selectedDate);
          },
        });
        return;
      }
    }

    updateContentMutation.mutate(formData);
  };

  const handleDeleteContent = async (contentId: string) => {
    try {
      // Optimistically remove from UI immediately
      queryClient.setQueryData(
        ["/api/posts", currentOrganization?.id],
        (oldData: ContentPiece[] | undefined) => {
          return oldData ? oldData.filter((item) => item.id !== contentId) : [];
        },
      );

      // Delete from server - this will now actually work!
      await apiRequest(`/api/posts/${contentId}`, "DELETE", {});

      toast({
        title: "Success",
        description: "Content deleted permanently",
        className: "bg-white border-gray-200 text-black",
      });
    } catch (error) {
      console.error("Error deleting content:", error);
      // Restore UI if delete failed
      queryClient.invalidateQueries({
        queryKey: ["/api/posts", currentOrganization?.id],
      });
      toast({
        title: "Error",
        description: "Failed to delete content",
        variant: "destructive",
      });
    }
  };

  const moveContentMutation = useMutation({
    mutationFn: async ({
      contentId,
      newDate,
    }: {
      contentId: string;
      newDate: Date;
    }) => {
      const response = await apiRequest(`/api/posts/${contentId}`, "PUT", {
        scheduledFor: newDate.toISOString(),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/posts", currentOrganization?.id],
      });
      toast({
        title: "Success",
        description: "Content moved to new date!",
        className: "bg-white border-gray-200 text-black",
      });
    },
    onError: (error: any) => {
      console.error("Error moving content:", error);
      toast({
        title: "Error",
        description: "Failed to move content",
        variant: "destructive",
      });
    },
  });

  const handleDateChange = (contentId: string, newDate: Date) => {
    // If the new date is outside the current week, navigate to that week
    const selectedWeek = new Date(newDate);
    selectedWeek.setDate(selectedWeek.getDate() - selectedWeek.getDay());

    const currentWeekStart = new Date(currentWeek);
    currentWeekStart.setDate(
      currentWeekStart.getDate() - currentWeekStart.getDay(),
    );

    if (selectedWeek.getTime() !== currentWeekStart.getTime()) {
      // Navigate to the week containing the new date after moving
      moveContentMutation.mutate(
        { contentId, newDate },
        {
          onSuccess: () => {
            setCurrentWeek(newDate);
          },
        },
      );
    } else {
      moveContentMutation.mutate({ contentId, newDate });
    }
  };

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">
          Please select an organization to view content.
        </p>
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
          <h1 className="text-3xl font-bold text-neutral-800">
            Content Catalog
          </h1>
          <p className="text-neutral-600 mt-1">
            Plan and schedule your content across all platforms
          </p>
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
            Week of {monthNames[weekStartDate.getMonth()]}{" "}
            {weekStartDate.getDate()}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek("prev")}
              data-testid="button-prev-week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentWeek(new Date())}
              data-testid="button-today"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateWeek("next")}
              data-testid="button-next-week"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-4">
        {weekDays.map((day, index) => {
          const dayName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
            index
          ];
          const dayContent = getContentForDate(day);
          const isToday = day.toDateString() === new Date().toDateString();

          return (
            <div
              key={day.toISOString()}
              className="min-h-[600px]"
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
              }}
              onDrop={(e) => {
                e.preventDefault();
                const contentId = e.dataTransfer.getData("text/plain");
                if (contentId) {
                  handleDateChange(contentId, day);
                }
              }}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between mb-4 p-2">
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-500">{dayName}</p>
                  <p
                    className={`text-2xl font-semibold ${
                      isToday
                        ? "text-blue-600 bg-blue-100 rounded-full w-8 h-8 flex items-center justify-center"
                        : "text-gray-900"
                    }`}
                  >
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
                  <Card
                    key={content.id}
                    className="group hover:shadow-lg transition-shadow relative cursor-pointer"
                    data-testid={`content-card-${content.id}`}
                    draggable
                    onClick={() => openEditDialog(content)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", content.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                  >
                    <CardContent className="p-3">
                      {/* Delete Button - only visible on hover */}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent card click
                            handleDeleteContent(content.id);
                          }}
                          className="h-6 w-6 p-0 bg-white/90 hover:bg-red-100 text-red-600"
                          data-testid={`button-delete-${content.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Drag Handle */}
                      <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <GripVertical className="h-4 w-4 text-gray-400" />
                      </div>

                      {/* Show media asset if available */}
                      {(content.mediaAssets &&
                        Array.isArray(content.mediaAssets) &&
                        content.mediaAssets.length > 0 &&
                        content.mediaAssets.some((id) => id !== null)) ||
                      content.coverPhoto ? (
                        <MediaPreview
                          mediaAssetIds={content.mediaAssets || []}
                          coverPhoto={content.coverPhoto}
                        />
                      ) : (
                        <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100 flex items-center justify-center">
                          <span className="text-gray-400 text-xs">
                            No image
                          </span>
                        </div>
                      )}
                      <h4 className="font-semibold text-sm mb-1 line-clamp-2">
                        {content.title || "Untitled"}
                      </h4>
                      <p className="text-xs text-gray-600 line-clamp-3 mb-2">
                        {content.caption || "No caption"}
                      </p>

                      {/* Status badge */}
                      <div className="flex flex-col gap-2">
                        <Badge variant="outline" className="text-xs w-fit">
                          {content.status}
                        </Badge>
                        {/* Platform Icons - Show selected platforms below the status */}
                        <div className="flex items-center gap-1">
                          {(content.platforms || ["instagram"]).map(
                            (platform, index) => {
                              const iconData =
                                platformIcons[
                                  platform as keyof typeof platformIcons
                                ];
                              if (!iconData) return null;
                              const IconComponent = iconData.icon;
                              return (
                                <div
                                  key={index}
                                  className="w-5 h-5 rounded-full flex items-center justify-center"
                                  style={{ backgroundColor: iconData.color }}
                                >
                                  <IconComponent className="w-3 h-3 text-white" />
                                </div>
                              );
                            },
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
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
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] bg-white border border-gray-200 shadow-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingContent ? "Edit Content" : "Create New Content"}
            </DialogTitle>
            <DialogDescription>
              {editingContent ? "Update" : "Schedule"} content for{" "}
              {selectedDate?.toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Enter content title..."
                data-testid="input-content-title"
              />
            </div>

            <div>
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                value={formData.caption}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, caption: e.target.value }))
                }
                placeholder="Write your caption..."
                rows={4}
                data-testid="textarea-content-caption"
              />
            </div>

            <div>
              <Label htmlFor="media">Image/Photo/Video</Label>
              <div className="mt-2">
                <input
                  type="file"
                  id="media"
                  accept="image/*,video/*"
                  onChange={handleMediaChange}
                  className="hidden"
                  data-testid="input-content-media"
                />

                {/* Show existing media as clickable for replacement, or new media preview, or upload box */}
                {editingContent &&
                editingContent.mediaAssets &&
                editingContent.mediaAssets.length > 0 &&
                !mediaPreview ? (
                  <label htmlFor="media" className="block cursor-pointer">
                    <div className="text-sm text-gray-600 mb-2">
                      Current Media:
                    </div>
                    <div className="relative group">
                      <MediaPreview
                        mediaAssetIds={editingContent.mediaAssets}
                        coverPhoto={editingContent.coverPhoto}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                        <div className="text-white text-center">
                          <Plus className="w-8 h-8 mb-2 mx-auto" />
                          <p className="text-sm font-semibold">
                            Click to replace
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      Click on the image above to replace it
                    </div>
                  </label>
                ) : (
                  <label
                    htmlFor="media"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                  >
                    {mediaPreview ? (
                      selectedMedia?.type.startsWith("video/") ? (
                        <video
                          src={mediaPreview}
                          className="w-full h-full object-cover rounded-lg"
                          controls
                          data-testid="video-content-preview"
                        />
                      ) : (
                        <img
                          src={mediaPreview}
                          alt="Preview"
                          className="w-full h-full object-cover rounded-lg"
                          data-testid="img-content-preview"
                        />
                      )
                    ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Plus className="w-8 h-8 mb-2 text-gray-500" />
                        <p className="mb-2 text-sm text-gray-500">
                          <span className="font-semibold">Click to upload</span>{" "}
                          an image or video
                        </p>
                        <p className="text-xs text-gray-500">
                          PNG, JPG, GIF, MP4, MOV up to 50MB
                        </p>
                      </div>
                    )}
                  </label>
                )}

                {selectedMedia && (
                  <div className="mt-2 flex items-center justify-between text-sm text-gray-600">
                    <span>{selectedMedia.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedMedia(null);
                        setMediaPreview(null);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Cover Photo */}
            <div>
              <Label htmlFor="cover-photo">Cover Photo (Optional)</Label>
              <div className="mt-2">
                <input
                  type="file"
                  id="cover-photo"
                  accept="image/*"
                  onChange={handleCoverPhotoChange}
                  className="hidden"
                  data-testid="input-cover-photo"
                />

                {coverPhotoPreview ? (
                  <div>
                    <div className="text-sm text-gray-600 mb-2">
                      Cover Photo:
                    </div>
                    <label
                      htmlFor="cover-photo"
                      className="block cursor-pointer relative group"
                    >
                      <div className="w-full h-32 rounded-md mb-3 overflow-hidden bg-gray-100 relative">
                        <img
                          src={coverPhotoPreview}
                          alt="Cover Photo"
                          className="w-full h-full object-cover"
                          data-testid="img-cover-photo-preview"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="text-white text-center">
                            <Plus className="w-8 h-8 mb-2 mx-auto" />
                            <p className="text-sm font-semibold">
                              Click to replace
                            </p>
                          </div>
                        </div>
                      </div>
                    </label>
                    <div className="text-xs text-gray-500 mb-2">
                      Click on the image above to replace it
                    </div>
                    {selectedCoverPhoto && (
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                        <span>{selectedCoverPhoto.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedCoverPhoto(null);
                            setCoverPhotoPreview(
                              editingContent?.coverPhoto || null,
                            );
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <label
                    htmlFor="cover-photo"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Plus className="w-8 h-8 mb-2 text-gray-500" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> a
                        cover photo
                      </p>
                      <p className="text-xs text-gray-500">
                        This image will be used as the thumbnail for your
                        content card
                      </p>
                      <p className="text-xs text-gray-500">
                        PNG, JPG, GIF up to 50MB
                      </p>
                    </div>
                  </label>
                )}
              </div>
            </div>

            {/* Date Picker */}
            <div>
              <Label>Scheduled Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full justify-start text-left font-normal mt-2 ${
                      !selectedDate && "text-muted-foreground"
                    }`}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 bg-white border border-gray-200 shadow-lg"
                  align="start"
                >
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate || undefined}
                    onSelect={(date) => setSelectedDate(date || null)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label>Platforms</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {Object.entries(platformIcons).map(([key, platform]) => {
                  const Icon = platform.icon;
                  const isSelected = formData.platforms.includes(key);

                  return (
                    <Button
                      key={key}
                      variant="outline"
                      onClick={() => handlePlatformToggle(key)}
                      className={`justify-start border-2 ${
                        isSelected
                          ? "bg-blue-100 border-blue-500 text-blue-700 hover:bg-blue-200"
                          : "hover:bg-gray-50"
                      }`}
                      data-testid={`button-platform-${key}`}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {platform.name}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              data-testid="button-cancel-content"
            >
              Cancel
            </Button>
            <Button
              onClick={
                editingContent ? handleUpdateContent : handleCreateContent
              }
              disabled={
                !formData.title ||
                !formData.caption ||
                createContentMutation.isPending ||
                updateContentMutation.isPending
              }
              data-testid={
                editingContent
                  ? "button-update-content"
                  : "button-create-content"
              }
            >
              {createContentMutation.isPending ||
              updateContentMutation.isPending
                ? editingContent
                  ? "Updating..."
                  : "Creating..."
                : editingContent
                  ? "Update Content"
                  : "Create Content"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
