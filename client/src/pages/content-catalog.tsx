import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { SiInstagram, SiFacebook, SiLinkedin, SiTiktok } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useStore } from "@/store/useStore";

interface ContentPiece {
  id: string;
  title: string;
  caption: string;
  imageUrl?: string;
  platforms: string[];
  scheduledFor: string;
  status: 'draft' | 'scheduled' | 'published';
  createdAt: string;
}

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
  const [formData, setFormData] = useState({
    title: "",
    caption: "",
    platforms: [] as string[],
    scheduledFor: "",
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Mock content data - replace with actual API call
  const { data: contentPieces = [] } = useQuery<ContentPiece[]>({
    queryKey: ['/api/content-pieces', currentOrganization?.id],
    queryFn: () => {
      // Mock data for now
      return Promise.resolve([
        {
          id: '1',
          title: 'The Art of the Pivot',
          caption: 'General and more robust UI components attract. From mood boards to final install, we are here to help you with...',
          imageUrl: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=300&h=200&fit=crop',
          platforms: ['linkedin'],
          scheduledFor: new Date(Date.now() + 86400000).toISOString(),
          status: 'scheduled',
          createdAt: new Date().toISOString()
        },
        {
          id: '2',
          title: 'Get the smile of your dreams',
          caption: 'Discover our available locations and treatment options - including finance options and reviews from previous customers.',
          imageUrl: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?w=300&h=200&fit=crop',
          platforms: ['instagram'],
          scheduledFor: new Date(Date.now() + 2 * 86400000).toISOString(),
          status: 'scheduled',
          createdAt: new Date().toISOString()
        },
        {
          id: '3',
          title: 'Fresh Food Market',
          caption: 'Special weekly deals on fresh groceries. Limited time, we are offering 20% OFF all wholesome treatments - including finance options and reviews.',
          imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300&h=200&fit=crop',
          platforms: ['instagram'],
          scheduledFor: new Date(Date.now() + 3 * 86400000).toISOString(),
          status: 'scheduled',
          createdAt: new Date().toISOString()
        }
      ]);
    },
    enabled: !!currentOrganization?.id,
  });

  const createContentMutation = useMutation({
    mutationFn: async (data: any) => {
      // Mock API call - replace with actual endpoint
      return Promise.resolve({ ...data, id: Math.random().toString() });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Content piece created successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/content-pieces'] });
      setDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create content piece", variant: "destructive" });
    }
  });

  const resetForm = () => {
    setFormData({
      title: "",
      caption: "",
      platforms: [],
      scheduledFor: "",
    });
    setSelectedDate(null);
    setSelectedImage(null);
    setImagePreview(null);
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
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const getContentForDate = (date: Date) => {
    const dateString = date.toDateString();
    return contentPieces.filter(content => 
      new Date(content.scheduledFor).toDateString() === dateString
    );
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeek(newDate);
  };

  const handlePlatformToggle = (platform: string) => {
    setFormData(prev => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter(p => p !== platform)
        : [...prev.platforms, platform]
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateContent = () => {
    if (!selectedDate) return;
    
    const contentData = {
      ...formData,
      scheduledFor: selectedDate.toISOString(),
      status: 'scheduled' as const,
      organizationId: currentOrganization?.id,
      image: selectedImage,
      imagePreview: imagePreview,
    };
    
    createContentMutation.mutate(contentData);
  };

  const openCreateDialog = (date: Date) => {
    setSelectedDate(date);
    setFormData(prev => ({
      ...prev,
      scheduledFor: date.toISOString().split('T')[0]
    }));
    setDialogOpen(true);
  };

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view content.</p>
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
            <div key={day.toISOString()} className="min-h-[600px]">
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
                  <Card key={content.id} className="cursor-pointer hover:shadow-lg transition-shadow" data-testid={`content-card-${content.id}`}>
                    <CardContent className="p-3">
                      {content.imageUrl && (
                        <img 
                          src={content.imageUrl} 
                          alt={content.title}
                          className="w-full h-24 object-cover rounded-md mb-2"
                        />
                      )}
                      <h4 className="font-semibold text-sm mb-1 line-clamp-2">{content.title}</h4>
                      <p className="text-xs text-gray-600 line-clamp-3 mb-2">{content.caption}</p>
                      
                      {/* Platform Icons */}
                      <div className="flex items-center gap-2">
                        {content.platforms.map((platform) => {
                          const PlatformIcon = platformIcons[platform]?.icon;
                          return PlatformIcon ? (
                            <div 
                              key={platform}
                              className="w-5 h-5 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: platformIcons[platform].color }}
                            >
                              <PlatformIcon className="w-3 h-3 text-white" />
                            </div>
                          ) : null;
                        })}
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
        <DialogContent className="sm:max-w-[500px] bg-white border border-gray-200 shadow-lg">
          <DialogHeader>
            <DialogTitle>Create New Content</DialogTitle>
            <DialogDescription>
              Schedule content for {selectedDate?.toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter content title..."
                data-testid="input-content-title"
              />
            </div>
            
            <div>
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                value={formData.caption}
                onChange={(e) => setFormData(prev => ({ ...prev, caption: e.target.value }))}
                placeholder="Write your caption..."
                rows={4}
                data-testid="textarea-content-caption"
              />
            </div>
            
            <div>
              <Label htmlFor="image">Image/Photo</Label>
              <div className="mt-2">
                <input
                  type="file"
                  id="image"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  data-testid="input-content-image"
                />
                <label
                  htmlFor="image"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Plus className="w-8 h-8 mb-2 text-gray-500" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> an image
                      </p>
                      <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                    </div>
                  )}
                </label>
                {selectedImage && (
                  <div className="mt-2 flex items-center justify-between text-sm text-gray-600">
                    <span>{selectedImage.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedImage(null);
                        setImagePreview(null);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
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
                      variant={isSelected ? "default" : "outline"}
                      onClick={() => handlePlatformToggle(key)}
                      className="justify-start"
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
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel-content">
              Cancel
            </Button>
            <Button 
              onClick={handleCreateContent} 
              disabled={!formData.title || formData.platforms.length === 0}
              data-testid="button-create-content"
            >
              Create Content
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}